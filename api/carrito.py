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

Retiro y envio (openspec terminar-la-compra): se simula la compra con la API
publica de checkout, con la zona de la persona redondeada a ~1 km. El retiro
aparece solo al preguntar con la direccion del punto, y un super lo ofrece solo
si lo confirma para todos los productos. El precio es la suma por producto (Dia)
mas la franja horaria mas barata (Carrefour y ChangoMas).

No se guarda la lista ni se consulta BigQuery. El codigo interno (SKU) de cada
producto se busca en el catalogo del super con la misma consulta que las fotos,
con cache por producto; una falla de red no se guarda.
"""

from __future__ import annotations

import json
import math
import re
import threading
import time
import urllib.error
import urllib.request
from collections import OrderedDict
from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as TardaDemasiado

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

# Retiro y envio. Medido el 25-12-2026: en Almagro, Dia recien confirma el retiro
# en el quinto punto mas cercano, por eso se prueban hasta 8 (en paralelo).
RADIO_RETIRO_KM = 10
PUNTOS_A_PROBAR = 8
# Los que devuelve VTEX en un pedido (de a 30 si no se dice): en Almagro el Carrefour
# mas cercano que da retiro era el 74 de la lista (29-12-2026).
PUNTOS_A_PEDIR = 100
TOPE_ENTREGA_SEGUNDOS = 6
SEGUNDOS_EN_MEMORIA = 600
TOPE_ENTREGAS = 2000
# "Retirá en HIPERChangoMâs": el nombre del local, sin el verbo que le pone el sitio.
VERBO_DEL_LOCAL = re.compile(r"^(retir[aáo]r?|pickup)\s+(en\s+)?", re.IGNORECASE)
FALLAS_DE_RED = (urllib.error.URLError, TimeoutError, OSError, ValueError, KeyError, TypeError, IndexError, AttributeError)

_cache: "OrderedDict[tuple[str, str], tuple[str, str]]" = OrderedDict()
_candado = threading.Lock()
_entregas: "OrderedDict[tuple, tuple[float, dict]]" = OrderedDict()
# Aparte: un pedido que se pasa del tope sigue solo, sin frenar la respuesta.
_hilos_de_entrega = ThreadPoolExecutor(max_workers=8)
_hilos_de_puntos = ThreadPoolExecutor(max_workers=16)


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


def _get_json(url: str) -> dict:
    pedido = urllib.request.Request(url, headers={"User-Agent": fotos.USER_AGENT, "Accept": "application/json"})
    with urllib.request.urlopen(pedido, timeout=TOPE_ENTREGA_SEGUNDOS) as r:
        return json.loads(r.read())


def _km(a: tuple[float, float], b: tuple[float, float]) -> float:
    """Distancia entre dos (latitud, longitud)."""
    lat1, lon1, lat2, lon2 = map(math.radians, (*a, *b))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))


def _opciones(simulacion: dict, canal: str, cuantos: int) -> list[tuple[float, dict]]:
    """(precio en pesos, sla) de cada forma de entrega que sirve para TODOS los
    productos. El precio es la suma por producto mas la franja mas barata."""
    renglones = simulacion.get("logisticsInfo") or []
    if len(renglones) < cuantos:
        return []
    por_id: dict[str, list[dict]] = {}
    for renglon in renglones:
        del_renglon = {s["id"]: s for s in renglon.get("slas") or [] if s.get("deliveryChannel") == canal}
        for ident, sla in del_renglon.items():
            por_id.setdefault(ident, []).append(sla)
    salida = []
    for slas in por_id.values():
        if len(slas) != len(renglones):
            continue
        franja = max(
            min((v.get("price", 0) for v in s.get("availableDeliveryWindows") or []), default=0) for s in slas
        )
        salida.append(((sum(s.get("price", 0) for s in slas) + franja) / 100, slas[0]))
    return sorted(salida, key=lambda x: x[0])


def _envio(base: str, productos: list[dict], punto, post) -> dict | None:
    latitud, longitud = punto
    cuerpo = {"items": productos, "country": "ARG", "geoCoordinates": [longitud, latitud]}
    opciones = _opciones(post(f"{base}/api/checkout/pub/orderForms/simulation", cuerpo), "delivery", len(productos))
    return {"precio": opciones[0][0]} if opciones else None


def _puntos_a_probar(puntos: list[dict]) -> list[dict]:
    """Los mas cercanos, un lugar una sola vez (Carrefour publica cada local dos
    veces) y los Express al final: de los de Carrefour, ninguno dio retiro."""
    cercanos = sorted((p for p in puntos if (p.get("distance") or 0) <= RADIO_RETIRO_KM), key=lambda p: p.get("distance") or 0)
    por_lugar: dict[tuple, dict] = {}
    for p in cercanos:
        geo = p["pickupPoint"]["address"]["geoCoordinates"]
        por_lugar.setdefault((round(geo[0], 3), round(geo[1], 3)), p)
    es_express = lambda p: "express" in (p["pickupPoint"].get("friendlyName") or "").lower()
    return sorted(por_lugar.values(), key=es_express)[:PUNTOS_A_PROBAR]


def _retiro(base: str, productos: list[dict], punto, post, obtener) -> dict | None:
    latitud, longitud = punto
    puntos = obtener(f"{base}/api/checkout/pub/pickup-points?geoCoordinates={longitud};{latitud}&pageSize={PUNTOS_A_PEDIR}").get("items") or []

    def en_el_punto(p):
        direccion = p["pickupPoint"]["address"]
        cuerpo = {"items": productos, "country": "ARG",
                  "geoCoordinates": direccion["geoCoordinates"], "postalCode": direccion.get("postalCode")}
        try:
            simulacion = post(f"{base}/api/checkout/pub/orderForms/simulation", cuerpo)
            candidatos = []
            for precio, sla in _opciones(simulacion, "pickup-in-point", len(productos)):
                local = sla.get("pickupStoreInfo") or {}
                geo = (local.get("address") or {}).get("geoCoordinates") or direccion["geoCoordinates"]
                km = _km(punto, (geo[1], geo[0]))
                if km <= RADIO_RETIRO_KM and local.get("friendlyName"):
                    candidatos.append({"lugar": VERBO_DEL_LOCAL.sub("", local["friendlyName"].strip()), "km": round(km, 1), "precio": precio})
            return candidatos[0] if candidatos else None
        except FALLAS_DE_RED:
            return None

    confirmados = [r for r in _hilos_de_puntos.map(en_el_punto, _puntos_a_probar(puntos)) if r]
    return min(confirmados, key=lambda r: r["km"]) if confirmados else None


def _pedir_entregas(base: str, encontrados, punto, post, obtener):
    """Lanza envio y retiro en paralelo y devuelve una funcion que los espera,
    con un tope comun. Lo que falla o tarda queda en None."""
    clave = (base, punto, tuple(sorted((sku, item["cantidad"]) for item, sku, _ in encontrados)))
    with _candado:
        guardado = _entregas.get(clave)
    if guardado and time.monotonic() - guardado[0] < SEGUNDOS_EN_MEMORIA:
        return lambda: guardado[1]
    productos = [{"id": sku, "quantity": item["cantidad"], "seller": seller} for item, sku, seller in encontrados]
    hasta = time.monotonic() + TOPE_ENTREGA_SEGUNDOS
    pedidos = {
        "envio": _hilos_de_entrega.submit(_envio, base, productos, punto, post),
        "retiro": _hilos_de_entrega.submit(_retiro, base, productos, punto, post, obtener),
    }

    def esperar() -> dict:
        resultado, completo = {}, True
        for nombre, futuro in pedidos.items():
            try:
                resultado[nombre] = futuro.result(timeout=max(0, hasta - time.monotonic()))
            except (TardaDemasiado, *FALLAS_DE_RED):
                resultado[nombre], completo = None, False
        if completo:  # una falla de red no se guarda
            with _candado:
                _entregas[clave] = (time.monotonic(), resultado)
                _entregas.move_to_end(clave)
                while len(_entregas) > TOPE_ENTREGAS:
                    _entregas.popitem(last=False)
        return resultado

    return esperar


def llevar(cadena: str, items: list[dict], leer=None, post=None, punto=None, obtener=None) -> dict:
    """Lo que necesita el frontend para llevar la compra a `cadena`."""
    conf = CADENAS.get(cadena)
    if not conf:
        raise CadenaNoSoportada(cadena)
    encontrados, faltan, sin_respuesta = _resolver(conf["base"], items, leer)
    respuesta = {"cadena": cadena, "sitio": conf["sitio"], "modo": "carrito", "faltan": faltan,
                 "sin_respuesta": sin_respuesta, "corregir": [], "url": None, "envio": None, "retiro": None}
    if not encontrados:
        return respuesta
    entregas = None
    if punto:
        # Cerca de 1 km: alcanza para saber que hay cerca sin mandar donde esta la persona.
        cerca = (round(punto[0], 2), round(punto[1], 2))
        entregas = _pedir_entregas(conf["base"], encontrados, cerca, post or _post_json, obtener or _get_json)
    # Si el checkout falla, el link de carrito de a 1 y la lista de los que hay
    # que corregir (ese link mezcla cantidades distintas).
    try:
        respuesta["url"] = _carrito_armado(conf["base"], encontrados, conf["abrir"], post or _post_json)
    except (urllib.error.URLError, TimeoutError, OSError, ValueError, KeyError):
        respuesta["modo"] = "link"
        respuesta["url"] = _link_de_carrito(conf["base"], encontrados, cantidad=1)
        respuesta["corregir"] = [item["id_producto"] for item, _, _ in encontrados if item["cantidad"] > 1]
    if entregas:
        respuesta.update(entregas())
    return respuesta


def vaciar_cache_para_tests() -> None:
    with _candado:
        _cache.clear()
        _entregas.clear()
