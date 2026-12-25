"""Cuantos pedidos de desafio tiene cada marca (openspec comunidad-con-marcas-reales).

    cd api && python ../scripts/pedidos_de_marcas.py

Lee Firestore con la misma credencial que la API (credenciales.json o las del
entorno). A la marca se le dice "pedidos", no "personas comprobadas": un numero
al azar no prueba que haya una persona.
"""

import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "api"))

import cuenta  # noqa: E402
import marcas  # noqa: E402


def contar(almacen) -> list[tuple[str, int]]:
    return Counter(d["marca"] for _, d in almacen.query(marcas.COLECCION_PEDIDOS)).most_common()


if __name__ == "__main__":
    for marca, cuantos in contar(cuenta.obtener_almacen()):
        print(f"{cuantos:6}  {marcas.DATOS['nombres'].get(marca, marca)}")
