"""
Fotos de producto por codigo de barras (openspec diseno-v2).

SEPA no trae fotos. Open Food Facts, una base abierta (licencia CC BY-SA),
tiene la foto chica de buena parte de los productos de supermercado: el
27-11-2026 tenia 22 de 30 basicos, de unos 7 KB cada una.

La API las pide y las guarda: el celular del usuario nunca habla con Open
Food Facts, asi ese sitio no se entera de que productos mira cada persona. Se
pide una sola vez por producto e instancia, se guarda tambien el "no tiene",
y un semaforo limita los pedidos simultaneos para respetar su limite.
"""

from __future__ import annotations

import json
import re
import threading
import urllib.error
import urllib.request
from collections import OrderedDict

CODIGO = re.compile(r"^\d{8,14}$")
TOPE_CACHE = 3000
TIMEOUT_SEGUNDOS = 5
USER_AGENT = "Changuito/1.0 (comparador de precios de supermercado)"
URL_PRODUCTO = "https://world.openfoodfacts.org/api/v2/product/{codigo}.json?fields=image_front_small_url"

SIN_FOTO = b""  # se guarda para no volver a preguntar por un producto sin foto

_cache: "OrderedDict[str, bytes]" = OrderedDict()
_candado = threading.Lock()
_semaforo = threading.BoundedSemaphore(4)


class SinRed(Exception):
    """Open Food Facts no respondio: no se guarda nada, se reintenta despues."""


def _leer(url: str) -> bytes:
    pedido = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(pedido, timeout=TIMEOUT_SEGUNDOS) as respuesta:
        return respuesta.read()


def _buscar_en_open_food_facts(codigo: str, leer=_leer) -> bytes:
    """Los bytes de la foto chica, o SIN_FOTO. SinRed si falla la red."""
    try:
        with _semaforo:
            datos = json.loads(leer(URL_PRODUCTO.format(codigo=codigo)))
            url = (datos.get("product") or {}).get("image_front_small_url")
            if not url or not url.startswith("https://"):
                return SIN_FOTO
            return leer(url)
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return SIN_FOTO
        raise SinRed() from error
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as error:
        raise SinRed() from error


def foto(codigo: str, leer=_leer) -> bytes:
    """Los bytes de la foto del producto, o SIN_FOTO. Pide una sola vez por codigo."""
    with _candado:
        if codigo in _cache:
            _cache.move_to_end(codigo)
            return _cache[codigo]
    contenido = _buscar_en_open_food_facts(codigo, leer)
    with _candado:
        _cache[codigo] = contenido
        _cache.move_to_end(codigo)
        while len(_cache) > TOPE_CACHE:
            _cache.popitem(last=False)
    return contenido


def tipo_de_imagen(contenido: bytes) -> str:
    if contenido.startswith(b"\x89PNG"):
        return "image/png"
    if contenido[:4] == b"RIFF" and contenido[8:12] == b"WEBP":
        return "image/webp"
    return "image/jpeg"


def vaciar_cache_para_tests() -> None:
    with _candado:
        _cache.clear()
