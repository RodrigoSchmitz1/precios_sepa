"""
Los cortes de Mis comidas (openspec registro-de-comidas), sin red ni BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_nutricion_cortes -v
"""

import json
import os
import unittest
from pathlib import Path
from unittest import mock

from fastapi.testclient import TestClient

import main
import nutricion
import nutricion_cortes

CASOS = json.loads((Path(__file__).parent / "fixtures" / "validacion_tablas.json").read_text(encoding="utf-8"))


class TestCortes(unittest.TestCase):
    def setUp(self):
        self.cliente = TestClient(main.api)

    def test_la_suprema_con_su_fuente_y_umbrales(self):
        r = self.cliente.get("/nutricion/cortes").json()
        suprema = next(c for c in r["cortes"] if c["nombre"] == "Pechuga sin piel (suprema)")
        self.assertEqual((suprema["crudo"]["kcal"], suprema["crudo"]["proteinas"]), (120, 22.5))
        self.assertEqual((suprema["cocido"]["kcal"], suprema["cocido"]["proteinas"], suprema["cocido"]["como"]), (165, 31, "al horno"))
        self.assertIn("USDA FoodData Central", r["fuente"])
        self.assertEqual(r["umbrales"]["maximo_suma_macros"], nutricion.MAXIMO_SUMA_MACROS)

    def test_estan_los_27_cortes(self):
        self.assertEqual(len(nutricion_cortes.DATOS["cortes"]), 27)

    def test_un_corte_que_no_cierra_no_aparece(self):
        bueno = {"kcal": 120, "proteinas": 22.5, "hidratos": 0, "grasas": 2.6}
        malo = {"kcal": 50, "proteinas": 20, "hidratos": 0, "grasas": 10}
        cortes = nutricion_cortes.leer_cortes({"cortes": [
            {"clave": "a", "crudo": bueno},
            {"clave": "b", "crudo": malo},
            {"clave": "c", "crudo": bueno, "cocido": malo},
        ]})["cortes"]
        self.assertEqual([c["clave"] for c in cortes], ["a", "c"])
        self.assertNotIn("cocido", cortes[1])

    def test_no_consulta_bigquery(self):
        with mock.patch.object(main.cliente_bq, "query", side_effect=AssertionError("consulto BigQuery")):
            self.assertEqual(self.cliente.get("/nutricion/cortes").status_code, 200)

    def test_dice_si_hay_tablas_compartidas(self):
        with mock.patch.dict(os.environ, {"TABLAS_DE_USUARIOS_ACTIVAS": ""}):
            self.assertFalse(self.cliente.get("/nutricion/cortes").json()["tablas_compartidas"])
        with mock.patch.dict(os.environ, {"TABLAS_DE_USUARIOS_ACTIVAS": "1"}):
            self.assertTrue(self.cliente.get("/nutricion/cortes").json()["tablas_compartidas"])


class TestMismosCasosQueElFrontend(unittest.TestCase):
    """utils/comidas.test.ts corre este mismo archivo contra validarTabla."""

    def test_los_casos(self):
        for caso in CASOS:
            with self.subTest(caso["caso"]):
                self.assertEqual(nutricion.tabla_valida(caso["tabla"]), caso["valida"])


class Hueso(unittest.TestCase):
    """openspec descontar-el-hueso: los cortes con dato de SR28, y ninguno mas."""

    def test_cortes_con_hueso(self):
        con = {c["clave"]: c["hueso"] for c in nutricion_cortes.DATOS["cortes"] if "hueso" in c}
        self.assertEqual(con, {
            "pollo-pata-sin-piel": 33, "pollo-pata-con-piel": 33,
            "pollo-pata-muslo-sin-piel": 27, "pollo-pata-muslo-con-piel": 27,
            "pollo-alitas": 38, "pollo-entero-con-piel": 32, "pollo-entero-sin-piel": 32,
            "vaca-osobuco": 34, "vaca-asado-de-tira": 27,
        })


if __name__ == "__main__":
    unittest.main()
