"""
Las frutas y verduras de Mis comidas y de /frutas-y-verduras (openspec
frutas-y-verduras).

Salen de datos/frutas_y_verduras.json (USDA FoodData Central, SR Legacy; lo arma
orquestacion/scripts/armar_frutas_y_verduras.py) y se cargan al arrancar: no
consulta BigQuery. Cada valor pasa la misma validacion que las tablas de Open
Food Facts (nutricion.tabla_valida).
"""

import json
import re
from pathlib import Path

from fastapi import APIRouter

import nutricion
import nutricion_cortes

router = APIRouter()

RUTA_DATOS = Path(__file__).parent / "datos" / "frutas_y_verduras.json"
RUTA_PLATOS = Path(__file__).parent / "datos" / "platos.json"
RUTA_PRECIOS = Path(__file__).parent / "datos" / "precios_de_referencia.json"

# El kilo que se acepta, igual que "Tu precio" en el frontend.
PRECIO_KG_MINIMO = 100
PRECIO_KG_MAXIMO = 200000


def leer_alimentos(datos: dict) -> dict:
    """datos: el contenido de frutas_y_verduras.json. Un alimento cuyo crudo no
    cierra no aparece; si el que no cierra es el cocido, queda solo el crudo."""
    alimentos = []
    for alimento in datos.get("alimentos", []):
        if not nutricion.tabla_valida(alimento.get("crudo") or {}):
            continue
        alimento = dict(alimento)
        if "cocido" in alimento and not nutricion.tabla_valida(alimento["cocido"]):
            del alimento["cocido"]
        alimentos.append(alimento)
    return {
        "fecha": datos.get("fecha"),
        "fuente": datos.get("fuente"),
        "licencia": datos.get("licencia"),
        "alimentos": alimentos,
    }


def _cargar() -> dict:
    """Sin el archivo el sitio anda igual: no hay frutas ni verduras para elegir."""
    if not RUTA_DATOS.exists():
        return leer_alimentos({})
    return leer_alimentos(json.loads(RUTA_DATOS.read_text(encoding="utf-8")))


DATOS = _cargar()


def leer_platos(datos: dict) -> dict:
    """datos: el contenido de platos.json (openspec foto-del-plato). Un plato
    cuyos valores no cierran no aparece."""
    platos = [p for p in datos.get("alimentos", []) if nutricion.tabla_valida(p.get("valores") or {})]
    return {
        "fecha": datos.get("fecha"),
        "fuente": datos.get("fuente"),
        "licencia": datos.get("licencia"),
        "alimentos": platos,
    }


def _cargar_platos() -> dict:
    """Sin el archivo el sitio anda igual: no hay platos para elegir."""
    if not RUTA_PLATOS.exists():
        return leer_platos({})
    return leer_platos(json.loads(RUTA_PLATOS.read_text(encoding="utf-8")))


PLATOS = _cargar_platos()


@router.get("/nutricion/frutas-y-verduras")
def obtener_frutas_y_verduras():
    return {**DATOS, "umbrales": nutricion_cortes.umbrales()}


@router.get("/nutricion/platos")
def obtener_platos():
    return {**PLATOS, "umbrales": nutricion_cortes.umbrales()}


def leer_precios_de_referencia(datos: dict, claves_validas: set) -> dict:
    """datos: el contenido de precios_de_referencia.json (openspec ayudante-fitness):
    precios promedio por kilo de una fuente publica (INDEC, GBA), sin catalogos de
    cadenas. Solo quedan las claves de las bases (frescos y cortes) y los precios en rango; sin
    fuente o con un mes que no es AAAA-MM no hay serie."""
    vacio = {"fuente": None, "region": None, "mes": None, "precios": {}}
    mes = datos.get("mes")
    if not isinstance(datos.get("fuente"), str) or not isinstance(datos.get("region"), str):
        return vacio
    if not isinstance(mes, str) or not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", mes):
        return vacio
    precios = {
        clave: float(precio)
        for clave, precio in (datos.get("precios") or {}).items()
        if clave in claves_validas
        and isinstance(precio, (int, float))
        and not isinstance(precio, bool)
        and PRECIO_KG_MINIMO <= precio <= PRECIO_KG_MAXIMO
    }
    return {"fuente": datos["fuente"], "region": datos["region"], "mes": mes, "precios": precios}


def _cargar_precios() -> dict:
    """Sin el archivo el ayudante anda igual: sin precio no dice que algo es barato."""
    claves = {a["clave"] for a in DATOS["alimentos"]} | {c["clave"] for c in nutricion_cortes.DATOS["cortes"]}
    if not RUTA_PRECIOS.exists():
        return leer_precios_de_referencia({}, claves)
    return leer_precios_de_referencia(json.loads(RUTA_PRECIOS.read_text(encoding="utf-8")), claves)


PRECIOS = _cargar_precios()


@router.get("/nutricion/precios-de-referencia")
def obtener_precios_de_referencia():
    return PRECIOS
