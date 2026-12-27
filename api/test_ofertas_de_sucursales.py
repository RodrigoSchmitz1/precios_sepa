"""
Tests de las ofertas de una sucursal (openspec ofertas-en-una-pantalla), sin
BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_ofertas_de_sucursales -v
"""

import unittest
from unittest import mock

from fastapi.testclient import TestClient

import main
from mapa_promos import armar_indice, gondola_de, ofertas_de_sucursales
from test_vidriera import CENTRO, HOY, promo, suc

SUCURSALES = [
    suc("15-1", "Dia", lat=-34.581),
    suc("15-2", "Dia", lat=-34.590),
    # Dos banderas del mismo comercio: Express mas cerca que Market.
    suc("10-5", "Express", lat=-34.5805),
    suc("10-1", "Market", lat=-34.583),
    suc("10-9", "Market", lat=-34.680),
    suc("20-1", "Coto", lat=-34.581),
    suc("30-1", "Maxi", lat=-34.581, formato="mayorista"),
    suc("90-1", "Farmacity", lat=-34.580, formato="farmacia"),
]
PROMOS = [
    promo("aceite", 35.0, ["15-1", "15-2"]),
    promo("leche", 24.0, ["15-1"], rubro="Lacteos", precio_promo=1900.0),
    promo("leche", 21.0, ["10-1"], rubro="Lacteos", precio_promo=1970.0),
    promo("dos banderas", 15.0, ["10-1", "10-5"], rubro="Condimentos"),
    promo("vencida", 50.0, ["15-1"], leyenda="Vigencia desde el 10/11/2026 al 20/11/2026"),
    promo("yerba", 30.0, ["15-2"], rubro="Infusiones y azucares"),
    promo("express", 10.0, ["10-5"], rubro="Aceites y grasas"),
    promo("coto", 40.0, ["20-1"]),
    promo("bulto", 40.0, ["30-1"], unidades_bulto=6),
    promo("farmacia", 40.0, ["90-1"]),
] + [promo(f"limpia{n}", 5.0 + n, ["15-1"], rubro="Limpieza") for n in range(6)]


def indice():
    return armar_indice(SUCURSALES, PROMOS)


def pedir(**extra):
    # Coto es la unica que "casi no informa": con 1 promo por sucursal.
    def flojas(_indice, cadenas):
        return sorted(c for c in cadenas if c == "Coto")

    with mock.patch("mapa_promos.poco_informan", flojas):
        return ofertas_de_sucursales(indice(), *CENTRO, hoy=HOY, **extra)


def ids(filas):
    return [f["id_producto"] for f in filas]


def todas(respuesta):
    """Todo lo que se puede desplegar, gondola por gondola."""
    resultado = []
    for g in respuesta["gondolas"]:
        entera = pedir(cadena=respuesta["cadena"], elegidas=respuesta["elegidas"], gondola=g["gondola"])
        ofertas = next(x for x in entera["gondolas"] if x["gondola"] == g["gondola"])["ofertas"]
        assert len(ofertas) == g["cantidad"], g
        resultado += ofertas
    return resultado


class TestSucursales(unittest.TestCase):
    def test_la_mas_cercana_de_cada_super(self):
        r = pedir(cadena="dia")
        self.assertEqual(r["cadena"], "Dia")
        self.assertEqual(r["elegidas"], ["15-1"])
        self.assertNotIn("yerba", ids(todas(r)))

    def test_elegir_otra_sucursal(self):
        r = pedir(cadena="Dia", elegidas=["15-2"])
        self.assertEqual(r["elegidas"], ["15-2"])
        self.assertEqual(sorted(ids(todas(r))), ["aceite", "yerba"])

    def test_sucursal_inexistente_o_lejana(self):
        self.assertEqual(pedir(cadena="Dia", elegidas=["99-9"])["elegidas"], ["15-1"])
        self.assertEqual(pedir(cadena="Market", elegidas=["10-9"])["elegidas"], ["10-1"])

    def test_una_promo_de_dos_banderas_esta_en_las_dos(self):
        self.assertIn("dos banderas", ids(todas(pedir(cadena="Market"))))
        self.assertIn("dos banderas", ids(todas(pedir(cadena="Express"))))

    def test_todos_cada_producto_una_vez_al_menor_precio(self):
        r = pedir()
        self.assertIsNone(r["cadena"])
        filas = todas(r)
        leches = [f for f in filas if f["id_producto"] == "leche"]
        self.assertEqual([(f["cadena"], f["precio_promo"]) for f in leches], [("Dia", 1900.0)])
        self.assertEqual(ids(filas).count("dos banderas"), 1)
        self.assertEqual(r["total"], len(filas))

    def test_vencidas_farmacias_mayoristas_y_flojas(self):
        r = pedir()
        for fuera in ("vencida", "farmacia", "bulto", "coto"):
            self.assertNotIn(fuera, ids(todas(r)))
        self.assertEqual(r["poco_informan"], ["Coto"])
        cadenas = [s["cadena"] for s in r["supers"]]
        self.assertNotIn("Coto", cadenas)
        self.assertNotIn("Farmacity", cadenas)
        self.assertEqual(cadenas[-1], "Maxi")
        self.assertTrue(r["supers"][-1]["mayorista"])

    def test_el_mayorista_se_ve_si_se_elige(self):
        r = pedir(cadena="maxi")
        self.assertEqual(todas(r)[0]["unidades_bulto"], 6)

    def test_super_que_no_esta_cerca(self):
        r = pedir(cadena="no existe")
        self.assertIsNone(r["cadena"])
        self.assertGreater(r["total"], 0)

    def test_la_cantidad_de_cada_sucursal_es_la_que_se_despliega(self):
        for s in pedir()["sucursales"]:
            r = pedir(cadena=s["cadena"], elegidas=[s["sucursal"]])
            self.assertEqual(r["elegidas"], [s["sucursal"]])
            self.assertEqual(s["cantidad"], len(todas(r)), s["sucursal"])

    def test_cuatro_por_gondola_con_el_mayor_descuento(self):
        limpieza = next(g for g in pedir(cadena="Dia")["gondolas"] if g["gondola"] == "limpieza")
        self.assertEqual(limpieza["cantidad"], 6)
        self.assertEqual(ids(limpieza["ofertas"]), ["limpia5", "limpia4", "limpia3", "limpia2"])

    def test_gondolas_en_orden_y_condimentos_en_almacen(self):
        r = pedir()
        self.assertEqual([g["gondola"] for g in r["gondolas"]], ["almacen", "lacteos", "limpieza"])
        self.assertIn("express", ids(r["gondolas"][0]["ofertas"]))
        self.assertEqual(gondola_de("aceites-y-grasas"), "almacen")
        self.assertEqual(gondola_de(None), "otros")

    def test_busqueda(self):
        self.assertEqual(ids(pedir(cadena="Market", busqueda="yerba")["resultados"]), [])
        r = pedir(cadena="Dia", busqueda="Producto aceité")
        self.assertEqual(ids(r["resultados"]), ["aceite"])
        self.assertNotIn("gondolas", r)

    def test_los_productos_de_la_persona(self):
        r = pedir(cadena="Dia", productos=["limpia0", "no hay"])
        self.assertEqual(ids(r["habituales"]), ["limpia0"])
        self.assertEqual(pedir()["habituales"], [])


class TestPedido(unittest.TestCase):
    def setUp(self):
        self.cliente = TestClient(main.app)

    def pedir(self, **cuerpo):
        with mock.patch.object(main, "_indice_mapa", return_value=indice()), \
                mock.patch.object(main, "_hoy_en_argentina", return_value=HOY), \
                mock.patch("mapa_promos.POCAS_PROMOS_POR_SUCURSAL", 0):
            return self.cliente.post("/api/promos/sucursales",
                                     json={"latitud": CENTRO[0], "longitud": CENTRO[1], **cuerpo})

    def test_responde(self):
        r = self.pedir(cadena="dia")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["elegidas"], ["15-1"])

    def test_mas_de_100_productos(self):
        self.assertEqual(self.pedir(productos=[str(n) for n in range(101)]).status_code, 422)
        self.assertEqual(self.pedir(productos=[str(n) for n in range(100)]).status_code, 200)


if __name__ == "__main__":
    unittest.main()
