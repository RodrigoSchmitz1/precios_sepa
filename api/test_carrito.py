"""
Llevar la compra al super (openspec carrito-del-super, carrito-solo-carrefour-y-dia), sin red: los catalogos
y el checkout de los super se simulan.

    cd api && SIN_BIGQUERY=1 python -m unittest test_carrito -v
"""

import json
import time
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

    def test_un_alfajor_con_ceros_de_relleno(self):
        # openspec fotos-sin-fallas: el catalogo publica 77903792, SEPA 0000077903792.
        def leer(url):
            if url.rsplit(":", 1)[1] != "77903792":
                return b"[]"
            return json.dumps([{"items": [{"ean": "77903792", "itemId": "55", "sellers": [{"sellerId": "1"}]}]}]).encode()

        self.assertEqual(carrito.sku_de(carrito.DIA, "0000077903792", leer), ("55", "1"))

    def test_otro_codigo_no_se_agrega(self):
        leer = lambda url: json.dumps([{"items": [{"ean": "77903785", "itemId": "55", "sellers": [{"sellerId": "1"}]}]}]).encode()
        self.assertEqual(carrito.sku_de(carrito.DIA, "0000077903792", leer), carrito.NO_ESTA)

    def test_dia_arma_el_carrito_y_lo_abre_en_la_portada(self):
        # carrito-solo-carrefour-y-dia: la pagina de pago de Dia muestra "sesion expirada".
        checkout = Checkout()
        r = carrito.llevar("Dia", ITEMS, leer=Catalogo(), post=checkout)
        self.assertEqual(r["modo"], "carrito")
        self.assertEqual(r["url"], "https://diaonline.supermercadosdia.com.ar/?orderFormId=abc123")
        self.assertEqual([(i["id"], i["quantity"]) for i in checkout.cargado], [("171393", 3), ("3381", 1), ("9423", 2)])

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

    def test_lo_que_no_esta_va_aparte_y_el_carrito_lleva_el_resto(self):
        checkout = Checkout()
        r = carrito.llevar("Dia", ITEMS, leer=Catalogo(faltan={"7792710000175"}), post=checkout)
        self.assertEqual(r["faltan"], ["7792710000175"])
        self.assertEqual([i["id"] for i in checkout.cargado], ["171393", "9423"])

    def test_pesable_no_se_busca(self):
        catalogo = Catalogo()
        r = carrito.llevar("Dia", [{"id_producto": "2509275000008", "cantidad": 1}], leer=catalogo)
        self.assertEqual(r["faltan"], ["2509275000008"])
        self.assertIsNone(r["url"])
        self.assertEqual(catalogo.pedidos, [])

    def test_changomas_comodin_y_toledo_abren_el_checkout(self):
        # carrito-changomas-comodin-toledo: VTEX como Carrefour.
        casos = {
            "HiperChangomas": "https://www.masonline.com.ar/checkout/?orderFormId=abc123#/cart",
            "Maxi Comodin": "https://www.comodinencasa.com.ar/checkout/?orderFormId=abc123#/cart",
            "Toledo": "https://www.toledodigital.com.ar/checkout/?orderFormId=abc123#/cart",
        }
        for cadena, url in casos.items():
            carrito.vaciar_cache_para_tests()
            checkout = Checkout()
            r = carrito.llevar(cadena, ITEMS, leer=Catalogo(), post=checkout)
            self.assertEqual(r["url"], url)
            self.assertEqual([i["quantity"] for i in checkout.cargado], [3, 1, 2])
        self.assertEqual(carrito.llevar("Changomas", ITEMS[:1], leer=Catalogo(), post=Checkout())["sitio"], "ChangoMás")

    def test_solo_los_super_con_carrito(self):
        for cadena in ("Coto", "Jumbo", "Disco", "Vea", "Maxi (Carrefour)", "La Anonima", "Cooperativa Obrera"):
            with self.assertRaises(carrito.CadenaNoSoportada):
                carrito.llevar(cadena, ITEMS)

    def test_el_catalogo_se_consulta_una_vez_por_producto(self):
        catalogo = Catalogo()
        carrito.llevar("Dia", ITEMS, leer=catalogo, post=Checkout())
        carrito.llevar("Dia", ITEMS, leer=catalogo, post=Checkout())
        self.assertEqual(len(catalogo.pedidos), 3)

    def test_una_falla_de_red_no_se_guarda(self):
        r = carrito.llevar("Dia", ITEMS[:1], leer=Catalogo(red={"7790070433114"}))
        self.assertEqual(r["sin_respuesta"], ["7790070433114"])
        self.assertIsNone(r["url"])
        r = carrito.llevar("Dia", ITEMS[:1], leer=Catalogo(), post=Checkout())
        self.assertIsNotNone(r["url"])


class TestEndpoint(unittest.TestCase):
    def setUp(self):
        carrito.vaciar_cache_para_tests()
        self.cliente = TestClient(main.app)

    def test_responde_sin_bigquery(self):
        with mock.patch.object(carrito.fotos, "_leer", Catalogo()), mock.patch.object(carrito, "_post_json", Checkout()), mock.patch.object(main, "cliente_bq") as bq:
            r = self.cliente.post("/api/carrito", json={"cadena": "Dia", "items": ITEMS})
            bq.query.assert_not_called()
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["modo"], "carrito")

    def test_validaciones(self):
        def post(**cuerpo):
            with mock.patch.object(carrito.fotos, "_leer", Catalogo()), mock.patch.object(carrito, "_post_json", Checkout()):
                return self.cliente.post("/api/carrito", json={"cadena": "Dia", "items": ITEMS, **cuerpo}).status_code
        self.assertEqual(post(cadena="Maxi (Carrefour)"), 422)
        self.assertEqual(post(cadena="Coto"), 422)
        self.assertEqual(post(items=[]), 422)
        self.assertEqual(post(items=[{"id_producto": "abc", "cantidad": 1}]), 422)
        self.assertEqual(post(items=[{"id_producto": "7790070433114", "cantidad": 0}]), 422)
        self.assertEqual(post(items=[{"id_producto": "7790070433114", "cantidad": 100}]), 422)
        self.assertEqual(post(items=[{"id_producto": "7790070433114", "cantidad": 1}] * 101), 422)
        self.assertEqual(post(), 200)


PUNTO = (-34.6098, -58.4211)  # Almagro
PRECIOS_DIA = {"171393": 15337, "3381": 15337, "9423": 15337}


def sla(canal, ident, precio=0, franjas=(), local=None, geo=None):
    s = {"deliveryChannel": canal, "id": ident, "price": precio,
         "availableDeliveryWindows": [{"price": p} for p in franjas]}
    if local:
        s["pickupStoreInfo"] = {"friendlyName": local, "address": {"geoCoordinates": geo}}
    return s


class Entregas:
    """Simulacion y puntos de retiro de VTEX. `retiro(sku)` arma el sla de retiro
    de ese producto (o None) y `envio(sku)` el de envio."""

    def __init__(self, envio=None, retiro=None, puntos=1, falla=False, demora=0, km=0.2):
        self.envio, self.retiro, self.puntos = envio, retiro, puntos
        self.falla, self.demora, self.km = falla, demora, km
        self.geos = []
        self.checkout = Checkout()

    def get(self, url):
        if self.falla:
            raise urllib.error.URLError("sin red")
        return {"items": [
            {"distance": self.km + i / 10,
             "pickupPoint": {"address": {"geoCoordinates": [-58.42, -34.61 - i / 1000], "postalCode": str(1000 + i)}}}
            for i in range(self.puntos)
        ]}

    def __call__(self, url, cuerpo):
        if not url.endswith("/simulation"):
            return self.checkout(url, cuerpo)
        if self.falla:
            raise urllib.error.URLError("sin red")
        time.sleep(self.demora)
        self.geos.append(cuerpo["geoCoordinates"])
        en_punto = "postalCode" in cuerpo
        renglones = []
        for item in cuerpo["items"]:
            forma = self.retiro if en_punto else self.envio
            una = forma(item["id"], cuerpo) if forma else None
            renglones.append({"slas": [una] if una else []})
        return {"logisticsInfo": renglones}


def por_producto(precio, local="Tienda Almagro", geo=(-58.42, -34.61)):
    return lambda sku, cuerpo: sla("pickup-in-point", "retiro", precio, local=local, geo=list(geo))


class TestRetiroYEnvio(unittest.TestCase):
    def setUp(self):
        carrito.vaciar_cache_para_tests()

    def pedir(self, cadena, entregas, items=ITEMS, punto=PUNTO):
        return carrito.llevar(cadena, items, leer=Catalogo(), post=entregas, punto=punto, obtener=entregas.get)

    def test_dia_cobra_por_producto(self):
        envio = lambda sku, c: sla("delivery", "envio", 100000 if sku == "171393" else 199950)
        r = self.pedir("Dia", Entregas(envio=envio, retiro=por_producto(15337)))
        self.assertEqual(r["envio"], {"precio": 4999.0})
        self.assertEqual(r["retiro"], {"lugar": "Tienda Almagro", "km": 0.0, "precio": 460.11})

    def test_changomas_cobra_por_franja(self):
        envio = lambda sku, c: sla("delivery", "envio", franjas=(499900, 399900))
        retiro = lambda sku, c: sla("pickup-in-point", "r", franjas=(150000, 100000), local="Hiper", geo=[-58.45, -34.61])
        r = self.pedir("HiperChangomas", Entregas(envio=envio, retiro=retiro))
        self.assertEqual(r["envio"]["precio"], 3999.0)
        self.assertEqual(r["retiro"]["precio"], 1000.0)

    def test_se_manda_el_punto_redondeado(self):
        entregas = Entregas(envio=lambda s, c: sla("delivery", "e"), puntos=0)
        self.pedir("Dia", entregas)
        self.assertEqual(entregas.geos, [[-58.42, -34.61]])

    def test_punto_publicado_sin_retiro(self):
        r = self.pedir("Carrefour", Entregas(envio=lambda s, c: sla("delivery", "e", franjas=(399000,)), puntos=3))
        self.assertIsNone(r["retiro"])
        self.assertEqual(r["envio"]["precio"], 3990.0)

    def test_un_producto_sin_retiro(self):
        retiro = lambda sku, c: None if sku == "3381" else por_producto(100)(sku, c)
        self.assertIsNone(self.pedir("Dia", Entregas(retiro=retiro))["retiro"])

    def test_se_prueban_varios_puntos(self):
        def retiro(sku, cuerpo):
            return por_producto(100)(sku, cuerpo) if cuerpo["postalCode"] == "1004" else None

        self.assertIsNotNone(self.pedir("Dia", Entregas(retiro=retiro, puntos=8))["retiro"])

    def test_los_express_y_los_repetidos_no_tapan_al_que_da_retiro(self):
        """Almagro, 29-12-2026: 20 Express cerca, cada local publicado dos veces, y
        el retiro recien en Market Soler."""
        def punto(nombre, i, km):
            return {"distance": km, "pickupPoint": {"friendlyName": nombre, "address": {
                "geoCoordinates": [-58.42, -34.61 - i / 1000], "postalCode": str(1000 + i)}}}

        puntos = [punto(f"Rivadavia {i} Express", i, 0.1 + i / 100) for i in range(20) for _ in range(2)]
        puntos += [punto(n, i, 1 + i / 100) for i in range(20, 24) for n in ("Market", "Market ")]
        puntos += [punto("Market Soler", 24, 2.3), punto("Soler Market ", 24, 2.3)]
        entregas = Entregas(retiro=lambda sku, c: por_producto(0, local="Market Soler")(sku, c) if c["postalCode"] == "1024" else None)
        entregas.get = lambda url: {"items": puntos}
        self.assertEqual(self.pedir("Carrefour", entregas)["retiro"]["lugar"], "Market Soler")

    def test_si_solo_hay_express_se_prueban(self):
        self.assertEqual(len(carrito._puntos_a_probar([
            {"distance": i, "pickupPoint": {"friendlyName": "Express", "address": {"geoCoordinates": [i, 0]}}} for i in range(10)])), 8)

    def test_a_mas_de_10_km_no_se_ofrece(self):
        self.assertIsNone(self.pedir("Dia", Entregas(retiro=por_producto(100), km=11))["retiro"])
        carrito.vaciar_cache_para_tests()
        lejos = por_producto(100, geo=(-58.60, -34.61))
        self.assertIsNone(self.pedir("Dia", Entregas(retiro=lejos))["retiro"])

    def test_con_falla_de_red_el_link_sale_igual(self):
        r = self.pedir("Dia", Entregas(falla=True))
        self.assertTrue(r["url"])
        self.assertIsNone(r["envio"])
        self.assertIsNone(r["retiro"])

    def test_pasado_el_tope_el_link_sale_igual(self):
        lento = Entregas(envio=lambda s, c: sla("delivery", "e"), retiro=por_producto(100), demora=0.5)
        with mock.patch.object(carrito, "TOPE_ENTREGA_SEGUNDOS", 0.1):
            r = self.pedir("Dia", lento)
        self.assertTrue(r["url"])
        self.assertIsNone(r["envio"])
        self.assertIsNone(r["retiro"])

    def test_sin_punto_no_se_pregunta(self):
        entregas = Entregas(envio=lambda s, c: sla("delivery", "e"))
        r = self.pedir("Dia", entregas, punto=None)
        self.assertEqual(entregas.geos, [])
        self.assertIsNone(r["envio"])

    def test_el_resultado_se_recuerda(self):
        entregas = Entregas(envio=lambda s, c: sla("delivery", "e"), puntos=0)
        self.pedir("Dia", entregas)
        self.pedir("Dia", entregas)
        self.assertEqual(len(entregas.geos), 1)


if __name__ == "__main__":
    unittest.main()
