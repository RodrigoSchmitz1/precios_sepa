"""
Tests de como la API sirve el frontend compilado.

    cd api && python -m unittest test_servir_frontend -v

Usan una carpeta static/ temporal: la real solo existe dentro de la imagen.
"""

import os
import tempfile
import unittest

from fastapi.testclient import TestClient
from unittest import mock

import main
import paginas


class TestServirFrontend(unittest.TestCase):
    def setUp(self):
        carpeta = tempfile.mkdtemp()
        os.makedirs(os.path.join(carpeta, "assets"))
        with open(os.path.join(carpeta, "index.html"), "w") as f:
            f.write("<html></html>")
        with open(os.path.join(carpeta, "assets", "index-abc123.js"), "w") as f:
            f.write("console.log(1)")
        self.original = paginas.ESTATICOS
        paginas.ESTATICOS = carpeta
        self.cliente = TestClient(main.app)

    def tearDown(self):
        paginas.ESTATICOS = self.original

    def test_la_pagina_se_revalida_en_cada_visita(self):
        # Sin esto un index.html de antes de un deploy seguia pidiendo el bundle viejo.
        for ruta in ("/", "/canasta-personalizada"):
            r = self.cliente.get(ruta)
            self.assertEqual(r.status_code, 200)
            self.assertIn("text/html", r.headers["content-type"])
            self.assertEqual(r.headers["cache-control"], "no-cache")

    def test_el_service_worker_se_sirve_de_la_raiz_y_se_revalida(self):
        # Con cache larga, un arreglo del aviso no llegaria al telefono (aviso-de-promo-bancaria).
        with open(os.path.join(paginas.ESTATICOS, "sw-avisos.js"), "w") as f:
            f.write("self.addEventListener('push', () => {})")
        r = self.cliente.get("/sw-avisos.js")
        self.assertEqual(r.status_code, 200)
        self.assertIn("javascript", r.headers["content-type"])
        self.assertEqual(r.headers["cache-control"], "no-cache")

    def test_un_asset_con_hash_se_guarda_para_siempre(self):
        r = self.cliente.get("/assets/index-abc123.js")
        self.assertEqual(r.status_code, 200)
        self.assertIn("immutable", r.headers["cache-control"])

    def test_un_asset_que_no_existe_es_404_y_no_la_pagina(self):
        # Devolver index.html con 200 dejaba el sitio en blanco: el navegador
        # intentaba ejecutar HTML como JavaScript.
        r = self.cliente.get("/assets/index-viejo.js")
        self.assertEqual(r.status_code, 404)
        self.assertNotIn("text/html", r.headers["content-type"])

    def test_no_se_sale_de_la_carpeta_de_estaticos(self):
        r = self.cliente.get("/../main.py")
        self.assertNotIn("import", r.text)

    def test_el_mapa_no_muestra_promos_vencidas_sin_zona(self):
        from mapa_promos import armar_indice
        from test_mapa_promos import SUCURSALES, promo

        indice = armar_indice(SUCURSALES, [
            {**promo("VENCIDA", 50.0, ["10-1"]), "leyenda": "Hasta el 01/01/2020"},
            {**promo("VIGENTE", 20.0, ["10-1"]), "leyenda": "Hasta el 31/12/2099"},
        ])
        with mock.patch.object(main, "_indice_mapa", lambda: indice):
            promos = self.cliente.get("/api/promos/mapa").json()["promos"]
        self.assertEqual([p["descripcion"] for p in promos], ["VIGENTE"])

    def test_el_buscador_viejo_de_promos_ya_no_existe(self):
        # Consultaba BigQuery en cada pedido (openspec abreviaturas-de-sepa).
        self.assertEqual(self.cliente.get("/api/promos?busqueda=leche").status_code, 404)


if __name__ == "__main__":
    unittest.main()
