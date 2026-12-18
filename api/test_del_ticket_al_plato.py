"""Los productos de un ticket y las anotaciones que salen de ellos (openspec
del-ticket-al-plato), sin red ni BigQuery.

    cd api && SIN_BIGQUERY=1 venv/Scripts/python.exe -m unittest test_del_ticket_al_plato -v
"""

import os
import unittest
from unittest import mock

os.environ.setdefault("SIN_BIGQUERY", "1")

from fastapi.testclient import TestClient

import espacio
import main
import nutricion


def producto(id_producto, categoria="Fideos", rubro="Almacen", cantidad=500.0, unidad="g"):
    return {"id_producto": id_producto, "descripcion": f"PRODUCTO {id_producto}", "marca": "Marca", "categoria": categoria,
            "rubro": rubro, "cantidad_normalizada": cantidad, "unidad_normalizada": unidad, "precios": []}


INDICE = {p["id_producto"]: p for p in (
    producto("111"),
    producto("222"),
    producto("333", categoria="Limpieza del hogar", rubro="Limpieza", cantidad=1000.0, unidad="cc"),
    producto("444", cantidad=None, unidad=None),
    producto("555", categoria="Alimentos para bebe", rubro="Bebes"),
)}
TABLA = {"kcal": 350.0, "proteinas": 12.0, "hidratos": 72.0, "grasas": 1.5}
DATOS = {"fecha": "2026-12-15", "tablas": {"111": TABLA, "444": TABLA}}


class Productos(unittest.TestCase):
    def setUp(self):
        for objeto, nombre, valor in ((main, "_indice_mismo_producto", lambda: INDICE), (nutricion, "DATOS", DATOS)):
            parche = mock.patch.object(objeto, nombre, valor)
            parche.start()
            self.addCleanup(parche.stop)
        self.cliente = TestClient(main.app)

    def pedir(self, ids):
        return self.cliente.post("/api/nutricion/productos", json={"ids": ids})

    def test_con_tabla(self):
        j = self.pedir(["111"]).json()
        self.assertEqual(j["fecha"], "2026-12-15")
        p = j["productos"]["111"]
        self.assertEqual((p["tabla"], p["tamano"], p["unidad_normalizada"]), (TABLA, 500.0, "g"))
        self.assertTrue(p["nombre"])

    def test_comida_sin_tabla_vuelve_con_tabla_nula(self):
        j = self.pedir(["222", "555"]).json()["productos"]
        self.assertIsNone(j["222"]["tabla"])
        self.assertIn("555", j)

    def test_id_desconocido_y_lo_que_no_se_come_no_vuelven(self):
        self.assertEqual(self.pedir(["999", "333"]).json()["productos"], {})

    def test_sin_tamano(self):
        p = self.pedir(["444"]).json()["productos"]["444"]
        self.assertEqual((p["tamano"], p["unidad_normalizada"]), (None, None))

    def test_tope_de_60_ids(self):
        self.assertEqual(self.pedir(["111"] * 60).status_code, 200)
        self.assertEqual(self.pedir(["111"] * 61).status_code, 422)
        self.assertEqual(self.pedir([]).status_code, 422)

    def test_no_consulta_bigquery(self):
        with mock.patch.object(main.cliente_bq, "query", side_effect=AssertionError("consulto BigQuery")):
            self.assertEqual(self.pedir(["111", "222"]).status_code, 200)


class AnotacionDelTicket(unittest.TestCase):
    def anotacion(self, **campos):
        return {"id": "a1", "nombre": "Fideos", "origen": "sepa", "gramos": 250, "por100": TABLA, **campos}

    def test_vieja_de_foto(self):
        self.assertTrue(espacio._anotacion_valida(self.anotacion(desde="foto")))

    def test_del_ticket_con_su_precio(self):
        a = self.anotacion(desde="ticket", del_ticket={"gasto": "mabc-12", "renglon": 3},
                           costo={"precio_kg": 3000.0, "fuente": "ticket", "cadena": "Coto", "fecha": "2026-12-15"})
        self.assertTrue(espacio._anotacion_valida(a))

    def test_del_ticket_mal_formado(self):
        for mal in ("x", {}, {"gasto": "g"}, {"gasto": "", "renglon": 0}, {"gasto": "g" * 65, "renglon": 0},
                    {"gasto": "g", "renglon": -1}, {"gasto": "g", "renglon": 201}, {"gasto": "g", "renglon": 1.5},
                    {"gasto": "g", "renglon": True}, {"gasto": "g", "renglon": 0, "de_mas": 1}):
            with self.subTest(del_ticket=mal):
                self.assertFalse(espacio._anotacion_valida(self.anotacion(desde="ticket", del_ticket=mal)))

    def test_costo_o_desde_mal_formados(self):
        for campos in ({"desde": "otro"}, {"costo": "caro"}, {"costo": {"precio_kg": -1, "fuente": "ticket"}},
                       {"costo": {"precio_kg": 1, "fuente": "otra"}}, {"costo": {"precio_kg": 1, "fuente": "ticket", "fecha": "ayer"}}):
            with self.subTest(campos=campos):
                self.assertFalse(espacio._anotacion_valida(self.anotacion(**campos)))


if __name__ == "__main__":
    unittest.main()
