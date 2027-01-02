"""
Fotos genericas propias (openspec fotos-sin-fallas): una imagen ilustrativa
para lo que se vende suelto y para el envasado que ningun catalogo tiene.

Las reglas estan en datos/fotos_genericas.json y las imagenes en
datos/fotos_genericas/ (las prepara scripts/preparar_fotos_genericas.cjs). Ante
la duda no va ninguna: una foto equivocada es peor que el icono.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

from mismo_producto import nombre_para_mostrar, normalizar

RUTA_REGLAS = Path(__file__).parent / "datos" / "fotos_genericas.json"
CARPETA = Path(__file__).parent / "datos" / "fotos_genericas"
REGLAS = json.loads(RUTA_REGLAS.read_text(encoding="utf-8"))["imagenes"]
_CATEGORIAS = [frozenset(normalizar(c) for c in regla["categorias"]) for regla in REGLAS]


# Frases que traen una palabra que anula sin decir eso: envasado al vacio (que
# tambien es un corte) y la naranja de jugo (que es la fruta, no el jugo).
_EMPAQUE = re.compile(r"\b(?:envasad[oa] )?al vacio\b|\(vacio\)|\(av\)")
_DE_JUGO = re.compile(r"\bnaranja (?:de |para )?jugo\b")


def _palabras(descripcion: str | None, categoria: str | None) -> set[str]:
    """Las palabras enteras del nombre, con las abreviaturas desplegadas."""
    texto = normalizar(nombre_para_mostrar(descripcion, categoria))
    texto = _DE_JUGO.sub("naranja", _EMPAQUE.sub(" ", texto))
    return set(re.findall(r"[a-z]+", texto))


def _esta(palabra: str, palabras: set[str]) -> bool:
    """La palabra o su plural, entera: "pera" no es "perita"."""
    return any(forma in palabras for forma in (palabra, palabra + "s", palabra + "es"))


def elegir(descripcion: str | None, categoria: str | None = None, rubro: str | None = None) -> str | None:
    """La clave de la imagen que le corresponde al producto, o None. Si coinciden
    dos, gana la que pide mas palabras; si empatan, ninguna."""
    suyas = {normalizar(c) for c in (categoria, rubro) if c}
    palabras = _palabras(descripcion, categoria)
    mejor, largo, empate = None, 0, False
    for regla, categorias in zip(REGLAS, _CATEGORIAS):
        if not (suyas & categorias) or any(_esta(p, palabras) for p in regla["anulan"]):
            continue
        pide = max((len(a) for a in regla["palabras"] if all(_esta(p, palabras) for p in a)), default=0)
        if not pide or pide < largo:
            continue
        mejor, largo, empate = regla["clave"], pide, pide == largo
    return None if empate else mejor


def imagen(clave: str, lado: int) -> bytes:
    return (CARPETA / f"{clave}-{lado}.webp").read_bytes()
