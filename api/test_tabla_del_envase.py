"""La foto de la tabla del envase (openspec foto-de-la-tabla-nutricional)."""

import base64
import os
import unittest
from unittest import mock

os.environ.setdefault("SIN_BIGQUERY", "1")

from fastapi.testclient import TestClient

import main
import tabla_del_envase as t

FOTO = base64.b64encode(b"\xff\xd8\xff no importa").decode()


class Limpieza(unittest.TestCase):
    def test_kj_solo_se_divide_por_4_184(self):
        r = t.limpiar_tabla({"base": "100g", "kj": 1840, "proteinas": 6, "hidratos": 68, "grasas": 14})
        self.assertEqual(r["tabla"]["kcal"], round(1840 / 4.184, 1))

    def test_con_kcal_y_kj_gana_kcal(self):
        r = t.limpiar_tabla({"kcal": 120, "kj": 999, "proteinas": 3})
        self.assertEqual(r["tabla"]["kcal"], 120)

    def test_sodio_en_gramos_pasa_a_mg(self):
        r = t.limpiar_tabla({"kcal": 60, "proteinas": 3, "sodio": 0.05, "sodio_unidad": "g"})
        self.assertEqual(r["tabla"]["sodio"], 50)

    def test_numeros_fuera_de_rango_se_descartan(self):
        r = t.limpiar_tabla({"kcal": 60, "proteinas": 3, "fibra": 5000, "azucares": -2})
        self.assertNotIn("fibra", r["tabla"])
        self.assertNotIn("azucares", r["tabla"])

    def test_sin_calorias_o_proteinas_es_ilegible(self):
        self.assertFalse(t.limpiar_tabla({"proteinas": 3})["legible"])
        self.assertFalse(t.limpiar_tabla({"kcal": 60})["legible"])
        self.assertFalse(t.limpiar_tabla({"es_tabla": False})["legible"])
        self.assertFalse(t.limpiar_tabla("basura")["legible"])

    def test_porcion_sin_gramos_es_ilegible(self):
        self.assertFalse(t.limpiar_tabla({"base": "porcion", "kcal": 60, "proteinas": 3})["legible"])

    def test_campos_de_mas_no_salen(self):
        r = t.limpiar_tabla({"kcal": 60, "proteinas": 3, "fabricante": "Calle Falsa 123", "nombre": "Yogur"})
        self.assertEqual(set(r), {"legible", "base", "gramos_porcion", "tabla", "nombre"})
        self.assertNotIn("Calle", str(r))


class Endpoint(unittest.TestCase):
    def setUp(self):
        for parche in (mock.patch.object(main, "_topes_tickets", main.tickets.Topes()),):
            parche.start()
            self.addCleanup(parche.stop)
        self.cliente = TestClient(main.app)

    def _leer(self, falsa="porcion", activo="1"):
        entorno = {"FOTOS_DE_TICKETS": activo, "TABLA_FALSA": falsa}
        with mock.patch.dict(os.environ, entorno):
            os.environ.pop("K_SERVICE", None)
            with mock.patch.object(main, "_cliente_gemini_tickets", side_effect=AssertionError("sin Gemini")):
                return self.cliente.post("/api/nutricion/leer-tabla", json={"foto": FOTO})

    def test_lectura_por_porcion_sin_texto_de_mas(self):
        r = self._leer("porcion")
        self.assertEqual(r.status_code, 200)
        j = r.json()
        self.assertTrue(j["legible"])
        self.assertEqual((j["base"], j["gramos_porcion"]), ("porcion", 30))
        self.assertEqual(j["tabla"]["kcal"], 120)
        self.assertNotIn("Calle Falsa", r.text)

    def test_100g_y_kj(self):
        self.assertEqual(self._leer("100g").json()["tabla"]["sodio"], 50)
        self.assertAlmostEqual(self._leer("kj").json()["tabla"]["kcal"], 439.8, places=1)

    def test_ilegible(self):
        self.assertEqual(self._leer("ilegible").json(), {"legible": False})

    def test_interruptor_apagado(self):
        self.assertEqual(self._leer(activo="0").status_code, 503)

    def test_tope_por_ip(self):
        main._topes_tickets = main.tickets.Topes(por_hora_por_ip=1)
        self.assertEqual(self._leer().status_code, 200)
        self.assertEqual(self._leer().status_code, 429)

    def test_tope_del_dia(self):
        main._topes_tickets = main.tickets.Topes(por_dia=1)
        self.assertEqual(self._leer().status_code, 200)
        r = self._leer()
        self.assertEqual(r.status_code, 503)
        self.assertIn("a mano", r.json()["detail"])


if __name__ == "__main__":
    unittest.main()
