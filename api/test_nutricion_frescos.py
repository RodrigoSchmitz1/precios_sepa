"""
Las frutas y verduras (openspec frutas-y-verduras), sin red ni BigQuery.

    cd api && SIN_BIGQUERY=1 venv/Scripts/python.exe -m unittest test_nutricion_frescos -v
"""

import json
import unittest
from pathlib import Path
from unittest import mock

from fastapi.testclient import TestClient

import main
import nutricion
import nutricion_frescos

RUTA = Path(__file__).parent / "datos" / "frutas_y_verduras.json"


class TestFrutasYVerduras(unittest.TestCase):
    def setUp(self):
        self.cliente = TestClient(main.api)

    def alimento(self, clave):
        r = self.cliente.get("/nutricion/frutas-y-verduras").json()
        return next(a for a in r["alimentos"] if a["clave"] == clave)

    def test_la_banana_con_su_unidad_y_la_fuente(self):
        r = self.cliente.get("/nutricion/frutas-y-verduras").json()
        banana = self.alimento("banana")
        self.assertEqual((banana["crudo"]["kcal"], banana["crudo"]["hidratos"]), (89, 20.2))
        self.assertIn({"nombre": "1 mediana", "gramos": 118}, banana["crudo"]["unidades"])
        self.assertIn("USDA FoodData Central", r["fuente"])
        self.assertEqual(r["umbrales"]["maximo_suma_macros"], nutricion.MAXIMO_SUMA_MACROS)

    def test_la_papa_trae_el_cocido_con_la_coccion(self):
        papa = self.alimento("papa")
        self.assertEqual((papa["crudo"]["kcal"], papa["cocido"]["kcal"], papa["cocido"]["como"]), (77, 87, "hervida"))

    def test_estan_los_48_y_los_dos_grupos(self):
        alimentos = nutricion_frescos.DATOS["alimentos"]
        self.assertEqual(len(alimentos), 48)
        self.assertEqual({a["grupo"] for a in alimentos}, {"Frutas", "Verduras"})

    def test_las_arvejas_pasan_gracias_a_la_fibra(self):
        self.assertEqual(self.alimento("arvejas")["crudo"]["fibra"], 5.7)

    def test_un_valor_invalido_se_descarta(self):
        bueno = {"kcal": 89, "proteinas": 1.1, "hidratos": 20.2, "grasas": 0.3}
        malo = {"kcal": 10, "proteinas": 20, "hidratos": 0, "grasas": 10}
        alimentos = nutricion_frescos.leer_alimentos({"alimentos": [
            {"clave": "a", "crudo": bueno},
            {"clave": "b", "crudo": malo},
            {"clave": "c", "crudo": bueno, "cocido": malo},
        ]})["alimentos"]
        self.assertEqual([a["clave"] for a in alimentos], ["a", "c"])
        self.assertNotIn("cocido", alimentos[1])

    def test_ningun_alimento_del_archivo_se_descarta(self):
        crudos = json.loads(RUTA.read_text(encoding="utf-8"))["alimentos"]
        self.assertEqual(len(crudos), len(nutricion_frescos.DATOS["alimentos"]))

    def test_todos_tienen_desperdicio(self):
        for a in nutricion_frescos.DATOS["alimentos"]:
            with self.subTest(a["clave"]):
                self.assertIn("porcentaje", a["desperdicio"])

    def test_no_hay_precios_de_frescos(self):
        # Las cadenas no autorizaron leer sus catalogos (openspec frutas-y-verduras).
        self.assertEqual(self.cliente.get("/frutas-y-verduras/precios").status_code, 404)

    def test_no_consulta_bigquery(self):
        with mock.patch.object(main.cliente_bq, "query", side_effect=AssertionError("consulto BigQuery")):
            self.assertEqual(self.cliente.get("/nutricion/frutas-y-verduras").status_code, 200)


RUTA_PLATOS = Path(__file__).parent / "datos" / "platos.json"


class TestPlatos(unittest.TestCase):
    """La base de platos (openspec foto-del-plato)."""

    def setUp(self):
        self.cliente = TestClient(main.api)

    def test_la_milanesa_con_sus_valores_y_su_porcion(self):
        r = self.cliente.get("/nutricion/platos").json()
        milanesa = next(p for p in r["alimentos"] if p["clave"] == "milanesa-de-carne-frita")
        self.assertEqual((milanesa["valores"]["kcal"], milanesa["grupo"]), (238, "Platos"))
        self.assertTrue(milanesa["valores"]["unidades"])
        self.assertIn("USDA FoodData Central", r["fuente"])
        self.assertEqual(r["umbrales"]["maximo_suma_macros"], nutricion.MAXIMO_SUMA_MACROS)

    def test_ningun_plato_del_archivo_se_descarta(self):
        del_archivo = json.loads(RUTA_PLATOS.read_text(encoding="utf-8"))["alimentos"]
        self.assertGreaterEqual(len(del_archivo), 25)
        self.assertEqual(len(del_archivo), len(nutricion_frescos.PLATOS["alimentos"]))

    def test_un_plato_invalido_se_descarta(self):
        bueno = {"kcal": 238, "proteinas": 27.3, "hidratos": 9.6, "grasas": 9.2}
        malo = {"kcal": 10, "proteinas": 20, "hidratos": 0, "grasas": 10}
        platos = nutricion_frescos.leer_platos({"alimentos": [
            {"clave": "a", "valores": bueno},
            {"clave": "b", "valores": malo},
            {"clave": "c"},
        ]})["alimentos"]
        self.assertEqual([p["clave"] for p in platos], ["a"])

    def test_cada_plato_tiene_fuente_fdc_y_porcion(self):
        for p in nutricion_frescos.PLATOS["alimentos"]:
            with self.subTest(p["clave"]):
                self.assertIn("fdc", p["valores"])
                self.assertTrue(p["valores"]["unidades"])

    def test_no_consulta_bigquery(self):
        with mock.patch.object(main.cliente_bq, "query", side_effect=AssertionError("consulto BigQuery")):
            self.assertEqual(self.cliente.get("/nutricion/platos").status_code, 200)


if __name__ == "__main__":
    unittest.main()
