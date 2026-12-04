"""Cadenas leidas de su tienda online (openspec sumar-monarca), sin BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_tiendas_online -v

Monarca no informa a SEPA: su precio sale de la API de su tienda. La app lo dice
junto a cada precio, y la lista de esas cadenas sale del seed (columna origen
de mart_mapa_sucursales), no del nombre.
"""
import os
import unittest

if not os.environ.get("BIGQUERY_PROYECTO"):
    os.environ.setdefault("SIN_BIGQUERY", "1")

from fastapi.testclient import TestClient

import main
from mapa_promos import armar_indice
from test_mapa_promos import sucursal_en


def sucursales():
    return [
        {**sucursal_en("15-273", "Tandil", "AR-B", -37.3174, -59.1346, cadena="Dia"), "origen": "sepa"},
        {**sucursal_en("9001-1", "Tandil", "AR-B", -37.3175, -59.1348, cadena="Monarca"), "origen": "tienda_online"},
        {**sucursal_en("9001-2", "Tandil", "AR-B", -37.3212, -59.1498, cadena="Monarca"), "origen": "tienda_online"},
        # Una fila vieja del mart, sin la columna: cuenta como SEPA.
        sucursal_en("10-31", "Tandil", "AR-B", -37.3241, -59.1146, cadena="Carrefour"),
    ]


class TestIndice(unittest.TestCase):
    def test_las_cadenas_de_tienda_online_salen_del_origen(self):
        self.assertEqual(armar_indice(sucursales(), []).cadenas_tienda_online, ["Monarca"])

    def test_con_un_generador_no_se_pierden_las_sucursales(self):
        # leer_tabla entrega un generador: recorrerlo dos veces dejaba el mapa vacio.
        indice = armar_indice((s for s in sucursales()), [])
        self.assertEqual(len(indice.sucursales), 4)
        self.assertEqual(indice.cadenas_tienda_online, ["Monarca"])

    def test_sin_tiendas_online_la_lista_queda_vacia(self):
        self.assertEqual(armar_indice([sucursal_en("15-1", "Tandil", "AR-B", -37.3, -59.1)], []).cadenas_tienda_online, [])


class TestEndpoint(unittest.TestCase):
    def setUp(self):
        self.original = main._indice_mapa
        indice = armar_indice(sucursales(), [])
        main._indice_mapa = lambda: indice

    def tearDown(self):
        main._indice_mapa = self.original

    def test_origen_de_cadenas(self):
        r = TestClient(main.app).get("/api/cadenas/origen")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json(), {"tienda_online": ["Monarca"]})


if __name__ == "__main__":
    unittest.main()
