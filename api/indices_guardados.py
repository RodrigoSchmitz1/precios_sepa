"""
Los indices en memoria, guardados ya armados en Cloud Storage (openspec
mismo-producto-rapido-en-frio). Una instancia nueva los carga en vez de releer
los marts y armarlos.

Usa el bucket de la vidriera guardada; sin BUCKET_VIDRIERA no hace nada. Un
objeto por revision, porque marshal depende de la version de Python y del
formato del indice:

    indices/<K_REVISION>/<nombre> = gzip(marshal((fechas de las tablas, indice)))

Las fechas son el "modified" de cada tabla de origen: si no coinciden con las
actuales, el guardado no se usa. marshal y no pickle: al leer no ejecuta nada.
"""

import gzip
import marshal
import os
import urllib.error
import urllib.parse

import vidriera_guardada
from vidriera_guardada import activa

# Son unos MB, no el JSON chico de la vidriera.
ESPERA_SEGUNDOS = 15
_API = "https://storage.googleapis.com"


def _donde(nombre: str) -> tuple[str, str]:
    ruta = f"indices/{os.environ.get('K_REVISION', 'local')}/{nombre}"
    return os.environ["BUCKET_VIDRIERA"], urllib.parse.quote(ruta, safe="")


def leer(nombre: str, fechas: list[str]):
    """El indice guardado por esta revision con estas mismas fechas, o None."""
    if not activa():
        return None
    try:
        bucket, ruta = _donde(nombre)
        cuerpo = vidriera_guardada._pedir(
            f"{_API}/storage/v1/b/{bucket}/o/{ruta}?alt=media",
            {"Authorization": vidriera_guardada._autorizacion()}, espera=ESPERA_SEGUNDOS)
        guardadas, indice = marshal.loads(gzip.decompress(cuerpo))
        return indice if guardadas == fechas else None
    except urllib.error.HTTPError as error:
        if error.code != 404:  # 404: todavia nadie lo guardo
            print(f"No se pudo leer el indice guardado {nombre} ({error!r})")
    except Exception as error:  # noqa: BLE001 - sin guardado, se arma
        print(f"No se pudo leer el indice guardado {nombre} ({error!r})")
    return None


def guardar(nombre: str, fechas: list[str], indice) -> None:
    if not activa():
        return
    try:
        bucket, ruta = _donde(nombre)
        cuerpo = gzip.compress(marshal.dumps((fechas, indice)), 1)
        vidriera_guardada._pedir(
            f"{_API}/upload/storage/v1/b/{bucket}/o?uploadType=media&name={ruta}",
            {"Authorization": vidriera_guardada._autorizacion(), "Content-Type": "application/octet-stream"},
            cuerpo, espera=ESPERA_SEGUNDOS)
    except Exception as error:  # noqa: BLE001 - la respuesta no depende de guardarlo
        print(f"No se pudo guardar el indice {nombre} ({error!r})")
