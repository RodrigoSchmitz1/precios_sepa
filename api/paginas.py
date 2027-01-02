"""
El frontend compilado: el HTML con su tarjeta para compartir y los archivos.

Aparte de main.py (openspec arranque-en-frio-segunda-vuelta) porque entrada.py
lo sirve mientras main todavia se esta importando: aca no entra nada que tarde
en importar (ni fastapi ni las bibliotecas de Google).

Todo vive en un solo servicio de Cloud Run en vez de separar frontend y API en
dos plataformas. Al ser el mismo origen no hay CORS que configurar, y hay una
sola URL que recordar y mantener. La API va bajo /api porque las rutas de la API
y las pantallas del frontend se pisaban ("/canasta", "/quien-gana").
"""

import mimetypes
import os

from starlette.requests import Request
from starlette.responses import FileResponse, HTMLResponse, JSONResponse, Response

import compartir

ESTATICOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
# El manifest de la app (compartir-por-whatsapp): sin esto mimetypes no conoce
# la extension y FileResponse lo sirve como application/octet-stream.
mimetypes.add_type("application/manifest+json", ".webmanifest")
CACHE_INMUTABLE = "public, max-age=31536000, immutable"

_plantilla_index: dict = {}


def _leer_index(ruta_index: str) -> str:
    """El index.html compilado, leido una vez por version (se relee si cambia)."""
    modificado = os.path.getmtime(ruta_index)
    guardado = _plantilla_index.get(ruta_index)
    if guardado and guardado[0] == modificado:
        return guardado[1]
    with open(ruta_index, encoding="utf-8") as archivo:
        texto = archivo.read()
    _plantilla_index[ruta_index] = (modificado, texto)
    return texto


def _pagina_con_tarjeta(ruta_index: str, ruta: str, request: Request, buscar_producto) -> str:
    """index.html con el titulo, la descripcion y la imagen de la pagina pedida
    (openspec compartir-por-whatsapp). Ver api/compartir.py."""
    id_producto = request.query_params.get("p")
    producto = None
    if ruta.strip("/") == "mismo-producto" and id_producto and buscar_producto:
        producto = buscar_producto(id_producto)
    titulo, descripcion, canonica = compartir.tarjeta(ruta, id_producto, producto, request.query_params.get("l"))
    origen = compartir.origen_del_pedido(str(request.base_url), request.headers.get("x-forwarded-proto"))
    return compartir.completar_head(_leer_index(ruta_index), origen, titulo, descripcion, canonica)


def responder(ruta: str, request: Request, buscar_producto=None) -> Response:
    """Sirve el frontend, con el fallback que necesita cualquier SPA.

    Si la ruta corresponde a un archivo real (el bundle, el css, el favicon) se
    devuelve ese archivo. Si no, se devuelve index.html: las rutas como
    /canasta-personalizada no existen en el disco, las resuelve el router de
    React una vez que la pagina cargo. Sin este fallback, entrar directo a una
    URL que no sea la raiz, o recargar estando en una seccion, daria 404.

    buscar_producto(id) devuelve el producto para la tarjeta de su link, o None.
    """
    archivo = os.path.normpath(os.path.join(ESTATICOS, ruta))
    # Se verifica que el archivo resuelto siga dentro de la carpeta de estaticos:
    # sin esto, una ruta con ".." serviria cualquier archivo del contenedor.
    if ruta and archivo.startswith(ESTATICOS) and os.path.isfile(archivo):
        # Lo de assets/ lleva el hash del contenido en el nombre (lo pone Vite):
        # si cambia el archivo cambia el nombre, asi que se puede guardar para
        # siempre. El resto (favicon, etc.) queda con la heuristica del navegador.
        if ruta.startswith("assets/"):
            return FileResponse(archivo, headers={"Cache-Control": CACHE_INMUTABLE})
        # El service worker de los avisos (openspec aviso-de-promo-bancaria): su
        # nombre no cambia, asi que se pregunta cada vez si hay uno nuevo.
        if ruta == "sw-avisos.js":
            return FileResponse(archivo, headers={"Cache-Control": "no-cache"})
        return FileResponse(archivo)

    # Un asset que no existe es un 404, no la pagina. Antes caia en el fallback
    # de abajo y devolvia index.html con 200: el navegador intentaba ejecutar
    # HTML como JavaScript y el sitio quedaba en blanco, sin un error claro.
    # Pasa con un index.html viejo (de antes de un deploy) que pide el bundle
    # anterior, y paso el 2026-09-24 durante el traspaso entre revisiones.
    if ruta.startswith("assets/"):
        return JSONResponse(status_code=404, content={"detalle": "Ese archivo no existe."})

    indice = os.path.join(ESTATICOS, "index.html")
    if not os.path.isfile(indice):
        # Desarrollo local: el frontend lo sirve Vite en otro puerto y la carpeta
        # static/ solo existe dentro de la imagen. Se responde algo util en vez
        # de reventar con un error de archivo no encontrado.
        return JSONResponse(
            status_code=404,
            content={
                "detalle": "El frontend compilado no esta en esta instancia.",
                "sugerencia": "En desarrollo usa el dev server de Vite; la API vive bajo /api.",
            },
        )
    # no-cache: sin esto el navegador aplicaba su heuristica y podia seguir
    # usando el index.html de antes de un deploy, que pide un bundle que ya no
    # existe. Safari en iPhone es de los que mas lo guardan. Desde que cada
    # pagina lleva su tarjeta (compartir-por-whatsapp) el HTML se arma en cada
    # pedido y ya no hay ETag ni 304: son ~3 KB, menos con gzip.
    return HTMLResponse(
        _pagina_con_tarjeta(indice, ruta, request, buscar_producto), headers={"Cache-Control": "no-cache"}
    )
