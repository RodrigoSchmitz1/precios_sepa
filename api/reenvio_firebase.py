"""
Las paginas de ayuda del inicio de sesion de Firebase, servidas desde nuestro
dominio (openspec gastos-compartidos; opcion 3 de la guia de Firebase
"signInWithRedirect best practices").

En el icono del iPhone no hay ventana emergente: se entra con redireccion, y eso
solo anda si /__/auth/ esta en el mismo dominio que la app. Aca se reenvia al
firebaseapp.com del proyecto, sin redirigir al navegador.

El destino es fijo: del pedido solo salen el camino (validado), la consulta, el
cuerpo y unos pocos encabezados. Nunca las cookies ni Authorization.
"""

import asyncio
import re
import time
import urllib.error
import urllib.request

from fastapi import APIRouter
from starlette.requests import Request
from starlette.responses import PlainTextResponse, Response

DESTINO = "https://proyecto-precios-504221.firebaseapp.com"
MAXIMO_PEDIDO = 64 * 1024
MAXIMO_CONSULTA = 16 * 1024
MAXIMO_RESPUESTA = 2 * 1024 * 1024  # handler.js e iframe.js pesan unos 300 KB
SEGUNDOS_DE_RED = 10
SEGUNDOS_EN_TOTAL = 20

# Tramos que empiezan con letra, numero, _ o -: quedan afuera ".", ".." y "//".
_RUTA = re.compile(r"[A-Za-z0-9_-][A-Za-z0-9_.-]*(/[A-Za-z0-9_-][A-Za-z0-9_.-]*)*")
_DE_IDA = ("accept", "accept-language", "content-type", "user-agent")
_DE_VUELTA = ("content-type", "cache-control", "location")

router = APIRouter()


class _SinSeguir(urllib.request.HTTPRedirectHandler):
    """Una redireccion del destino se devuelve tal cual: aca no se sigue."""

    def redirect_request(self, *args, **kwargs):
        return None


_abridor = urllib.request.build_opener(_SinSeguir)


def _pedir(metodo: str, url: str, encabezados: dict, cuerpo: bytes | None):
    """(estado, encabezados, cuerpo) del destino. ValueError si la respuesta es muy grande o muy lenta."""
    limite = time.monotonic() + SEGUNDOS_EN_TOTAL
    pedido = urllib.request.Request(url, data=cuerpo, headers=encabezados, method=metodo)
    try:
        respuesta = _abridor.open(pedido, timeout=SEGUNDOS_DE_RED)
    except urllib.error.HTTPError as error:
        respuesta = error  # 3xx, 4xx y 5xx tambien se devuelven
    with respuesta:
        partes, total = [], 0
        while parte := respuesta.read1(64 * 1024):
            total += len(parte)
            if total > MAXIMO_RESPUESTA or time.monotonic() > limite:
                raise ValueError("la respuesta se paso del limite")
            partes.append(parte)
        return respuesta.status if hasattr(respuesta, "status") else respuesta.code, respuesta.headers, b"".join(partes)


async def _leer_cuerpo(request: Request) -> bytes | None:
    """El cuerpo del pedido, o None si pasa el limite."""
    cuerpo = bytearray()
    async for parte in request.stream():
        cuerpo += parte
        if len(cuerpo) > MAXIMO_PEDIDO:
            return None
    return bytes(cuerpo)


def _falla(estado: int, texto: str) -> Response:
    return PlainTextResponse(texto, status_code=estado, headers={"Cache-Control": "no-store"})


async def _reenviar(request: Request, camino: str) -> Response:
    consulta = request.scope.get("query_string", b"")
    if len(consulta) > MAXIMO_CONSULTA:
        return _falla(414, "Pedido demasiado largo.")
    url = DESTINO + camino
    if consulta:
        url += "?" + consulta.decode("latin-1")
    cuerpo = None
    if request.method == "POST":
        try:
            cuerpo = await asyncio.wait_for(_leer_cuerpo(request), SEGUNDOS_DE_RED)
        except TimeoutError:
            return _falla(408, "El pedido tardó demasiado.")
        if cuerpo is None:
            return _falla(413, "Pedido demasiado grande.")
    encabezados = {n: request.headers[n] for n in _DE_IDA if n in request.headers}
    try:
        estado, recibidos, contenido = await asyncio.wait_for(
            asyncio.to_thread(_pedir, request.method, url, encabezados, cuerpo), SEGUNDOS_EN_TOTAL
        )
    except Exception as error:  # noqa: BLE001 - red, limite o un destino que no contesta
        print(f"No se pudo reenviar {camino} a Firebase ({type(error).__name__})", flush=True)
        return _falla(502, "No se pudo completar el inicio de sesión. Probá de nuevo.")
    devueltos = {n: recibidos[n] for n in _DE_VUELTA if recibidos.get(n)}
    return Response(contenido, status_code=estado, headers=devueltos)


@router.api_route("/__/auth/{resto:path}", methods=["GET", "POST"])
async def ayuda_del_inicio(resto: str, request: Request):
    if len(resto) > 200 or not _RUTA.fullmatch(resto):
        return _falla(404, "Ese archivo no existe.")
    return await _reenviar(request, "/__/auth/" + resto)


@router.get("/__/firebase/init.json")
async def configuracion_de_firebase(request: Request):
    return await _reenviar(request, "/__/firebase/init.json")
