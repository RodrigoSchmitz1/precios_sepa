"""
Estado local de las tiendas online (openspec monarca-en-tandil): cuando fue la
ultima descarga buena, que se cargo y cuantos dias seguidos viene fallando.

Vive en orquestacion/estado/ (fuera de git) y no en BigQuery: preguntarle a la
tabla costaria cuota. Que fechas tienen la tienda lo sigue diciendo la tabla (su
lista de particiones); si este archivo falta o esta roto, se vuelve a bajar y
cargar, que es inofensivo.

Por cadena:
    fecha_descarga  dia (argentino) de la ultima descarga buena
    fecha_datos     particion donde se cargo por ultima vez
    huella          la de esa carga (descargar_monarca.huella)
    fallas          dias seguidos sin descarga buena
    fecha_falla     ultimo dia que se conto una falla
    fecha_aviso     ultimo dia que se mostro el aviso
"""

import json
import os
import subprocess
from pathlib import Path

RUTA = Path(__file__).resolve().parent.parent / "estado" / "tiendas_online.json"

# Con cuantos dias seguidos fallando se avisa en Windows.
FALLAS_PARA_AVISAR = 2


def leer(cadena, ruta=None):
    """El estado de la cadena; {} si el archivo no esta o no se entiende."""
    try:
        datos = json.loads((ruta or RUTA).read_text(encoding="utf-8"))[cadena]
    except (OSError, ValueError, KeyError, TypeError):
        return {}
    return datos if isinstance(datos, dict) else {}


def escribir(cadena, datos, ruta=None):
    ruta = ruta or RUTA
    try:
        todo = json.loads(ruta.read_text(encoding="utf-8"))
        if not isinstance(todo, dict):
            todo = {}
    except (OSError, ValueError):
        todo = {}
    todo[cadena] = datos
    ruta.parent.mkdir(parents=True, exist_ok=True)
    temporal = ruta.with_suffix(".tmp")
    temporal.write_text(json.dumps(todo, indent=2, ensure_ascii=False), encoding="utf-8")
    temporal.replace(ruta)


def registrar_ok(cadena, hoy, fecha_datos, huella, ruta=None):
    """Descarga buena: cargada en fecha_datos, o igual a lo que ya estaba ahi."""
    escribir(cadena, {"fecha_descarga": hoy.isoformat(), "fecha_datos": fecha_datos.isoformat(),
                      "huella": huella, "fallas": 0}, ruta)


def registrar_falla(cadena, hoy, ruta=None):
    """
    Cuenta la falla de hoy y devuelve el estado. Se cuentan dias, no corridas:
    los reintentos del mismo dia no suman, y un dia que ya tuvo una descarga
    buena no cuenta como dia sin catalogo.
    """
    datos = leer(cadena, ruta)
    if datos.get("fecha_descarga") != hoy.isoformat() and datos.get("fecha_falla") != hoy.isoformat():
        datos["fallas"] = datos.get("fallas", 0) + 1
        datos["fecha_falla"] = hoy.isoformat()
        escribir(cadena, datos, ruta)
    return datos


def mostrar_en_windows(texto):
    """
    Ventana en la sesion abierta, con msg.exe. No es una notificacion de
    Windows.UI: la tarea programada corre como S4U, sin escritorio, y una
    notificacion de ahi no la ve nadie. Devuelve False si no se pudo (nadie con
    la sesion abierta).
    """
    msg = os.path.join(os.environ.get("SystemRoot", r"C:\Windows"), "System32", "msg.exe")
    try:
        return subprocess.run([msg, "*", "/TIME:43200", texto], timeout=30).returncode == 0
    except (OSError, subprocess.SubprocessError):
        return False


def avisar_si_corresponde(cadena, motivo, hoy, ruta=None, mostrar=mostrar_en_windows):
    """
    Registra la falla y, con FALLAS_PARA_AVISAR dias seguidos, avisa (una vez por
    dia; si no se pudo mostrar, el reintento vuelve a probar).
    """
    datos = registrar_falla(cadena, hoy, ruta)
    fallas = datos.get("fallas", 0)
    if fallas < FALLAS_PARA_AVISAR or datos.get("fecha_aviso") == hoy.isoformat():
        return
    texto = (f"Changuito: {cadena.capitalize()} lleva {fallas} dias sin actualizarse.\n"
             f"Ultimo motivo: {motivo}\nDetalle en orquestacion\\scripts\\logs.")
    if mostrar(texto):
        datos["fecha_aviso"] = hoy.isoformat()
        escribir(cadena, datos, ruta)
    else:
        print(f"  (no se pudo mostrar el aviso en Windows) {texto}")
