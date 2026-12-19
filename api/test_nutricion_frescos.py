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




class TestPreciosDeReferencia(unittest.TestCase):
    """Precios promedio del INDEC para el GBA (openspec ayudante-fitness)."""

    CLAVES = {"papa", "zapallo", "tomate"}
    SERIE = {"fuente": "precio promedio GBA, INDEC", "region": "GBA", "mes": "2026-11", "precios": {"papa": 1800, "zapallo": 1200.5}}

    def test_devuelve_fuente_region_y_mes(self):
        r = nutricion_frescos.leer_precios_de_referencia(self.SERIE, self.CLAVES)
        self.assertEqual((r["fuente"], r["region"], r["mes"]), ("precio promedio GBA, INDEC", "GBA", "2026-11"))
        self.assertEqual(r["precios"], {"papa": 1800.0, "zapallo": 1200.5})

    def test_una_serie_vieja_se_devuelve_con_su_mes_y_el_ayudante_decide_no_usarla(self):
        r = nutricion_frescos.leer_precios_de_referencia({**self.SERIE, "mes": "2026-08"}, self.CLAVES)
        self.assertEqual(r["mes"], "2026-08")

    def test_solo_claves_de_la_base_de_frescos_y_precios_en_rango(self):
        datos = {**self.SERIE, "precios": {"papa": 1800, "leche": 900, "tomate": 5, "zapallo": "caro", "banana": True}}
        r = nutricion_frescos.leer_precios_de_referencia(datos, self.CLAVES)
        self.assertEqual(r["precios"], {"papa": 1800.0})

    def test_sin_fuente_o_con_mes_invalido_no_hay_serie(self):
        for malo in ({}, {**self.SERIE, "mes": "noviembre"}, {**self.SERIE, "mes": "2026-13"}, {**self.SERIE, "fuente": None}):
            r = nutricion_frescos.leer_precios_de_referencia(malo, self.CLAVES)
            self.assertEqual((r["mes"], r["precios"]), (None, {}))

    def test_el_endpoint_responde_sin_catalogos_de_cadenas(self):
        cliente = TestClient(main.api)
        r = cliente.get("/nutricion/precios-de-referencia")
        self.assertEqual(r.status_code, 200)
        cuerpo = r.json()
        self.assertEqual(set(cuerpo), {"fuente", "region", "mes", "precios"})
        claves = {a["clave"] for a in nutricion_frescos.DATOS["alimentos"]} | {c["clave"] for c in nutricion_frescos.nutricion_cortes.DATOS["cortes"]}
        self.assertTrue(set(cuerpo["precios"]) <= claves)
        self.assertNotIn("cadena", json.dumps(cuerpo).lower())


if __name__ == "__main__":
    unittest.main()