"""Las direcciones de marcas (openspec comunidad-con-marcas-reales), sin BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_marcas_api -v
"""

import gzip
import io
import logging
import os
import sys
import time
import unittest
import uuid
from contextlib import redirect_stderr, redirect_stdout
from unittest import mock

os.environ.setdefault("SIN_BIGQUERY", "1")

from fastapi.testclient import TestClient  # noqa: E402

import almacen as almacenes  # noqa: E402
import cuenta  # noqa: E402
import main  # noqa: E402
import mapa_promos  # noqa: E402
import marcas  # noqa: E402
from mismo_producto import armar_indice  # noqa: E402
from test_mismo_producto import producto  # noqa: E402
from test_promos_productos import CENTRO, PROMOS, SUCURSALES, promo  # noqa: E402

TRES = {"Coto": (1000, 5), "Dia": (900, 5), "Carrefour": (1100, 5)}
HOY = "2026-11-18"
ZONA = {"latitud": CENTRO[0], "longitud": CENTRO[1]}


def filas(id_producto, marca, precios=TRES, categoria="Yerba mate", rubro="Infusiones y azucares"):
    return [{**f, "categoria": categoria, "rubro": rubro} for f in producto(id_producto, precios, descripcion=f"PRODUCTO {id_producto}", marca=marca)]


INDICE = armar_indice(
    [f for n in range(80) for f in filas(f"grande{n:02d}", "PLAYADITO")]
    + filas("levite", "LEVITE") + filas("levite2", "LEVITE")
    + filas("cafe", "CABRALES") + filas("cafe2", "CABRALES")
    + filas("galletitas", "OREO") + filas("galletitas2", "OREO")
    + filas("cerveza", "QUILMES", categoria="Cerveza", rubro="Bebidas") + filas("cerveza2", "QUILMES", categoria="Cerveza", rubro="Bebidas")
    + filas("sola", "UNAMARCA")
    + filas("sin", "SIN MARCA")
)


class Base(unittest.TestCase):
    def setUp(self):
        self.mapa = mapa_promos.armar_indice(SUCURSALES, PROMOS)
        self.parches = [
            mock.patch.object(main, "_indice_mismo_producto", lambda: INDICE),
            mock.patch.object(main, "_indice_mapa", lambda: self.mapa),
            mock.patch.object(main, "_hoy_en_argentina", lambda: HOY),
        ]
        for p in self.parches:
            p.start()
        self.cliente = TestClient(main.app)

    def tearDown(self):
        for p in self.parches:
            p.stop()


class TestListado(Base):
    def test_listado_con_umbral_y_etag(self):
        r = self.cliente.get("/api/marcas")
        self.assertEqual(r.status_code, 200)
        ids = [m[0] for m in r.json()["marcas"]]
        self.assertEqual(ids[0], "playadito")
        self.assertNotIn("unamarca", ids)
        self.assertNotIn("sinmarca", ids)
        self.assertEqual(r.json()["pared"], [i for i in marcas.DATOS["pared"] if i in ids])
        quilmes = next(m for m in r.json()["marcas"] if m[0] == "quilmes")
        self.assertEqual((quilmes[1], r.json()["rubros"][quilmes[2]], quilmes[4]), ("Quilmes", "Bebidas", 0))
        otra = self.cliente.get("/api/marcas", headers={"If-None-Match": r.headers["etag"]})
        self.assertEqual((otra.status_code, otra.content), (304, b""))

    def test_con_2400_marcas_pesa_menos_de_60_kb_comprimido(self):
        lista = {}
        for n in range(2400):
            clave = uuid.uuid5(uuid.NAMESPACE_DNS, str(n)).hex[: 5 + n % 10]
            lista[clave] = {"id": clave, "nombre": clave.title(), "rubro": "Almacén", "producto": f"779{uuid.uuid5(uuid.NAMESPACE_URL, str(n)).int % 10**10:010d}", "pedible": True}
        self.assertLess(len(gzip.compress(marcas.listado(lista), 6)), 60_000)

    def test_la_pagina_de_una_marca(self):
        r = self.cliente.get("/api/marcas/playadito").json()
        self.assertEqual((r["nombre"], r["total"], len(r["productos"])), ("Playadito", 80, 30))
        self.assertEqual(r["productos"][0]["precios"], [["Dia", 900], ["Coto", 1000], ["Carrefour", 1100]])

    def test_id_invalido_y_marca_que_no_existe(self):
        self.assertEqual(self.cliente.get("/api/marcas/Con%20Espacio").status_code, 422)
        self.assertEqual(self.cliente.get("/api/marcas/a").status_code, 422)
        self.assertEqual(self.cliente.get("/api/marcas/nada").status_code, 404)


class TestOfertas(Base):
    def pedir(self, **cuerpo):
        return self.cliente.post("/api/marcas/ofertas", json={**ZONA, **cuerpo})

    def test_el_mismo_resultado_que_el_detalle_del_producto(self):
        del_detalle = mapa_promos.promos_de_productos(self.mapa, ["levite"], *CENTRO, HOY)["levite"]
        r = self.pedir(marcas=["levite"]).json()
        oferta = r["marcas"]["levite"]["mejor"]
        self.assertIn(oferta, del_detalle)
        self.assertEqual(oferta["descuento_pct"], max(p["descuento_pct"] for p in del_detalle))
        self.assertEqual(r["marcas"]["levite"]["ofertas"], 1)
        self.assertEqual(r["lista"], [oferta])

    def test_la_promo_vencida_no_cuenta(self):
        cuantas = self.pedir().json()["cuantas"]
        self.assertEqual(cuantas, {"levite": 1, "oreo": 1})  # el cafe vencio el 17/11

    def test_sin_sucursales_cerca(self):
        r = self.cliente.post("/api/marcas/ofertas", json={"latitud": -31.4, "longitud": -64.2, "marcas": ["levite"]}).json()
        self.assertEqual((r["marcas"], r["lista"]), ({}, []))

    def test_llevar_mas_de_uno_va_despues(self):
        self.mapa = mapa_promos.armar_indice(SUCURSALES, [
            promo("grande00", 1900.0, ["15-1"], requiere_compra_multiple=True), promo("grande01", 3000.0, ["15-1"])])
        r = self.pedir(marcas=["playadito"]).json()
        self.assertEqual([o["id_producto"] for o in r["lista"]], ["grande01", "grande00"])
        self.assertEqual(r["marcas"]["playadito"]["ofertas"], 2)

    def test_mas_de_50_marcas(self):
        self.assertEqual(self.pedir(marcas=[f"m{n:03d}" for n in range(51)]).status_code, 422)

    def test_todas_las_marcas_en_menos_de_300_ms(self):
        codigos = [f"p{n:05d}" for n in range(6000)]
        indice = armar_indice([f for n, c in enumerate(codigos) for f in filas(c, f"MARCA{n // 4}")])
        sucursales = [{**SUCURSALES[0], "sucursal": f"s{n}", "cadena": f"c{n % 12}"} for n in range(400)]
        mapa = mapa_promos.armar_indice(sucursales, [promo(c, 2500.0, [f"s{(n + k) % 400}" for k in range(60)]) for n, c in enumerate(codigos)])
        lista = marcas.armar(indice)
        antes = time.perf_counter()
        r = marcas.ofertas(lista, mapa, *CENTRO, HOY)
        tardo = time.perf_counter() - antes
        self.assertEqual(len(r["cuantas"]), 1500)
        self.assertLess(tardo, 0.3)


class TestDeProductos(Base):
    def test_marca_de_cada_codigo(self):
        r = self.cliente.post("/api/marcas/de-productos", json={"codigos": ["levite", "cerveza", "noexiste", "sin", "sola"]})
        self.assertEqual(r.json(), {"marcas": {"levite": "levite", "cerveza": "quilmes"}})

    def test_tope_de_30(self):
        self.assertEqual(self.cliente.post("/api/marcas/de-productos", json={"codigos": ["1"] * 31}).status_code, 422)


class TestPedidos(Base):
    def setUp(self):
        super().setUp()
        self.almacen = almacenes.AlmacenMemoria()
        cuenta.usar_almacen(self.almacen)
        marcas.topes.reiniciar()
        self.entorno = mock.patch.dict(os.environ, {"PEDIDOS_ACTIVOS": "1"})
        self.entorno.start()

    def tearDown(self):
        self.entorno.stop()
        cuenta.usar_almacen(None)
        super().tearDown()

    def pedir(self, marca="playadito", numero=None, ip="1.1.1.1", **extra):
        return self.cliente.post("/api/marcas/pedido", json={"marca": marca, "numero": numero or str(uuid.uuid4()), **extra},
                                 headers={"x-forwarded-for": f"9.9.9.9, {ip}"})

    def guardados(self):
        return self.almacen.volcado().get(marcas.COLECCION_PEDIDOS, {})

    def test_repetido_cuenta_uno_y_solo_guarda_marca_y_fecha(self):
        numero = str(uuid.uuid4())
        for _ in range(2):
            self.assertEqual(self.pedir(numero=numero).json(), {"anotado": True})
        [(id_doc, doc)] = self.guardados().items()
        self.assertEqual(set(doc), {"marca", "fecha"})
        self.assertRegex(doc["fecha"], r"^\d{4}-\d{2}-\d{2}$")
        self.assertNotIn(numero, id_doc)

    def test_deshacer_pide_el_mismo_numero(self):
        numero = str(uuid.uuid4())
        self.pedir(numero=numero)
        self.pedir(sacar=True)  # numero ajeno
        self.assertEqual(len(self.guardados()), 1)
        self.assertEqual(self.pedir(numero=numero, sacar=True).json(), {"anotado": False})
        self.assertEqual(self.guardados(), {})

    def test_marca_inventada_sin_pedido_y_numero_malo(self):
        self.assertEqual(self.pedir("inventada").status_code, 404)
        self.assertEqual(self.pedir("quilmes").status_code, 422)
        self.assertEqual(self.pedir(numero="1234").status_code, 422)
        self.assertEqual(self.guardados(), {})

    def test_topes_por_conexion_y_por_dia(self):
        for _ in range(marcas.PEDIDOS_POR_IP_POR_HORA):
            self.assertEqual(self.pedir().status_code, 200)
        self.assertEqual(self.pedir().status_code, 429)
        self.assertEqual(self.pedir(ip="2.2.2.2").status_code, 200)
        with mock.patch.object(marcas, "PEDIDOS_POR_DIA", marcas.PEDIDOS_POR_IP_POR_HORA + 1):
            self.assertEqual(self.pedir(ip="3.3.3.3").status_code, 429)

    def test_apagado_y_sin_firestore(self):
        with mock.patch.dict(os.environ, {"PEDIDOS_ACTIVOS": ""}):
            self.assertEqual(self.pedir().status_code, 503)
        with mock.patch.object(cuenta, "obtener_almacen", side_effect=RuntimeError("sin credenciales")):
            self.assertEqual(self.pedir().status_code, 503)
        self.assertEqual(self.guardados(), {})


class TestSinRastro(TestPedidos):
    def test_ni_bigquery_ni_registros(self):
        salida = io.StringIO()
        registro = logging.StreamHandler(salida)
        logging.getLogger().addHandler(registro)
        try:
            with mock.patch.object(main.cliente_bq, "query", side_effect=AssertionError("BigQuery")), \
                    mock.patch.object(main.cliente_bq, "list_rows", side_effect=AssertionError("BigQuery")), \
                    redirect_stdout(salida), redirect_stderr(salida):
                self.assertEqual(self.cliente.get("/api/marcas").status_code, 200)
                self.assertEqual(self.cliente.get("/api/marcas/levite").status_code, 200)
                self.assertEqual(self.cliente.post("/api/marcas/ofertas", json={**ZONA, "marcas": ["levite"]}).status_code, 200)
                self.assertEqual(self.cliente.post("/api/marcas/de-productos", json={"codigos": ["cerveza"]}).status_code, 200)
                self.assertEqual(self.pedir("levite").status_code, 200)
        finally:
            logging.getLogger().removeHandler(registro)
        # La direccion si la anota quien sirve; la app no escribe nada de esto.
        texto = "\n".join(line for line in salida.getvalue().splitlines() if "HTTP Request:" not in line)
        for dato in ("levite", "cerveza", str(CENTRO[0]), str(CENTRO[1])):
            self.assertNotIn(dato, texto.lower())


if __name__ == "__main__":
    unittest.main()
