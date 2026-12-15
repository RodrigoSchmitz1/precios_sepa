"""La lectura falsa de tickets de la suite de recorridos (openspec recorrido-completo-probado)."""

import base64
import json
import os
import subprocess
import sys
import unittest
from unittest import mock

os.environ.setdefault("SIN_BIGQUERY", "1")

from fastapi.testclient import TestClient

import main

FOTO = base64.b64encode(b"\xff\xd8\xff no importa").decode()


class LecturaFalsa(unittest.TestCase):
    def setUp(self):
        for parche in (mock.patch.object(main, "_topes_tickets", main.tickets.Topes()),
                       mock.patch.object(main, "_indice_mismo_producto", lambda: {}),
                       mock.patch.object(main, "_tabla_cuit", lambda: {})):
            parche.start()
            self.addCleanup(parche.stop)
        self.cliente = TestClient(main.app)

    def _leer(self, entorno: dict):
        with mock.patch.dict(os.environ, {"FOTOS_DE_TICKETS": "1", "TICKETS_FALSOS": "1", **entorno}):
            if "K_SERVICE" not in entorno:
                os.environ.pop("K_SERVICE", None)
            return self.cliente.post("/api/gastos/leer-ticket", json={"fotos": [FOTO]})

    def test_en_local_devuelve_la_lectura_fija_sin_gemini(self):
        with mock.patch.object(main, "_cliente_gemini_tickets", side_effect=AssertionError("no se llama a Gemini")):
            respuesta = self._leer({})

        with open(main._TICKET_FALSO, encoding="utf-8") as archivo:
            fija = json.load(archivo)
        self.assertEqual(respuesta.status_code, 200)
        ticket = respuesta.json()["ticket"]
        self.assertEqual(len(ticket["lineas"]), len(fija["fotos"][0]["lineas"]))
        self.assertEqual(ticket["total"], fija["total"])
        self.assertNotEqual(ticket["fecha"], fija["fecha"])  # la de hoy

    def test_sirve_el_fixture_de_otro_comercio(self):
        with mock.patch.object(main, "_cliente_gemini_tickets", side_effect=AssertionError("no se llama a Gemini")):
            respuesta = self._leer({"TICKET_FALSO": "carniceria"})

        self.assertEqual(respuesta.json()["comercio"]["nombre"], "Carnicería Don Pepe")

    def test_en_cloud_run_no_se_usa(self):
        with mock.patch.object(main, "_cliente_gemini_tickets", return_value="cliente"), \
                mock.patch.object(main.tickets, "leer_con_gemini", return_value={"es_ticket": False}) as leer:
            respuesta = self._leer({"K_SERVICE": "precios-sepa-api"})

        leer.assert_called_once()
        self.assertEqual(respuesta.json(), {"legible": False})

    def test_en_cloud_run_lo_registra_como_error_al_arrancar(self):
        entorno = {**os.environ, "SIN_BIGQUERY": "1", "TICKETS_FALSOS": "1", "K_SERVICE": "precios-sepa-api"}
        salida = subprocess.run([sys.executable, "-c", "import logging; logging.basicConfig(); import main"],
                                cwd=os.path.dirname(os.path.abspath(__file__)), env=entorno,
                                capture_output=True, text=True, timeout=180)
        self.assertEqual(salida.returncode, 0, salida.stderr)
        self.assertIn("ERROR:tickets:TICKETS_FALSOS", salida.stderr)


if __name__ == "__main__":
    unittest.main()
