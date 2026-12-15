"""
La vidriera sin zona guardada en Cloud Storage (openspec vidriera-guardada).

La API la escribe cuando la calcula y entrada.py la sirve mientras main todavia
no la tiene. Por eso aca solo entra la biblioteca estandar: la entrada existe
para no esperar imports pesados.

Sin BUCKET_VIDRIERA (desarrollo, tests) no hace nada. Un objeto por revision,
para que un deploy que cambie la forma de la respuesta no lea lo anterior:

    vidriera/<K_REVISION>.json = {"dias": {"AAAA-MM-DD": <respuesta>, ...}}
"""

import json
import os
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

ESPERA_SEGUNDOS = 2
_TOKEN = "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token"
_API = "https://storage.googleapis.com"


def hoy_en_argentina() -> str:
    return datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).strftime("%Y-%m-%d")


def dia_siguiente(dia: str) -> str:
    return (date.fromisoformat(dia) + timedelta(days=1)).isoformat()


def activa() -> bool:
    return bool(os.environ.get("BUCKET_VIDRIERA"))


def _donde() -> tuple[str, str]:
    nombre = f"vidriera/{os.environ.get('K_REVISION', 'local')}.json"
    return os.environ["BUCKET_VIDRIERA"], urllib.parse.quote(nombre, safe="")


def _pedir(url: str, encabezados: dict, cuerpo: bytes | None = None, espera: float = ESPERA_SEGUNDOS) -> bytes:
    pedido = urllib.request.Request(url, data=cuerpo, headers=encabezados)
    with urllib.request.urlopen(pedido, timeout=espera) as respuesta:
        return respuesta.read()


def _autorizacion() -> str:
    token = json.loads(_pedir(_TOKEN, {"Metadata-Flavor": "Google"}))["access_token"]
    return f"Bearer {token}"


def leer() -> dict | None:
    """Los dias guardados por esta revision, o None si no hay o no se pudo leer."""
    if not activa():
        return None
    try:
        bucket, nombre = _donde()
        url = f"{_API}/storage/v1/b/{bucket}/o/{nombre}?alt=media"
        return json.loads(_pedir(url, {"Authorization": _autorizacion()}))["dias"]
    except urllib.error.HTTPError as error:
        if error.code != 404:  # 404: esta revision todavia no guardo nada
            print(f"No se pudo leer la vidriera guardada ({error!r})")
    except Exception as error:  # noqa: BLE001 - sin guardada, se espera a la API
        print(f"No se pudo leer la vidriera guardada ({error!r})")
    return None


def guardar(dias: dict) -> None:
    if not activa():
        return
    try:
        bucket, nombre = _donde()
        url = f"{_API}/upload/storage/v1/b/{bucket}/o?uploadType=media&name={nombre}"
        cuerpo = json.dumps({"dias": dias}, ensure_ascii=False, allow_nan=False).encode("utf-8")
        _pedir(url, {"Authorization": _autorizacion(), "Content-Type": "application/json"}, cuerpo)
    except Exception as error:  # noqa: BLE001 - la respuesta no depende de guardarla
        print(f"No se pudo guardar la vidriera ({error!r})")
