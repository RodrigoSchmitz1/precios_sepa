"""
Lo que arranca en Cloud Run (openspec arranque-en-frio-segunda-vuelta):

    uvicorn entrada:app

Importar main (la API, con las bibliotecas de Google) tarda entre 1,5 y 6 s en
una instancia nueva, y hasta que terminaba la pagina no salia. Aca se abre el
puerto con lo minimo, se sirve el frontend y main se importa en un hilo. Cuando
esta, main.app atiende TODOS los pedidos: la API, sus middlewares y el frontend
siguen definidos una sola vez.

La excepcion: la vidriera sin zona. Mientras main no la tenga se responde la
guardada de hoy, si hay (openspec vidriera-guardada).

En desarrollo y en los tests sirve igual `uvicorn main:app`.
"""

import asyncio
import importlib
import os
import sys
import threading
import time
import traceback

_INICIO = time.perf_counter()

from starlette.middleware.gzip import GZipMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

import paginas
import vidriera_guardada

# Lo que en main.app no es el frontend: espera a que main este.
# "/__" es el inicio de sesion de Firebase (reenvio_firebase.py).
_DE_LA_API = ("/api", "/__", "/docs", "/redoc", "/openapi.json")
_VIDRIERA = "/api/promos/vidriera"


def _cortar(error: BaseException) -> None:
    """Sin API la instancia no sirve: se termina para que Cloud Run la reemplace,
    en vez de quedar mostrando una pagina sin datos."""
    traceback.print_exception(error)
    sys.stderr.flush()
    os._exit(1)


class Entrada:
    def __init__(self, importar=lambda: importlib.import_module("main"), al_fallar=_cortar):
        self.principal = None
        self._importar = importar
        self._al_fallar = al_fallar
        self._lista: asyncio.Event | None = None
        self._pagina = GZipMiddleware(self._frontend, minimum_size=1000)
        self._lectura: asyncio.Event | None = None
        self._dias: dict = {}

    def cargar(self) -> None:
        """Importa main en un hilo. Se llama con el bucle de eventos andando."""
        self._lista = asyncio.Event()
        bucle = asyncio.get_running_loop()

        def importar():
            try:
                principal = self._importar()
                principal.al_arrancar()
            except BaseException as error:  # noqa: BLE001 - cualquiera deja la instancia sin API
                self._al_fallar(error)
                return
            self.principal = principal
            bucle.call_soon_threadsafe(self._lista.set)

        threading.Thread(target=importar, daemon=True).start()
        if vidriera_guardada.activa():
            self._leer_guardada(bucle)

    def _leer_guardada(self, bucle) -> None:
        self._lectura = asyncio.Event()

        def leer():
            self._dias = vidriera_guardada.leer() or {}
            bucle.call_soon_threadsafe(self._lectura.set)

        threading.Thread(target=leer, daemon=True).start()

    async def _vidriera_guardada(self, scope):
        """La respuesta guardada de hoy, si este pedido la puede usar."""
        # Con cualquier parametro (la zona, o el pipeline que la quiere renovar)
        # contesta la API.
        if scope["type"] != "http" or scope["method"] != "GET" or scope["path"] != _VIDRIERA:
            return None
        if scope["query_string"] or self._lectura is None:
            return None
        if self.principal is not None and self.principal.tiene_vidriera():
            return None
        try:
            await asyncio.wait_for(self._lectura.wait(), vidriera_guardada.ESPERA_SEGUNDOS)
        except TimeoutError:
            return None
        return self._dias.get(vidriera_guardada.hoy_en_argentina())

    async def __call__(self, scope, receive, send):
        if scope["type"] == "lifespan":
            await self._ciclo_de_vida(receive, send)
            return
        guardada = await self._vidriera_guardada(scope)
        if guardada is not None:
            await GZipMiddleware(JSONResponse(guardada), minimum_size=1000)(scope, receive, send)
            return
        if self.principal is None:
            ruta = scope["path"]
            de_la_api = any(ruta == p or ruta.startswith(p + "/") for p in _DE_LA_API)
            if scope["type"] == "http" and scope["method"] == "GET" and not de_la_api:
                await self._pagina(scope, receive, send)
                return
            # Espera sin ocupar hilos del servidor.
            await self._lista.wait()
        await self.principal.app(scope, receive, send)

    async def _frontend(self, scope, receive, send):
        respuesta = paginas.responder(scope["path"][1:], Request(scope))
        await respuesta(scope, receive, send)

    async def _ciclo_de_vida(self, receive, send):
        while True:
            mensaje = await receive()
            if mensaje["type"] == "lifespan.startup":
                self.cargar()
                print(f"arranque etapa=puerto segundos={time.perf_counter() - _INICIO:.2f}", flush=True)
                await send({"type": "lifespan.startup.complete"})
            elif mensaje["type"] == "lifespan.shutdown":
                if self.principal is not None:
                    self.principal.al_apagar()
                await send({"type": "lifespan.shutdown.complete"})
                return


app = Entrada()
