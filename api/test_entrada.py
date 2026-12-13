"""
Tests de la entrada que sirve la pagina mientras la API carga (openspec
arranque-en-frio-segunda-vuelta), sin BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_entrada -v
"""

import os
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from unittest import mock

from fastapi.testclient import TestClient

import entrada
import main
import paginas
import vidriera_guardada


def esperar(condicion, segundos=5):
    limite = time.time() + segundos
    while not condicion():
        if time.time() > limite:
            raise AssertionError("no paso a tiempo")
        time.sleep(0.01)


class Principal:
    """main, sin precalentado: lo que entrada usa de el."""

    def __init__(self):
        self.app = main.app
        self.arrancado = self.apagado = self.con_vidriera = False

    def al_arrancar(self):
        self.arrancado = True

    def al_apagar(self):
        self.apagado = True

    def tiene_vidriera(self):
        return self.con_vidriera


class TestEntrada(unittest.TestCase):
    def setUp(self):
        carpeta = tempfile.mkdtemp()
        os.makedirs(os.path.join(carpeta, "assets"))
        with open(os.path.join(carpeta, "index.html"), "w") as f:
            f.write("<html><head></head></html>")
        with open(os.path.join(carpeta, "assets", "index-abc123.js"), "w") as f:
            f.write("console.log(1)" * 200)
        original = paginas.ESTATICOS
        paginas.ESTATICOS = carpeta
        self.addCleanup(setattr, paginas, "ESTATICOS", original)
        self.abrir = threading.Event()
        self.addCleanup(self.abrir.set)
        self.principal = Principal()

    def importar(self):
        self.abrir.wait(10)
        return self.principal

    def test_la_pagina_sale_antes_que_la_api_y_con_los_mismos_encabezados(self):
        app = entrada.Entrada(importar=self.importar)
        with TestClient(app) as cliente:
            antes = cliente.get("/mismo-producto?p=1")
            archivo = cliente.get("/assets/index-abc123.js")
            self.assertIsNone(app.principal)
            self.abrir.set()
            esperar(lambda: app.principal is not None)
            despues = cliente.get("/mismo-producto?p=1")
        self.assertEqual((antes.status_code, antes.text), (200, despues.text))
        self.assertEqual(antes.headers["cache-control"], "no-cache")
        self.assertIn("immutable", archivo.headers["cache-control"])
        self.assertEqual(archivo.headers["content-encoding"], "gzip")

    def test_un_pedido_a_la_api_antes_de_tiempo_espera_y_responde(self):
        app = entrada.Entrada(importar=self.importar)
        with TestClient(app) as cliente:
            respuestas = []
            hilo = threading.Thread(target=lambda: respuestas.append(cliente.get("/api/health")), daemon=True)
            hilo.start()
            time.sleep(0.2)
            self.assertEqual(respuestas, [])
            self.abrir.set()
            hilo.join(5)
        self.assertEqual(respuestas[0].status_code, 200)
        self.assertTrue(self.principal.arrancado)
        self.assertTrue(self.principal.apagado)

    def con_guardada(self, dias):
        for parche in (
            # La de la API, sin BigQuery: distinguible de la guardada.
            mock.patch.object(main, "_vidriera_nacional_al_dia", lambda: {"valor": {"propia": True}}),
            mock.patch.object(main, "_indice_mapa", lambda: None),
            mock.patch.object(main.mapa_promos, "vidriera", lambda *a, **k: {"propia": True}),
            mock.patch.object(vidriera_guardada, "activa", return_value=True),
            mock.patch.object(vidriera_guardada, "leer", return_value=dias),
        ):
            parche.start()
            self.addCleanup(parche.stop)

    def pedir_vidriera(self, app, cliente, ruta="/api/promos/vidriera"):
        """La respuesta si llega sin la API, o None si el pedido quedo esperando."""
        respuestas = []
        hilo = threading.Thread(target=lambda: respuestas.append(cliente.get(ruta)), daemon=True)
        hilo.start()
        hilo.join(0.5)
        inmediata = respuestas[0] if respuestas else None
        self.abrir.set()
        hilo.join(5)
        if inmediata is None:
            self.assertEqual(respuestas[0].json(), {"propia": True})
        return inmediata

    def test_la_guardada_de_hoy_sale_sin_esperar_a_la_api(self):
        hoy = vidriera_guardada.hoy_en_argentina()
        self.con_guardada({hoy: {"promos": [1]}})
        app = entrada.Entrada(importar=self.importar)
        with TestClient(app) as cliente:
            r = self.pedir_vidriera(app, cliente)
        self.assertEqual((r.status_code, r.json()), (200, {"promos": [1]}))

    def test_la_de_otra_fecha_espera_a_la_api(self):
        self.con_guardada({"2000-01-01": {"promos": [1]}})
        app = entrada.Entrada(importar=self.importar)
        with TestClient(app) as cliente:
            self.assertIsNone(self.pedir_vidriera(app, cliente, "/api/promos/vidriera"))

    def test_sin_guardada_espera_a_la_api(self):
        self.con_guardada(None)
        app = entrada.Entrada(importar=self.importar)
        with TestClient(app) as cliente:
            self.assertIsNone(self.pedir_vidriera(app, cliente))

    def test_con_parametros_contesta_la_api(self):
        self.con_guardada({vidriera_guardada.hoy_en_argentina(): {"promos": [1]}})
        for ruta in ("/api/promos/vidriera?latitud=-37.3&longitud=-59.1", "/api/promos/vidriera?renovar=1"):
            self.abrir.clear()
            app = entrada.Entrada(importar=self.importar)
            with TestClient(app) as cliente:
                self.assertIsNone(self.pedir_vidriera(app, cliente, ruta), ruta)

    def test_importada_sin_vidriera_sigue_la_guardada_y_despues_la_propia(self):
        self.con_guardada({vidriera_guardada.hoy_en_argentina(): {"guardada": True}})
        self.abrir.set()
        app = entrada.Entrada(importar=self.importar)
        with TestClient(app) as cliente:
            esperar(lambda: app.principal is not None)
            self.assertEqual(cliente.get("/api/promos/vidriera").json(), {"guardada": True})
            self.principal.con_vidriera = True
            self.assertEqual(cliente.get("/api/promos/vidriera").json(), {"propia": True})

    def test_si_la_api_no_carga_se_corta_con_el_motivo(self):
        fallas = []

        def importar():
            raise ImportError("falta algo")

        with TestClient(entrada.Entrada(importar=importar, al_fallar=fallas.append)):
            esperar(lambda: fallas)
        self.assertEqual(str(fallas[0]), "falta algo")

    def test_la_entrada_no_importa_lo_que_tarda(self):
        codigo = "import entrada, sys; print([m for m in ('fastapi', 'google.cloud', 'main') if m in sys.modules])"
        salida = subprocess.run(
            [sys.executable, "-c", codigo], cwd=os.path.dirname(os.path.abspath(__file__)),
            capture_output=True, text=True, check=True,
        )
        self.assertEqual(salida.stdout.strip(), "[]")


if __name__ == "__main__":
    unittest.main()
