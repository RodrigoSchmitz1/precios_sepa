"""
Llevar la compra de Mi compra al sitio del super (openspec carrito-del-super,
carrito-solo-carrefour-y-dia).

Carrefour (Hiper, Market y Express venden en carrefour.com.ar), Dia, ChangoMas,
Comodin y Toledo: los super de la app donde el carrito armado desde afuera se
abre; alguno esta en el 78 % de las zonas. En las dos el carrito se arma aca, con la API publica de checkout de VTEX
(orderForm, un carrito anonimo: no se usa ninguna cuenta), y la persona lo abre
con un link:

- Carrefour: /checkout/?orderFormId=.. (su link de carrito mezclaba cantidades
  distintas; asi quedan exactas).
- Dia: la portada, /?orderFormId=.. Su pagina de pago muestra "sesion expirada"
  y pide iniciar sesion (03-12); la portada abre el mismo carrito sin cartel.

Jumbo, Disco, Vea y Coto no abren un carrito armado desde afuera y se sacaron:
producto por producto era mas trabajo que armar el carrito uno mismo.

No se guarda la lista ni se consulta BigQuery. El codigo interno (SKU) de cada
producto se busca en el catalogo del super con la misma consulta que las fotos,
con cache por producto; una falla de red no se guarda.
"""

from __future__ import annotations

import json
import threading
import urllib.error
import urllib.request
from collections import OrderedDict
from concurrent.futures import ThreadPoolExecutor

import fotos

CARREFOUR = "https://www.carrefour.com.ar"
DIA = "https://diaonline.supermercadosdia.com.ar"
CHANGOMAS = "https://www.masonline.com.ar"
COMODIN = "https://www.comodinencasa.com.ar"
TOLEDO = "https://www.toledodigital.com.ar"
CHECKOUT = "{base}/checkout/?orderFormId={oid}#/cart"

# abrir: como se abre el carrito armado ({base} y {oid}).
CADENAS: dict[str, dict] = {
    "Carrefour": {"sitio": "Carrefour", "base": CARREFOUR, "abrir": "{base}/checkout/?orderFormId={oid}#/cart"},
    "Market (Carrefour)": {"sitio": "Carrefour", "base": CARREFOUR, "abrir": "{base}/checkout/?orderFormId={oid}#/cart"},
    "Express (Carrefour)": {"sitio": "Carrefour", "base": CARREFOUR, "abrir": "{base}/checkout/?orderFormId={oid}#/cart"},
    "Dia": {"sitio": "Día", "base": DIA, "abrir": "{base}/?orderFormId={oid}"},
    # carrito-changomas-comodin-toledo (03-12): VTEX como Carrefour; abren el carrito
    # armado en el checkout, no en la portada.
    "Changomas": {"sitio": "ChangoMás", "base": CHANGOMAS, "abrir": CHECKOUT},
    "SuperChangomas": {"sitio": "ChangoMás", "base": CHANGOMAS, "abrir": CHECKOUT},
    "HiperChangomas": {"sitio": "ChangoMás", "base": CHANGOMAS, "abrir": CHECKOUT},
    "Comodin": {"sitio": "Comodín", "base": COMODIN, "abrir": CHECKOUT},
    "Maxi Comodin": {"sitio": "Comodín", "base": COMODIN, "abrir": CHECKOUT},
    "Toledo": {"sitio": "Toledo", "base": TOLEDO, "abrir": CHECKOUT},
}

MAXIMO_PRODUCTOS = 100
MAXIMO_CANTIDAD = 99
TOPE_CACHE = 5000
NO_ESTA = ("", "")  # se guarda: el super no tiene ese producto online

_cache: "OrderedDict[tuple[str, str], tuple[str, str]]" = OrderedDict()
_candado = threading.Lock()


class CadenaNoSoportada(ValueError):
    pass


def _post_json(url: str, cuerpo: dict) -> dict:
    pedido = urllib.request.Request(
        url,
        data=json.dumps(cuerpo).encode(),
        headers={"User-Agent": fotos.USER_AGENT, "Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(pedido, timeout=10) as r:
        return json.loads(r.read())


def sku_de(base: str, ean: str, leer=None) -> tuple[str, str]:
    """(sku, seller) del producto en el catalogo del super, o NO_ESTA. SinRed si falla la red."""
    clave = (base, ean)
    with _candado:
        if clave in _cache:
            _cache.move_to_end(clave)
            return _cache[clave]
    if fotos.PESABLE.match(ean):
        resultado = NO_ESTA  # codigo interno de cada cadena: no se busca
    else:
        item = fotos.item_en_catalogo(base, ean, leer or fotos._leer)
        vendedores = (item or {}).get("sellers") or []
        sku = str((item or {}).get("itemId") or "")
        resultado = (sku, str(vendedores[0].get("sellerId") or "1")) if sku and vendedores else NO_ESTA
    with _candado:
        _cache[clave] = resultado
        _cache.move_to_end(clave)
        while len(_cache) > TOPE_CACHE:
            _cache.popitem(last=False)
    return resultado


def _resolver(base: str, items: list[dict], leer) -> tuple[list[tuple[dict, str, str]], list[str], list[str]]:
    """Los items con su SKU, los que no estan y los que no se pudieron consultar."""
    def uno(item):
        try:
            return item, sku_de(base, item["id_producto"], leer)
        except fotos.SinRed:
            return item, None

    with ThreadPoolExecutor(max_workers=4) as ejecutor:
        resultados = list(ejecutor.map(uno, items))
    encontrados, faltan, sin_respuesta = [], [], []
    for item, r in resultados:
        if r is None:
            sin_respuesta.append(item["id_producto"])
        elif r == NO_ESTA:
            faltan.append(item["id_producto"])
        else:
            encontrados.append((item, r[0], r[1]))
    return encontrados, faltan, sin_respuesta


def _link_de_carrito(base: str, encontrados, cantidad=None) -> str:
    partes = [f"sku={sku}&qty={cantidad or item['cantidad']}&seller={seller}" for item, sku, seller in encontrados]
    return f"{base}/checkout/cart/add?{'&'.join(partes)}&sc=1"


def _carrito_armado(base: str, encontrados, abrir: str, post=_post_json) -> str:
    """Arma un carrito anonimo con la API de checkout y devuelve el link que lo abre."""
    orden = post(f"{base}/api/checkout/pub/orderForm", {})
    oid = orden["orderFormId"]
    post(
        f"{base}/api/checkout/pub/orderForm/{oid}/items",
        {"orderItems": [{"id": sku, "quantity": item["cantidad"], "seller": seller} for item, sku, seller in encontrados]},
    )
    return abrir.format(base=base, oid=oid)


def llevar(cadena: str, items: list[dict], leer=None, post=None) -> dict:
    """Lo que necesita el frontend para llevar la compra a `cadena`."""
    conf = CADENAS.get(cadena)
    if not conf:
        raise CadenaNoSoportada(cadena)
    encontrados, faltan, sin_respuesta = _resolver(conf["base"], items, leer)
    respuesta = {"cadena": cadena, "sitio": conf["sitio"], "modo": "carrito", "faltan": faltan,
                 "sin_respuesta": sin_respuesta, "corregir": [], "url": None}
    if not encontrados:
        return respuesta
    # Si el checkout falla, el link de carrito de a 1 y la lista de los que hay
    # que corregir (ese link mezcla cantidades distintas).
    try:
        respuesta["url"] = _carrito_armado(conf["base"], encontrados, conf["abrir"], post or _post_json)
    except (urllib.error.URLError, TimeoutError, OSError, ValueError, KeyError):
        respuesta["modo"] = "link"
        respuesta["url"] = _link_de_carrito(conf["base"], encontrados, cantidad=1)
        respuesta["corregir"] = [item["id_producto"] for item, _, _ in encontrados if item["cantidad"] > 1]
    return respuesta


def vaciar_cache_para_tests() -> None:
    with _candado:
        _cache.clear()
