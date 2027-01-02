"""
Fotos de producto por codigo de barras (openspec diseno-v2, fotos-de-los-supers).

SEPA no trae fotos. Se buscan en los catalogos publicos de Carrefour, Jumbo y
Dia, que corren sobre VTEX y se consultan por EAN sin clave (openspec
fotos-sin-fallas). Se baja la miniatura de 160 px (unos 7 KB, contra cientos de
KB del original) y solo si el EAN del catalogo es el pedido, sin contar los
ceros de adelante: SEPA rellena con ceros los codigos de 8 digitos y los
catalogos los publican sin ellos.

Vea no se consulta: tenia la misma foto que Jumbo en 212 de 212 productos.
Open Food Facts tampoco: sus fotos son caseras (manos, mesas). La variable
FOTOS_APAGADAS apaga las fotos de una cadena sin tocar el codigo.

La API las pide y las guarda: el celular del usuario nunca habla con
terceros, asi nadie se entera de que productos mira cada persona. Se busca
una sola vez por producto e instancia, se guarda tambien el "no tiene", y un
semaforo limita los pedidos simultaneos. Si alguna fuente no respondio y
ninguna dio foto, no se guarda nada (SinRed) y se reintenta despues.

Hay dos tamaños (openspec inicio-con-promos-destacadas): la miniatura de 160 px
de las listas y una mediana de 480 px para las promos destacadas de Inicio, con
su memoria y su tope. El "no tiene foto" vale para las dos.

Los codigos de 13 digitos que empiezan con 2 son internos de cada cadena
(lo que se pesa): no se buscan, porque el mismo numero puede ser otro
producto en otra cadena. Para eso estan las genericas (genericas.py).
"""

from __future__ import annotations

import hashlib
import json
import logging
import os
import re
import threading
import urllib.error
import urllib.parse
import urllib.request
from collections import OrderedDict
from typing import Callable

CODIGO = re.compile(r"^\d{8,14}$")
PESABLE = re.compile(r"^2\d{12}$")
TOPE_CACHE = 3000
# Cada mediana pesa 14-46 KB: con este tope son unos 10 MB.
TOPE_MEDIANAS = 300
TIMEOUT_SEGUNDOS = 4
LADO_MINIATURA = 160
LADO_MEDIANA = 480
USER_AGENT = "Changuito/1.0 (comparador de precios de supermercado)"
URL_CATALOGO = "{base}/api/catalog_system/pub/products/search?fq=alternateIds_Ean:{codigo}"
# Por cadena, en orden de cobertura medida el 29-11-2026. Jumbo es Cencosud.
CATALOGOS = {
    "carrefour": "https://www.carrefour.com.ar",
    "cencosud": "https://www.jumbo.com.ar",
    "dia": "https://diaonline.supermercadosdia.com.ar",
}
HOSTS_DE_IMAGENES = (".vteximg.com.br", ".vtexassets.com")
SEGMENTO_ID = re.compile(r"^(/arquivos/ids/)(\d+)(/[^/]+)$")

# Jumbo y Vea cargan un dibujo de una camara como foto de lo que no tiene foto
# (visto el 29-12-2026 en un bizcochuelo). Se reconoce por su contenido, en los
# dos tamaños: el nombre del archivo es el del producto.
FOTOS_DE_RELLENO = frozenset(
    {
        "e6419abdec8a998a20df0c066207cd3259329f3e943d068a538b7872a40cffa9",  # 160
        "0a258578f13fe09f3a6a8a26cac43439c3108f6f1670aedf02b264d0c1b60a2d",  # 480
    }
)

SIN_FOTO = b""  # se guarda para no volver a preguntar por un producto sin foto

_cache: "OrderedDict[str, bytes]" = OrderedDict()
_medianas: "OrderedDict[str, bytes]" = OrderedDict()
_candado = threading.Lock()
_semaforo = threading.BoundedSemaphore(4)


class SinRed(Exception):
    """Una fuente no respondio: no se guarda nada, se reintenta despues."""


def _leer(url: str) -> bytes:
    pedido = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(pedido, timeout=TIMEOUT_SEGUNDOS) as respuesta:
        return respuesta.read()


def _pedir(url: str, leer) -> bytes | None:
    """Los bytes, None si la fuente dice 404, SinRed si falla la red."""
    try:
        with _semaforo:
            return leer(url)
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return None
        raise SinRed() from error
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        raise SinRed() from error


def miniatura_vtex(url: str, lado: int = LADO_MINIATURA) -> str | None:
    """La URL de una imagen de VTEX achicada a lado x lado, o None si no es una."""
    partes = urllib.parse.urlsplit(url)
    if partes.scheme != "https" or not partes.hostname or not partes.hostname.endswith(HOSTS_DE_IMAGENES):
        return None
    m = SEGMENTO_ID.match(partes.path)
    if not m:
        return None
    ruta = f"{m.group(1)}{m.group(2)}-{lado}-{lado}{m.group(3)}"
    # El nombre del archivo puede traer una ñ: sin codificar, el pedido revienta.
    ruta = urllib.parse.quote(ruta, safe="/%-._~")
    return urllib.parse.urlunsplit(("https", partes.hostname, ruta, "", ""))


def _sin_ceros(codigo: str) -> str:
    return codigo.lstrip("0")


def formas_de(codigo: str) -> list[str]:
    """Como puede tener el catalogo un codigo de SEPA, en el orden a probar y sin
    repetir: sin los ceros de relleno (completado a 8) y tal como vino."""
    return list(dict.fromkeys([_sin_ceros(codigo).zfill(8), codigo]))


def _item_de(datos, codigo: str) -> dict | None:
    """El item del catalogo cuyo EAN es el pedido, sin contar los ceros de adelante."""
    if not isinstance(datos, list):
        return None
    for producto in datos:
        for item in (producto or {}).get("items") or []:
            if _sin_ceros(str(item.get("ean") or "")) == _sin_ceros(codigo):
                return item
    return None


def _url_en_catalogo(datos, codigo: str) -> str | None:
    """La URL de la primera imagen del item cuyo EAN es el pedido."""
    item = _item_de(datos, codigo)
    for imagen in (item or {}).get("images") or []:
        url = imagen.get("imageUrl")
        if isinstance(url, str):
            return url
    return None


def item_en_catalogo(base: str, codigo: str, leer=_leer) -> dict | None:
    """El item de un catalogo VTEX por codigo de barras (lo usan las fotos y el
    carrito, openspec carrito-del-super). Prueba las formas del codigo hasta que
    una esta. None si no esta; SinRed si falla la red o la respuesta no es JSON."""
    if not _sin_ceros(codigo):
        return None
    for forma in formas_de(codigo):
        cuerpo = _pedir(URL_CATALOGO.format(base=base, codigo=forma), leer)
        if not cuerpo:
            continue
        try:
            datos = json.loads(cuerpo)
        except ValueError as error:
            # Una pagina de bloqueo o de error no es "no tiene": no se guarda.
            raise SinRed() from error
        item = _item_de(datos, codigo)
        if item is not None:
            return item
    return None


def fuente_catalogo(base: str) -> Callable[[str, Callable], bytes]:
    def buscar(codigo: str, leer=_leer, lado: int = LADO_MINIATURA) -> bytes:
        item = item_en_catalogo(base, codigo, leer)
        if item is None:
            return SIN_FOTO
        url = _url_en_catalogo([{"items": [item]}], codigo)
        chica = miniatura_vtex(url, lado) if url else None
        if not chica:
            return SIN_FOTO
        contenido = _pedir(chica, leer) or SIN_FOTO
        if hashlib.sha256(contenido).hexdigest() in FOTOS_DE_RELLENO:
            return SIN_FOTO
        return contenido

    buscar.__name__ = f"catalogo {base}"
    return buscar


def _apagadas(valor: str) -> frozenset[str]:
    """Las cadenas de FOTOS_APAGADAS. Un nombre desconocido se informa y no frena nada."""
    nombres = {n.strip().lower() for n in valor.split(",") if n.strip()}
    desconocidas = nombres - CATALOGOS.keys()
    if desconocidas:
        logging.warning("FOTOS_APAGADAS: no hay una cadena %s", ", ".join(sorted(desconocidas)))
    return frozenset(nombres & CATALOGOS.keys())


def _fuentes(apagadas: str) -> tuple:
    fuera = _apagadas(apagadas)
    return tuple(fuente_catalogo(base) for cadena, base in CATALOGOS.items() if cadena not in fuera)


# Solo las fotos: el carrito sigue usando los catalogos.
FUENTES = _fuentes(os.environ.get("FOTOS_APAGADAS", ""))


def _buscar(codigo: str, leer, lado: int) -> bytes:
    """La primera foto de la cascada; SIN_FOTO si todas dicen que no; SinRed si
    ninguna dio foto y alguna no respondio."""
    sin_red = False
    for fuente in FUENTES:
        try:
            contenido = fuente(codigo, leer, lado)
        except SinRed:
            sin_red = True
            continue
        if contenido:
            return contenido
    if sin_red:
        raise SinRed()
    return SIN_FOTO


def foto(codigo: str, leer=_leer, lado: int = LADO_MINIATURA) -> bytes:
    """Los bytes de la foto del producto, o SIN_FOTO. Busca una sola vez por codigo y lado."""
    if PESABLE.match(codigo):
        return SIN_FOTO
    memoria, tope = (_cache, TOPE_CACHE) if lado == LADO_MINIATURA else (_medianas, TOPE_MEDIANAS)
    with _candado:
        if _cache.get(codigo) == SIN_FOTO:
            _cache.move_to_end(codigo)
            return SIN_FOTO
        if codigo in memoria:
            memoria.move_to_end(codigo)
            return memoria[codigo]
    contenido = _buscar(codigo, leer, lado)
    # El "no tiene" se anota una sola vez, en la memoria de las miniaturas.
    if contenido == SIN_FOTO:
        memoria, tope = _cache, TOPE_CACHE
    with _candado:
        memoria[codigo] = contenido
        memoria.move_to_end(codigo)
        while len(memoria) > tope:
            memoria.popitem(last=False)
    return contenido


def sin_foto(codigo: str) -> bool:
    """Si ya se sabe que no hay foto, sin salir a buscarla."""
    return bool(PESABLE.match(codigo)) or _cache.get(codigo) == SIN_FOTO


def tipo_de_imagen(contenido: bytes) -> str:
    if contenido.startswith(b"\x89PNG"):
        return "image/png"
    if contenido[:4] == b"RIFF" and contenido[8:12] == b"WEBP":
        return "image/webp"
    return "image/jpeg"


def vaciar_cache_para_tests() -> None:
    with _candado:
        _cache.clear()
        _medianas.clear()
