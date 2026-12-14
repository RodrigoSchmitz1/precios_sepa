"""
Grupos de compra: Perro, Panales, Cerveza, Vino (openspec grupos-tematicos).

Que es cada grupo vive en datos/grupos.json: categorias de SEPA mas palabras que
excluyen (y, opcionalmente, que incluyen). Sumar un grupo es editar ese archivo.
La pertenencia sale del indice de Mismo producto que la API ya tiene en memoria:
no consulta BigQuery.

A proposito no hay grupos de salud ni de dieta: ver docs/DECISIONES.md.
"""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from mismo_producto import _variantes, palabras

RUTA = Path(__file__).parent / "datos" / "grupos.json"

# El ultimo indice clasificado y su resultado. Se compara el objeto (como el
# vocabulario de mismo_producto): el indice cambia una vez por dia.
_ULTIMO: tuple[dict, dict] | None = None


def _formas(textos) -> frozenset[str]:
    """Las palabras de una lista del archivo, normalizadas como las del indice
    y con su singular."""
    return frozenset(v for texto in textos for w in palabras(texto) for v in _variantes(w))


def validar(datos: dict) -> list[dict]:
    grupos = datos["grupos"]
    ids = [g["id"] for g in grupos]
    if len(ids) != len(set(ids)):
        raise ValueError("Hay ids de grupo repetidos")
    for g in grupos:
        # Un grupo armado solo con palabras de la descripcion no existe.
        if not g.get("categorias"):
            raise ValueError(f"El grupo {g['id']} no tiene categorias")
    return grupos


@lru_cache(maxsize=1)
def cargar_grupos() -> list[dict]:
    return validar(json.loads(RUTA.read_text(encoding="utf-8")))


def clasificar(indice: dict, grupos: list[dict]) -> dict[str, tuple[str, ...]]:
    """{id_producto: ids de sus grupos}, solo para los que tienen alguno."""
    reglas = [
        (g["id"], set(g["categorias"]), _formas(g.get("incluye", [])), _formas(g.get("excluye", [])))
        for g in grupos
    ]
    categorias = set().union(*(c for _, c, _, _ in reglas))
    resultado: dict[str, tuple[str, ...]] = {}
    for clave, producto in indice.items():
        if producto["categoria"] not in categorias:
            continue
        # La descripcion y la marca, no lo que le agregan otras cadenas.
        propias = {v for w in producto["_palabras_visibles"] for v in _variantes(w)}
        suyos = tuple(
            id_grupo
            for id_grupo, de_grupo, incluye, excluye in reglas
            if producto["categoria"] in de_grupo
            and not propias & excluye
            and (not incluye or propias & incluye)
        )
        if suyos:
            resultado[clave] = suyos
    return resultado


def grupos_por_producto(indice: dict) -> dict[str, tuple[str, ...]]:
    global _ULTIMO
    if _ULTIMO is None or _ULTIMO[0] is not indice:
        _ULTIMO = (indice, clasificar(indice, cargar_grupos()))
    return _ULTIMO[1]


def grupos_de(indice: dict, id_producto: str) -> list[str]:
    return list(grupos_por_producto(indice).get(id_producto, ()))
