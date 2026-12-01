"""
Llevar la compra al super (openspec carrito-del-super), sin red: los catalogos
y el checkout de los super se simulan.

    cd api && SIN_BIGQUERY=1 python -m unittest test_carrito -v
"""

import json
import unittest
import urllib.error
from unittest import mock
from urllib.parse import parse_qsl, urlsplit

from fastapi.testclient import TestClient

import carrito
import main

SKUS = {"7790070433114": "171393", "7792710000175": "3381", "7790272001029": "9423"}


class Catalogo:
    """Responde como el catalogo VTEX y cuenta los pedidos."""

    def __init__(self, faltan=(), red=()):
        self.pedidos = []
        self.faltan = set(faltan)
        self.red = set(red)

    def __call__(self, url):
        self.pedidos.append(url)
        ean = url.rsplit(":", 1)[1]
        if ean in self.red:
            raise urllib.error.URLError("sin red")
        if ean in self.faltan or ean not in SKUS:
            return b"[]"
        return json.dumps([{"items": [{"ean": ean, "itemId": SKUS[ean], "sellers": [{"sellerId": "1"}], "images": []}]}]).encode()


class Checkout:
    """Responde como la API de checkout de VTEX y guarda lo que le cargaron."""

    def __init__(self, falla=False):
        self.falla = falla
        self.cargado = None

    def __call__(self, url, cuerpo):
        if self.falla:
            raise urllib.error.URLError("caido")
        if url.endswith("/orderForm"):
            return {"orderFormId": "abc123"}
        self.cargado = cuerpo["orderItems"]
        return {"items": self.cargado}


def pares(url):
    return parse_qsl(urlsplit(url).query)


ITEMS = [
    {"id_producto": "7790070433114", "cantidad": 3},  # arroz
    {"id_producto": "7792710000175", "cantidad": 1},  # yerba
    {"id_producto": "7790272001029", "cantidad": 2},  # aceite
]


class TestCarrito(unittest.TestCase):
    def setUp(self):
        carrito.vaciar_cache_para_tests()

    def test_dia_link_con_los_productos_y_sus_cantidades(self):
        r = carrito.llevar("Dia", ITEMS, leer=Catalogo())
        self.assertEqual(r["modo"], "link")
        self.assertTrue(r["url"].startswith("https://diaonline.supermercadosdia.com.ar/checkout/cart/add?"))
        p = pares(r["url"])
        self.assertEqual([v for k, v in p if k == "sku"], ["171393", "3381", "9423"])
        self.assertEqual([v for k, v in p if k == "qty"], ["3", "1", "2"])
        self.assertIn(("sc", "1"), p)

    def test_carrefour_arma_el_carrito_con_las_cantidades_exactas(self):
        checkout = Checkout()
        r = carrito.llevar("Market (Carrefour)", ITEMS, leer=Catalogo(), post=checkout)
        self.assertEqual(r["modo"], "carrito")
        self.assertEqual(r["url"], "https://www.carrefour.com.ar/checkout/?orderFormId=abc123#/cart")
        self.assertEqual([(i["id"], i["quantity"]) for i in checkout.cargado], [("171393", 3), ("3381", 1), ("9423", 2)])
        self.assertEqual(r["corregir"], [])

    def test_market_y_express_van_a_carrefour(self):
        for cadena in ("Carrefour", "Market (Carrefour)", "Express (Carrefour)"):
            self.assertEqual(carrito.llevar(cadena, ITEMS[:1], leer=Catalogo(), post=Checkout())["sitio"], "Carrefour")

    def test_si_el_checkout_de_carrefour_falla_cae_al_link_de_a_uno(self):
        r = carrito.llevar("Carrefour", ITEMS, leer=Catalogo(), post=Checkout(falla=True))
        self.assertEqual(r["modo"], "link")
        self.assertEqual({v for k, v in pares(r["url"]) if k == "qty"}, {"1"})
        self.assertEqual(r["corregir"], ["7790070433114", "7790272001029"])

    def test_lo_que_no_esta_va_aparte_y_el_link_lleva_el_resto(self):
        r = carrito.llevar("Dia", ITEMS, leer=Catalogo(faltan={"7792710000175"}))
        self.assertEqual(r["faltan"], ["7792710000175"])
        self.assertEqual([v for k, v in pares(r["url"]) if k == "sku"], ["171393", "9423"])

    def test_pesable_no_se_busca(self):
        catalogo = Catalogo()
        r = carrito.llevar("Dia", [{"id_producto": "2509275000008", "cantidad": 1}], leer=catalogo)
        self.assertEqual(r["faltan"], ["2509275000008"])
        self.assertIsNone(r["url"])
        self.assertEqual(catalogo.pedidos, [])

    def test_coto_y_jumbo_dan_un_link_de_busqueda_por_producto(self):
        catalogo = Catalogo()
        coto = carrito.llevar("Coto", ITEMS, leer=catalogo)
        self.assertEqual(coto["modo"], "lista")
        self.assertEqual(coto["items"][0], {"id_producto": "7790070433114", "cantidad": 3, "url": "https://www.coto.com.ar/productos/7790070433114"})
        jumbo = carrito.llevar("Jumbo", ITEMS[:1], leer=catalogo)
        self.assertEqual(jumbo["items"][0]["url"], "https://www.jumbo.com.ar/7790070433114?_q=7790070433114&map=ft")
        self.assertEqual(catalogo.pedidos, [])  # la lista no consulta a nadie

    def test_cadena_no_soportada(self):
        with self.assertRaises(carrito.CadenaNoSoportada):
            carrito.llevar("Maxi (Carrefour)", ITEMS)

    def test_el_catalogo_se_consulta_una_vez_por_producto(self):
        catalogo = Catalogo()
        carrito.llevar("Dia", ITEMS, leer=catalogo)
        carrito.llevar("Dia", ITEMS, leer=catalogo)
        self.assertEqual(len(catalogo.pedidos), 3)

    def test_una_falla_de_red_no_se_guarda(self):
        r = carrito.llevar("Dia", ITEMS[:1], leer=Catalogo(red={"7790070433114"}))
        self.assertEqual(r["sin_respuesta"], ["7790070433114"])
        self.assertIsNone(r["url"])
        r = carrito.llevar("Dia", ITEMS[:1], leer=Catalogo())
        self.assertIsNotNone(r["url"])


class TestEndpoint(unittest.TestCase):
    def setUp(self):
        carrito.vaciar_cache_para_tests()
        self.cliente = TestClient(main.app)

    def test_responde_sin_bigquery(self):
        with mock.patch.object(carrito.fotos, "_leer", Catalogo()), mock.patch.object(main, "cliente_bq") as bq:
            r = self.cliente.post("/api/carrito", json={"cadena": "Dia", "items": ITEMS})
            bq.query.assert_not_called()
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["modo"], "link")

    def test_validaciones(self):
        def post(**cuerpo):
            return self.cliente.post("/api/carrito", json={"cadena": "Coto", "items": ITEMS, **cuerpo}).status_code
        self.assertEqual(post(cadena="Maxi (Carrefour)"), 422)
        self.assertEqual(post(items=[]), 422)
        self.assertEqual(post(items=[{"id_producto": "abc", "cantidad": 1}]), 422)
        self.assertEqual(post(items=[{"id_producto": "7790070433114", "cantidad": 0}]), 422)
        self.assertEqual(post(items=[{"id_producto": "7790070433114", "cantidad": 100}]), 422)
        self.assertEqual(post(items=[{"id_producto": "7790070433114", "cantidad": 1}] * 101), 422)
        self.assertEqual(post(), 200)


if __name__ == "__main__":
    unittest.main()
