"""
Llevar la compra de Mi compra al sitio del super (openspec carrito-del-super).

Medido el 01-12-2026 con un navegador sin sesion:

- Dia: su link de carrito (/checkout/cart/add?sku=..&qty=..&seller=..&sc=1)
  carga todos los productos con sus cantidades.
- Carrefour (Hiper, Market y Express venden en carrefour.com.ar): su link
  mezcla las cantidades cuando son distintas (las ordena de menor a mayor).
  Por eso el carrito se arma aca, con la API publica de checkout de VTEX
  (orderForm), y se devuelve /checkout/?orderFormId=..: el navegador lo abre
  con las cantidades exactas. Es un carrito anonimo: no se usa ninguna cuenta.
- Jumbo, Disco y Vea ignoran el link y el orderFormId; Coto no tiene link de
  carrito. Para esos, un link de busqueda por codigo de barras por producto,
  que muestra el producto exacto para tocar "Agregar".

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

# modo: "carrito" (se arma en la API), "link" (link de carrito del super) o
# "lista" (un link de busqueda por producto).
CADENAS: dict[str, dict] = {
    "Carrefour": {"modo": "carrito", "sitio": "Carrefour", "base": CARREFOUR},
    "Market (Carrefour)": {"modo": "carrito", "sitio": "Carrefour", "base": CARREFOUR},
    "Express (Carrefour)": {"modo": "carrito", "sitio": "Carrefour", "base": CARREFOUR},
    "Dia": {"modo": "link", "sitio": "Día", "base": DIA},
    "Jumbo": {"modo": "lista", "sitio": "Jumbo", "busqueda": "https://www.jumbo.com.ar/{ean}?_q={ean}&map=ft"},
    "Disco": {"modo": "lista", "sitio": "Disco", "busqueda": "https://www.disco.com.ar/{ean}?_q={ean}&map=ft"},
    "Vea": {"modo": "lista", "sitio": "Vea", "busqueda": "https://www.vea.com.ar/{ean}?_q={ean}&map=ft"},
    "Coto": {"modo": "lista", "sitio": "Coto", "busqueda": "https://www.coto.com.ar/productos/{ean}"},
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


def _carrito_armado(base: str, encontrados, post=_post_json) -> str:
    """Arma un carrito anonimo con la API de checkout y devuelve el link que lo abre."""
    orden = post(f"{base}/api/checkout/pub/orderForm", {})
    oid = orden["orderFormId"]
    post(
        f"{base}/api/checkout/pub/orderForm/{oid}/items",
        {"orderItems": [{"id": sku, "quantity": item["cantidad"], "seller": seller} for item, sku, seller in encontrados]},
    )
    return f"{base}/checkout/?orderFormId={oid}#/cart"


def llevar(cadena: str, items: list[dict], leer=None, post=None) -> dict:
    """Lo que necesita el frontend para llevar la compra a `cadena`."""
    conf = CADENAS.get(cadena)
    if not conf:
        raise CadenaNoSoportada(cadena)
    base_respuesta = {"cadena": cadena, "sitio": conf["sitio"], "modo": conf["modo"]}
    if conf["modo"] == "lista":
        lista, faltan = [], []
        for item in items:
            if fotos.PESABLE.match(item["id_producto"]):
                faltan.append(item["id_producto"])
                continue
            lista.append({**item, "url": conf["busqueda"].format(ean=item["id_producto"])})
        return {**base_respuesta, "items": lista, "faltan": faltan, "sin_respuesta": []}

    encontrados, faltan, sin_respuesta = _resolver(conf["base"], items, leer)
    respuesta = {**base_respuesta, "faltan": faltan, "sin_respuesta": sin_respuesta, "corregir": [], "url": None}
    if not encontrados:
        return respuesta
    if conf["modo"] == "link":
        respuesta["url"] = _link_de_carrito(conf["base"], encontrados)
        return respuesta
    # Carrefour: el carrito armado aca. Si el checkout falla, el link de a 1 y
    # la lista de los que hay que corregir (el link mezcla cantidades distintas).
    try:
        respuesta["url"] = _carrito_armado(conf["base"], encontrados, post or _post_json)
    except (urllib.error.URLError, TimeoutError, OSError, ValueError, KeyError):
        respuesta["modo"] = "link"
        respuesta["url"] = _link_de_carrito(conf["base"], encontrados, cantidad=1)
        respuesta["corregir"] = [item["id_producto"] for item, _, _ in encontrados if item["cantidad"] > 1]
    return respuesta


def vaciar_cache_para_tests() -> None:
    with _candado:
        _cache.clear()
