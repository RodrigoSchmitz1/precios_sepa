"""Propone abreviaturas de SEPA para api/datos/abreviaturas.json (openspec
abreviaturas-de-sepa).

El mismo codigo de barras que una cadena escribe "HAMB" otra lo escribe
"HAMBURGUESA": en cada producto de mart_mismo_producto se juntan las palabras de
todas sus descripciones, y un par (corta -> larga) cuenta cuando la larga empieza
con la corta. Lee el mart por la Storage Read API, que no consume la cuota de
consultas.

Solo propone: no escribe el diccionario. Los pares que ya estan en el, aceptados
o rechazados, no se vuelven a mostrar.

    api/venv/Scripts/python scripts/candidatos_abreviaturas.py
"""

import json
import os
import re
import sys
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "api"))

from mismo_producto import normalizar  # noqa: E402

DICCIONARIO = RAIZ / "api" / "datos" / "abreviaturas.json"
CREDENCIALES = RAIZ / "api" / "credenciales.json"

MINIMO_PRODUCTOS = 8
MINIMA_PROPORCION = 0.35
# La larga tiene al menos dos letras mas: con una sola es el plural ("galletita").
LETRAS_DE_MAS = 2

# Solo palabras de letras: los numeros y los tamanos ("500g") no se abrevian.
_PALABRA = re.compile(r"(?<![a-z0-9])[a-z]{2,}(?![a-z0-9])")


def palabras_de(texto: str) -> set[str]:
    return set(_PALABRA.findall(normalizar(texto)))


def candidatos(textos_por_producto, revisados=frozenset()) -> list[dict]:
    """textos_por_producto: el textos_busqueda de cada producto. Devuelve los
    pares sin revisar, de los que valen para mas productos a los que menos."""
    usan: Counter = Counter()
    juntas: Counter = Counter()
    for texto in textos_por_producto:
        palabras = palabras_de(texto)
        usan.update(palabras)
        # En orden alfabetico, las que empiezan con una palabra la siguen.
        ordenadas = sorted(palabras)
        for i, corta in enumerate(ordenadas):
            for larga in ordenadas[i + 1:]:
                if not larga.startswith(corta):
                    break
                # El plural ("panal", "panales") ya lo resuelve el buscador.
                if len(larga) >= len(corta) + LETRAS_DE_MAS and larga != f"{corta}es":
                    juntas[(corta, larga)] += 1
    filas = [
        {"corta": corta, "larga": larga, "productos": n, "usan_la_corta": usan[corta],
         "proporcion": round(n / usan[corta], 2)}
        for (corta, larga), n in juntas.items()
        if n >= MINIMO_PRODUCTOS and n / usan[corta] >= MINIMA_PROPORCION and (corta, larga) not in revisados
    ]
    filas.sort(key=lambda f: (-f["productos"], f["corta"], f["larga"]))
    return filas


def ya_revisados() -> set[tuple[str, str]]:
    if not DICCIONARIO.exists():
        return set()
    datos = json.loads(DICCIONARIO.read_text(encoding="utf-8"))
    aceptados = {(corta, larga) for corta, e in datos["abreviaturas"].items() for larga in e["completas"]}
    return aceptados | {(corta, larga) for corta, larga in datos.get("rechazados", [])}


def textos_del_mart() -> list[str]:
    """Un texto por producto, leido del mart sin consulta."""
    os.environ.setdefault("GOOGLE_APPLICATION_CREDENTIALS", str(CREDENCIALES))
    from google.cloud import bigquery, bigquery_storage

    cliente = bigquery.Client()
    tabla = cliente.get_table(f"{cliente.project}.dbt_precios.mart_mismo_producto")
    campos = [c for c in tabla.schema if c.name in ("id_producto", "textos_busqueda")]
    lotes = cliente.list_rows(tabla, selected_fields=campos).to_arrow_iterable(
        bqstorage_client=bigquery_storage.BigQueryReadClient())
    textos: dict = {}
    for lote in lotes:
        for fila in lote.to_pylist():
            textos[fila["id_producto"]] = fila["textos_busqueda"] or ""
    return list(textos.values())


def main() -> None:
    filas = candidatos(textos_del_mart(), ya_revisados())
    print(f"{len(filas)} candidatos sin revisar")
    print("corta\tlarga\tproductos\tusan_la_corta\tproporcion")
    for f in filas:
        print(f"{f['corta']}\t{f['larga']}\t{f['productos']}\t{f['usan_la_corta']}\t{f['proporcion']}")


if __name__ == "__main__":
    main()
