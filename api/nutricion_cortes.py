"""
Los cortes de carne y pollo de Mis comidas (openspec registro-de-comidas).

Salen de datos/cortes.json (USDA FoodData Central, lo arma
orquestacion/scripts/armar_cortes.py) y se cargan al arrancar: no consulta
BigQuery. Cada valor pasa la misma validacion que las tablas de Open Food Facts
(nutricion.tabla_valida); la pagina recibe los umbrales para validar los
productos que carga el usuario.
"""

import json
from pathlib import Path

from fastapi import APIRouter

import nutricion
import tablas_usuarios

router = APIRouter()

RUTA_DATOS = Path(__file__).parent / "datos" / "cortes.json"


def umbrales() -> dict:
    return {
        "maximo_gramos": nutricion.MAXIMO_GRAMOS,
        "maximo_suma_macros": nutricion.MAXIMO_SUMA_MACROS,
        "tolerancia_kcal_pct": nutricion.TOLERANCIA_KCAL_PCT,
        "tolerancia_kcal": nutricion.TOLERANCIA_KCAL,
    }


def leer_cortes(datos: dict) -> dict:
    """datos: el contenido de cortes.json. Un corte cuyo crudo no cierra no
    aparece; si el que no cierra es el cocido, queda solo el crudo."""
    cortes = []
    for corte in datos.get("cortes", []):
        if not nutricion.tabla_valida(corte.get("crudo") or {}):
            continue
        corte = dict(corte)
        if "cocido" in corte and not nutricion.tabla_valida(corte["cocido"]):
            del corte["cocido"]
        cortes.append(corte)
    return {
        "fecha": datos.get("fecha"),
        "fuente": datos.get("fuente"),
        "licencia": datos.get("licencia"),
        "cortes": cortes,
    }


def _cargar() -> dict:
    """Sin el archivo el sitio anda igual: no hay cortes para elegir."""
    if not RUTA_DATOS.exists():
        return leer_cortes({})
    return leer_cortes(json.loads(RUTA_DATOS.read_text(encoding="utf-8")))


DATOS = _cargar()


@router.get("/nutricion/cortes")
def obtener_cortes():
    return {**DATOS, "umbrales": umbrales(), "tablas_compartidas": tablas_usuarios.activas()}
