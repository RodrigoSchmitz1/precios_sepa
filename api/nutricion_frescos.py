"""
Las frutas y verduras de Mis comidas y de /frutas-y-verduras (openspec
frutas-y-verduras).

Salen de datos/frutas_y_verduras.json (USDA FoodData Central, SR Legacy; lo arma
orquestacion/scripts/armar_frutas_y_verduras.py) y se cargan al arrancar: no
consulta BigQuery. Cada valor pasa la misma validacion que las tablas de Open
Food Facts (nutricion.tabla_valida).
"""

import json
from pathlib import Path

from fastapi import APIRouter

import nutricion
import nutricion_cortes

router = APIRouter()

RUTA_DATOS = Path(__file__).parent / "datos" / "frutas_y_verduras.json"
RUTA_PLATOS = Path(__file__).parent / "datos" / "platos.json"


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
