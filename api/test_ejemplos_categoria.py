"""
El producto de cada categoria para Mas barato (openspec diseno-v2), sin BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_ejemplos_categoria -v
"""

import unittest
from unittest import mock

from fastapi.testclient import TestClient

import main
import mismo_producto

INDICE = {
    "1": {"categoria": "Yerba mate", "empresas": 5, "cadenas": 9},
    "2": {"categoria": "Yerba mate", "empresas": 8, "cadenas": 12},
    "3": {"categoria": "Yerba mate", "empresas": 8, "cadenas": 10},
    "4": {"categoria": "Aceite", "empresas": 3, "cadenas": 4},
    "5": {"categoria": None, "empresas": 20, "cadenas": 20},
}


class TestEjemplosPorCategoria(unittest.TestCase):
    def test_el_que_venden_mas_empresas_y_despues_mas_cadenas(self):
        self.assertEqual(mismo_producto.ejemplos_por_categoria(INDICE), {"Aceite": "4", "Yerba mate": "2"})

    def test_el_endpoint_sale_del_indice_en_memoria(self):
        main._ejemplos_armados.clear()
        with mock.patch.object(main, "_indice_mismo_producto", return_value=INDICE):
            r = TestClient(main.app).get("/api/mismo-producto/ejemplos-por-categoria")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json(), {"Aceite": "4", "Yerba mate": "2"})


if __name__ == "__main__":
    unittest.main()
