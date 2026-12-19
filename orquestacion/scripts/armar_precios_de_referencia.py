"""Precios promedio por kilo para el ayudante de Fitness (openspec ayudante-fitness).

Fuente: INDEC, "Precios al consumidor de una seleccion de alimentos" para el
Gran Buenos Aires, la planilla que se publica con el IPC de cada mes. Solo las
frutas, verduras y carnes que estan en las bases del ayudante y se venden por
kilo; nada de catalogos de cadenas. No usa BigQuery.

Quedan afuera el asado (con hueso y sin un dato firme de cuanto se tira), el
cuadril (la base solo tiene la colita) y la merluza (la base la tiene cocida,
como plato).

Uso, despues de que sale el IPC (mediados de mes):
    python orquestacion/scripts/armar_precios_de_referencia.py
(necesita xlrd). Con una ruta como argumento lee esa planilla ya bajada.
"""

import json
import sys
import urllib.request
from pathlib import Path

URL = "https://www.indec.gob.ar/ftp/cuadros/economia/sh_ipc_precios_promedio.xls"
SALIDA = Path(__file__).resolve().parents[2] / "api" / "datos" / "precios_de_referencia.json"
HOJA = "GBA"
FUENTE = "precio promedio INDEC"
REGION = "GBA"

# Nombre en la planilla -> clave de la base de frescos o de cortes. A mano: un parecido no alcanza.
ARTICULOS = {
    "manzana deliciosa": "manzana",
    "limón": "limon",
    "naranja": "naranja",
    "banana": "banana",
    "batata": "batata",
    "papa": "papa",
    "cebolla": "cebolla",
    "lechuga": "lechuga",
    "tomate redondo": "tomate",
    "zapallo anco": "zapallo-anco",
    "nalga": "vaca-nalga",
    "paleta": "vaca-paleta",
    "carne picada común": "vaca-picada-comun",
    "pollo entero": "pollo-entero-con-piel",
}
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]


def _anio(celda) -> int | None:
    if isinstance(celda, float):
        return int(celda)
    texto = str(celda).strip()
    return int(texto.split()[-1][:4]) if texto.startswith("Año") else None


def leer_hoja(filas: list) -> dict:
    """filas: las celdas de la hoja GBA. Toma el ultimo mes publicado.

    Falla (ValueError) si falta un articulo o cambia la unidad: es preferible no
    actualizar que publicar un precio mal leido.
    """
    cabecera = next(i for i, f in enumerate(filas) if str(f[0]).strip() == "Variedad")
    anios, meses = filas[cabecera], filas[cabecera + 1]
    columna = max(i for i, v in enumerate(meses) if str(v).strip().lower() in MESES)
    # El anio encabeza su primera columna, a veces como "Año 2022" y otras como numero (2023.0).
    anio = next(a for a in (_anio(v) for v in reversed(anios[: columna + 1])) if a)
    mes = MESES.index(str(meses[columna]).strip().lower()) + 1

    precios = {}
    for f in filas[cabecera + 2 :]:
        clave = ARTICULOS.get(str(f[0]).strip().lower())
        if clave is None:
            continue
        if str(f[1]).strip() != "kg":
            raise ValueError(f"{f[0]}: la unidad es {f[1]!r} y se esperaba kg")
        if not isinstance(f[columna], float) or f[columna] <= 0:
            raise ValueError(f"{f[0]}: sin precio en el ultimo mes")
        precios[clave] = round(f[columna], 2)
    faltan = sorted(set(ARTICULOS.values()) - set(precios))
    if faltan:
        raise ValueError(f"Faltan articulos en la planilla: {', '.join(faltan)}")
    return {"fuente": FUENTE, "region": REGION, "mes": f"{anio}-{mes:02d}", "precios": precios}


def main() -> None:
    import xlrd

    if len(sys.argv) > 1:
        libro = xlrd.open_workbook(sys.argv[1])
    else:
        with urllib.request.urlopen(URL, timeout=60) as respuesta:
            libro = xlrd.open_workbook(file_contents=respuesta.read())
    hoja = libro.sheet_by_name(HOJA)
    datos = leer_hoja([hoja.row_values(i) for i in range(hoja.nrows)])
    SALIDA.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    print(f"{SALIDA.name}: {len(datos['precios'])} precios de {datos['mes']}")


if __name__ == "__main__":
    main()
