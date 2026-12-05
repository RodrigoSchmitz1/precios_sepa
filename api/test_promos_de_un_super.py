"""
Tests de la pagina de promos de un super (openspec promos-de-un-super), sin
BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_promos_de_un_super -v
"""

import unittest
from unittest import mock

from fastapi.testclient import TestClient

import main
from mapa_promos import armar_indice, cadenas_del_pais, nombre_de_cadena, promos_de_cadena, vidriera
from test_vidriera import CENTRO, HOY, SUCURSALES, TODAS_DIA, promo, suc

LEJOS = "Vigencia desde el 10/11/2026 al 31/12/2099"


def ids(filas):
    return [f["id_producto"] for f in filas]


class TestCuentaComoLaFila(unittest.TestCase):
    """La cantidad de la fila de la vidriera y la de la pagina coinciden."""

    def setUp(self):
        # Dia y Carrefour del mismo comercio no existen en la realidad, pero una
        # promo del mismo comercio con dos banderas si: Express (10-5) es otra
        # bandera de Carrefour, mas cerca que la sucursal 10-1.
        self.sucursales = SUCURSALES + [suc("10-5", "Carrefour Express", lat=-34.5805)]
        self.indice = armar_indice(self.sucursales, [
            promo("aceite", 35.0, TODAS_DIA),
            promo("arroz", 20.0, TODAS_DIA[:2]),
            promo("vencida", 50.0, TODAS_DIA, leyenda="Vigencia desde el 10/11/2026 al 20/11/2026"),
            promo("lavandina", 25.0, ["10-1"], rubro="Limpieza"),
            promo("dos banderas", 15.0, ["10-1", "10-5"]),
            promo("lejos", 40.0, ["10-9"], rubro="Limpieza"),
            promo("shampoo", 30.0, ["90-1"], rubro="Perfumeria"),
            promo("panel", 45.0, TODAS_DIA, rubro="No alimentario"),
        ] + [promo(f"a{n}", 5.0 + n, ["15-2"]) for n in range(6)])

    def comparar(self, latitud, longitud):
        # Con pocas promos por sucursal todas las cadenas "casi no informan" y no
        # tendrian fila: se baja el umbral para comparar cada fila con su pagina.
        with mock.patch("mapa_promos.POCAS_PROMOS_POR_SUCURSAL", 0):
            r = vidriera(self.indice, latitud, longitud, hoy=HOY)
        self.assertTrue(r["cadenas"])
        for fila in r["cadenas"]:
            filas, hay_mas = promos_de_cadena(self.indice, fila["cadena"], latitud, longitud, hoy=HOY, limite=1000)
            self.assertFalse(hay_mas)
            self.assertEqual(len(filas), fila["cantidad"], fila["cadena"])
            # Las cuatro de la fila estan en la pagina.
            self.assertLessEqual(set(ids(fila["promos"])), set(ids(filas)))

    def test_con_zona(self):
        self.comparar(*CENTRO)

    def test_sin_zona(self):
        self.comparar(None, None)

    def test_sin_zona_con_las_posiciones_guardadas(self):
        del_pais = cadenas_del_pais(self.indice, HOY)
        for cadena in del_pais:
            con, _ = promos_de_cadena(self.indice, cadena, hoy=HOY, del_pais=del_pais)
            sin, _ = promos_de_cadena(self.indice, cadena, hoy=HOY)
            self.assertEqual(con, sin)

    def test_con_zona_deja_afuera_lo_lejano_y_lo_vencido(self):
        filas, _ = promos_de_cadena(self.indice, "Dia", *CENTRO, hoy=HOY)
        self.assertNotIn("vencida", ids(filas))
        # Con zona, No alimentario entra (como en la vidriera).
        self.assertIn("panel", ids(filas))
        carrefour, _ = promos_de_cadena(self.indice, "Carrefour", *CENTRO, hoy=HOY)
        self.assertNotIn("lejos", ids(carrefour))

    def test_sin_zona_solo_la_compra_semanal(self):
        filas, _ = promos_de_cadena(self.indice, "Dia", hoy=HOY)
        self.assertNotIn("panel", ids(filas))
        carrefour, _ = promos_de_cadena(self.indice, "Carrefour", hoy=HOY)
        # Sin zona no hay "lejos": entra todo el pais.
        self.assertIn("lejos", ids(carrefour))
        self.assertIn("lavandina", ids(carrefour))

    def test_la_promo_de_dos_banderas_va_a_la_mas_cercana(self):
        express, _ = promos_de_cadena(self.indice, "Carrefour Express", *CENTRO, hoy=HOY)
        carrefour, _ = promos_de_cadena(self.indice, "Carrefour", *CENTRO, hoy=HOY)
        self.assertIn("dos banderas", ids(express))
        self.assertNotIn("dos banderas", ids(carrefour))
        # Y dice en cuantas sucursales de esa cadena esta, no del comercio.
        fila = next(f for f in express if f["id_producto"] == "dos banderas")
        self.assertEqual([self.indice.sucursales[s]["cadena"] for s in fila["sucursales"]], ["Carrefour Express"])

    def test_farmacia_no_tiene_pagina_con_promos(self):
        filas, _ = promos_de_cadena(self.indice, "Farmacity", *CENTRO, hoy=HOY)
        self.assertEqual(filas, [])


class TestLista(unittest.TestCase):
    def setUp(self):
        self.indice = armar_indice(SUCURSALES, [promo(f"p{n}", 50.0 - n, TODAS_DIA[: 1 + n % 8]) for n in range(30)]
                                   + [promo("aceite girasol", 1.0, TODAS_DIA)])

    def test_de_mayor_a_menor_descuento_con_todas_sus_sucursales_cerca(self):
        filas, _ = promos_de_cadena(self.indice, "Dia", *CENTRO, hoy=HOY)
        descuentos = [f["descuento_pct"] for f in filas]
        self.assertEqual(descuentos, sorted(descuentos, reverse=True))
        self.assertEqual(filas[-1]["total_sucursales"], 8)
        self.assertEqual(len(filas[-1]["sucursales"]), 8)
        self.assertEqual(filas[0]["vigente_hasta"], "2026-11-30")
        self.assertFalse(filas[0]["requiere_compra_multiple"])

    def test_limite_y_hay_mas(self):
        filas, hay_mas = promos_de_cadena(self.indice, "Dia", *CENTRO, hoy=HOY, limite=10)
        self.assertEqual((len(filas), hay_mas), (10, True))
        filas, hay_mas = promos_de_cadena(self.indice, "Dia", *CENTRO, hoy=HOY, limite=31)
        self.assertEqual((len(filas), hay_mas), (31, False))

    def test_busqueda(self):
        filas, _ = promos_de_cadena(self.indice, "Dia", *CENTRO, hoy=HOY, busqueda="GIRASOL")
        self.assertEqual(ids(filas), ["aceite girasol"])

    def test_nombre_por_slug(self):
        indice = armar_indice([suc("15-1", "Día"), suc("20-1", "Cooperativa Obrera")], [])
        self.assertEqual(nombre_de_cadena(indice, "dia"), "Día")
        self.assertEqual(nombre_de_cadena(indice, "cooperativa-obrera"), "Cooperativa Obrera")
        self.assertEqual(nombre_de_cadena(indice, "Día"), "Día")
        self.assertIsNone(nombre_de_cadena(indice, "jumbo"))


class TestEndpoint(unittest.TestCase):
    def setUp(self):
        self.cliente = TestClient(main.app)
        self.original = main._indice_mapa
        indice = armar_indice(SUCURSALES, [
            promo("aceite", 35.0, TODAS_DIA, leyenda=LEJOS),
            promo("arroz", 20.0, TODAS_DIA[:2], leyenda=LEJOS),
            promo("lavandina", 25.0, ["10-1"], rubro="Limpieza", leyenda=LEJOS),
        ])
        main._indice_mapa = lambda: indice
        main._cadenas_del_pais.clear()
        main._vidriera_nacional.clear()

    def tearDown(self):
        main._indice_mapa = self.original

    def test_con_zona_por_slug_sin_bigquery(self):
        with mock.patch.object(main, "cliente_bq") as bq:
            r = self.cliente.get("/api/promos/super/dia", params={"latitud": CENTRO[0], "longitud": CENTRO[1]})
            bq.query.assert_not_called()
        self.assertEqual(r.status_code, 200)
        datos = r.json()
        self.assertEqual(datos["cadena"], "Dia")
        self.assertTrue(datos["con_zona"])
        self.assertEqual(ids(datos["promos"]), ["aceite", "arroz"])
        self.assertFalse(datos["hay_mas"])
        # Cada sucursal que nombran las promos viaja una vez.
        self.assertEqual(len(datos["sucursales"]), 8)

    def test_sin_zona_cuenta_como_la_fila_de_la_vidriera(self):
        with mock.patch("mapa_promos.POCAS_PROMOS_POR_SUCURSAL", 0):
            vid = self.cliente.get("/api/promos/vidriera").json()
        self.assertEqual({f["cadena"] for f in vid["cadenas"]}, {"Dia", "Carrefour"})
        for fila in vid["cadenas"]:
            r = self.cliente.get(f"/api/promos/super/{fila['cadena']}").json()
            self.assertEqual(len(r["promos"]), fila["cantidad"])
            self.assertFalse(r["con_zona"])

    def test_busqueda_y_limite(self):
        r = self.cliente.get("/api/promos/super/dia", params={"busqueda": "arroz"}).json()
        self.assertEqual(ids(r["promos"]), ["arroz"])
        r = self.cliente.get("/api/promos/super/dia", params={"limite": 1}).json()
        self.assertEqual((len(r["promos"]), r["hay_mas"]), (1, True))

    def test_cadena_que_no_existe(self):
        self.assertEqual(self.cliente.get("/api/promos/super/jumbo").status_code, 404)
        self.assertEqual(self.cliente.get("/api/promos/super/" + "x" * 200).status_code, 404)


if __name__ == "__main__":
    unittest.main()
