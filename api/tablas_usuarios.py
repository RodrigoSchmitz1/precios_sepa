"""
Tablas nutricionales cargadas por usuarios (openspec registro-de-comidas,
segunda etapa).

- Todo va detras de TABLAS_DE_USUARIOS_ACTIVAS=1, separado de CUENTAS_ACTIVAS.
  Apagado, las rutas responden 404 {"activo": false}. Compartir ademas necesita
  sesion, o sea las cuentas prendidas.
- Se guardan en Firestore: tablas_usuarios/{codigo}/cargas/{uid}, un documento
  por cuenta y codigo. La cuenta guarda la lista de codigos para poder borrarlos.
- Una tabla de Open Food Facts gana siempre. Nada de esto consulta BigQuery.
"""

from __future__ import annotations

import math
import os
import threading
import time
from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Body, Depends, HTTPException

import cuenta
import nutricion

router = APIRouter()

MAXIMO_POR_DIA = 50
# Las lecturas sin sesion tienen su propio tope por instancia, para que recorrer
# codigos al azar no se coma las lecturas de la sincronizacion.
MAXIMO_LECTURAS_ANONIMAS_POR_DIA = 5000
MAXIMO_CARGAS_LEIDAS = 100
SEGUNDOS_EN_MEMORIA = 600
MAXIMO_EN_MEMORIA = 2000

# Cuando dos tablas coinciden.
COINCIDE_PCT = 0.10
COINCIDE_GRAMOS = 1

OBLIGATORIOS = ("kcal", "proteinas", "hidratos", "grasas")
OPCIONALES = ("azucares", "saturadas", "fibra", "sodio")

_ARGENTINA = ZoneInfo("America/Argentina/Buenos_Aires")


def activas() -> bool:
    return os.getenv("TABLAS_DE_USUARIOS_ACTIVAS", "") == "1"


def requiere_tablas() -> None:
    if not activas():
        raise HTTPException(404, detail={"activo": False})


# ---------------------------------------------------------------------------
# Validar
# ---------------------------------------------------------------------------
def normalizar_codigo(codigo: str) -> str:
    """El codigo sin ceros a la izquierda, o una falla 422."""
    if not (codigo.isascii() and codigo.isdigit() and 8 <= len(codigo) <= 14):
        raise cuenta.falla(422, "codigo_invalido", "El código de barras tiene de 8 a 14 números.")
    sin_ceros = codigo.lstrip("0")
    if len(sin_ceros) == 13 and sin_ceros.startswith("2"):
        raise cuenta.falla(422, "codigo_interno", "Los productos que se pesan no se pueden compartir: ese código es solo de la cadena.")
    return sin_ceros


def motivo_de_rechazo(tabla: dict) -> str | None:
    """Por que no se acepta la tabla, o None. La regla es nutricion.tabla_valida;
    aca solo se agrega que datos son obligatorios y como se explica."""
    for nombre, valor in tabla.items():
        if nombre not in OBLIGATORIOS + OPCIONALES:
            return "La tabla trae datos que no conocemos."
        if isinstance(valor, bool) or not isinstance(valor, (int, float)) or not math.isfinite(valor):
            return "Todos los valores tienen que ser números."
    if any(nombre not in tabla for nombre in OBLIGATORIOS):
        return "Faltan las calorías, las proteínas, los hidratos o las grasas."
    if nutricion.tabla_valida(tabla):
        return None
    gramos = [tabla[n] for n in nutricion.NUTRIENTES_EN_GRAMOS if n in tabla] + [tabla.get("sodio", 0) / 1000]
    if tabla["kcal"] < 0 or any(g < 0 or g > nutricion.MAXIMO_GRAMOS for g in gramos):
        return "Hay un valor negativo o de más de 100 g cada 100 g."
    if tabla["proteinas"] + tabla["hidratos"] + tabla["grasas"] > nutricion.MAXIMO_SUMA_MACROS:
        return "Las proteínas, los hidratos y las grasas suman más que el alimento."
    return "Las calorías no cierran con las proteínas, los hidratos y las grasas."


# ---------------------------------------------------------------------------
# Consenso
# ---------------------------------------------------------------------------
def _parecido(a: float, b: float, gramos: float | None) -> bool:
    diferencia = abs(a - b)
    if gramos is not None and diferencia <= gramos:
        return True
    return diferencia <= COINCIDE_PCT * max(abs(a), abs(b))


def coinciden(a: dict, b: dict) -> bool:
    return _parecido(a["kcal"], b["kcal"], None) and all(
        _parecido(a[n], b[n], COINCIDE_GRAMOS) for n in ("proteinas", "hidratos", "grasas")
    )


def consenso(cargas: list[dict]) -> tuple[dict, int] | None:
    """(tabla, personas) del grupo mas grande de tablas que coinciden. A igualdad
    gana la mas nueva."""
    if not cargas:
        return None
    mejor = max(cargas, key=lambda c: (sum(coinciden(c["tabla"], o["tabla"]) for o in cargas), c.get("fecha", 0)))
    return mejor["tabla"], sum(coinciden(mejor["tabla"], o["tabla"]) for o in cargas)


# ---------------------------------------------------------------------------
# Memoria de las lecturas
# ---------------------------------------------------------------------------
_memoria: dict[str, tuple[float, dict]] = {}
_lecturas = {"dia": None, "total": 0}
_candado = threading.Lock()


def reiniciar() -> None:
    """Para los tests."""
    with _candado:
        _memoria.clear()
        _lecturas.update(dia=None, total=0)


def _olvidar(codigo: str) -> None:
    with _candado:
        _memoria.pop(codigo, None)


def _hoy() -> str:
    return datetime.now(_ARGENTINA).date().isoformat()


def _cargas(codigo: str) -> str:
    return f"tablas_usuarios/{codigo}/cargas"


def _de_usuarios(codigo: str) -> dict:
    ahora = time.time()
    with _candado:
        guardado = _memoria.get(codigo)
        if guardado and ahora - guardado[0] < SEGUNDOS_EN_MEMORIA:
            return guardado[1]
        if _lecturas["dia"] != _hoy():
            _lecturas.update(dia=_hoy(), total=0)
        if _lecturas["total"] >= MAXIMO_LECTURAS_ANONIMAS_POR_DIA:
            raise cuenta.falla(429, "lecturas_de_tablas", "Hoy no podemos mostrar más tablas cargadas por usuarios.")
    al = cuenta.obtener_almacen()
    cuenta.uso.permitir(al, lecturas=1)
    filas = al.query(_cargas(codigo), limite=MAXIMO_CARGAS_LEIDAS)
    cuenta.uso.registrar(al, lecturas=max(1, len(filas)))
    grupo = consenso([d for _, d in filas])
    respuesta = (
        {"tabla": grupo[0], "fuente": "usuarios", "personas": grupo[1]} if grupo
        else {"tabla": None, "fuente": None, "personas": 0}
    )
    with _candado:
        _lecturas["total"] += max(1, len(filas))
        if len(_memoria) >= MAXIMO_EN_MEMORIA:
            _memoria.clear()
        _memoria[codigo] = (ahora, respuesta)
    return respuesta


# ---------------------------------------------------------------------------
# Rutas
# ---------------------------------------------------------------------------
@router.get("/tablas-de-usuarios/{codigo}")
def ver(codigo: str, _=Depends(requiere_tablas)):
    """Primero Open Food Facts; si no, lo que coincidieron los usuarios."""
    limpio = normalizar_codigo(codigo)
    oficial = nutricion.DATOS["tablas"].get(limpio)
    if oficial:
        return {"tabla": oficial, "fuente": "openfoodfacts", "personas": 0}
    return _de_usuarios(limpio)


@router.post("/tablas-de-usuarios", dependencies=[Depends(requiere_tablas)])
def compartir(codigo: str = Body(...), tabla: dict = Body(...), p: cuenta.Persona = Depends(cuenta.persona_actual)):
    limpio = normalizar_codigo(codigo)
    motivo = motivo_de_rechazo(tabla)
    if motivo:
        raise cuenta.falla(422, "tabla_invalida", motivo)
    al = cuenta.obtener_almacen()
    cuenta.uso.permitir(al, lecturas=1, escrituras=2)

    def guardar(t):
        doc = t.get("cuentas", p.uid)
        if doc is None:
            raise cuenta.falla(409, "sin_cuenta", "Iniciá sesión de nuevo.")
        if doc.get("borrando"):
            raise cuenta.falla(410, "borrando", "Tu cuenta se está borrando.")
        hoy = _hoy()
        hechas = doc.get("tablas_hoy", 0) if doc.get("tablas_dia") == hoy else 0
        if hechas >= MAXIMO_POR_DIA:
            raise cuenta.falla(429, "tablas_por_dia", f"Ya compartiste {MAXIMO_POR_DIA} tablas hoy. Probá de nuevo mañana.")
        doc.update(tablas_dia=hoy, tablas_hoy=hechas + 1, tablas=sorted({*doc.get("tablas", []), limpio}))
        t.set("cuentas", p.uid, doc)
        # Sin nombre ni mail: la tabla se ve sin decir de quien es.
        t.set(_cargas(limpio), p.uid, {"tabla": tabla, "fecha": cuenta.ahora_ms()})

    al.transaccion(guardar)
    cuenta.uso.registrar(al, lecturas=1, escrituras=2)
    _olvidar(limpio)
    return {"compartida": True}


def borrar_de_cuenta(al, uid: str, codigos: list[str]) -> None:
    """Las cargas de una cuenta que se borra (cuenta.borrar_cuenta). Corre aunque
    el interruptor este apagado: pueden quedar de antes."""
    for codigo in codigos:
        al.delete(_cargas(codigo), uid)
        _olvidar(codigo)
