"""
Tablas nutricionales de los productos argentinos de Open Food Facts (openspec
nutricion-por-peso).

Baja la exportacion completa que publica Open Food Facts (CSV comprimido, ~1,6 GB
el 15-12-2026), se queda con los productos argentinos y escribe
api/datos/nutricion.json. Se corre a mano, una vez por mes (nunca mas de una vez
por dia), como la carga de promos:

    python bajar_nutricion.py            # baja (10 a 20 minutos) y filtra
    python bajar_nutricion.py --forzar   # vuelve a bajar aunque ya se haya bajado hoy

La descarga queda en openfoodfacts/ (gitignored) y la del mes siguiente la pisa.
La busqueda de la API no sirve para esto: sin cuenta corta en la pagina 10.

Guarda todos los productos argentinos con calorias y proteinas, no solo los de
SEPA: cruzar y validar lo hace la API (api/nutricion.py), asi cambiar una regla
no obliga a bajar de nuevo. Licencia de los datos: ODbL, se cita la fuente.
"""

import argparse
import csv
import gzip
import json
import sys
from datetime import date
from pathlib import Path

import requests

AQUI = Path(__file__).resolve().parent
SALIDA = AQUI.parent.parent / "api" / "datos" / "nutricion.json"
DESCARGA = AQUI / "openfoodfacts" / "productos.csv.gz"

URL_EXPORTACION = "https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz"
TIMEOUT = 120
# Generico a proposito: no lleva datos de nadie.
HEADERS = {"User-Agent": "changuito-nutricion/1.0"}
PAIS = "en:argentina"

# Clave del archivo -> (columna de la exportacion, factor). El sodio llega en
# gramos y se guarda en miligramos: con un decimal en gramos, 40 mg quedaba en cero.
NUTRIENTES = {
    "kcal": ("energy-kcal_100g", 1),
    "proteinas": ("proteins_100g", 1),
    "hidratos": ("carbohydrates_100g", 1),
    "azucares": ("sugars_100g", 1),
    "grasas": ("fat_100g", 1),
    "saturadas": ("saturated-fat_100g", 1),
    "fibra": ("fiber_100g", 1),
    "sodio": ("sodium_100g", 1000),
}
COLUMNAS = {"code", "last_modified_t", "countries_tags", *(columna for columna, _ in NUTRIENTES.values())}


def descargar(sesion, destino: Path) -> None:
    """Baja la exportacion a un .part y recien completa la renombra: un corte no
    deja un archivo a medias con el nombre bueno."""
    destino.parent.mkdir(parents=True, exist_ok=True)
    parcial = destino.with_name(destino.name + ".part")
    with sesion.get(URL_EXPORTACION, headers=HEADERS, stream=True, timeout=TIMEOUT) as respuesta:
        respuesta.raise_for_status()
        total = int(respuesta.headers.get("Content-Length") or 0)
        bajado, aviso = 0, 0
        with parcial.open("wb") as archivo:
            for trozo in respuesta.iter_content(1 << 20):
                archivo.write(trozo)
                bajado += len(trozo)
                if bajado >= aviso:
                    print(f"  {bajado / 1e6:.0f} de {total / 1e6:.0f} MB")
                    aviso += 100 * 10**6
    if total and bajado != total:
        raise RuntimeError(f"La descarga llego cortada ({bajado} de {total} bytes)")
    parcial.replace(destino)


def leer_exportacion(ruta: Path):
    """Los productos argentinos de la exportacion (separada por tabulaciones y sin
    comillas), renglon por renglon: entera no entra en memoria."""
    csv.field_size_limit(10**8)
    with gzip.open(ruta, "rt", encoding="utf-8", errors="replace", newline="") as archivo:
        renglones = csv.reader(archivo, delimiter="\t", quoting=csv.QUOTE_NONE)
        cabecera = next(renglones)
        faltan = COLUMNAS - set(cabecera)
        if faltan:
            raise RuntimeError(f"La exportacion cambio: faltan las columnas {sorted(faltan)}")
        posiciones = {columna: cabecera.index(columna) for columna in COLUMNAS}
        pais = posiciones["countries_tags"]
        for renglon in renglones:
            if len(renglon) == len(cabecera) and PAIS in renglon[pais].split(","):
                yield {columna: renglon[i] for columna, i in posiciones.items()}


def _tabla(producto: dict) -> dict:
    tabla = {}
    for nombre, (columna, factor) in NUTRIENTES.items():
        try:
            valor = float(producto[columna])
        except (KeyError, TypeError, ValueError):
            continue
        # NaN e infinito no son JSON.
        if valor - valor != 0:
            continue
        tabla[nombre] = round(valor * factor, 1)
    return tabla


def armar_archivo(productos, fecha: str) -> dict:
    """Por codigo sin ceros a la izquierda; con uno repetido gana el mas reciente.

    Solo entran los que tienen calorias y proteinas: sin eso no hay tabla."""
    elegidos: dict[str, tuple[int, dict]] = {}
    for producto in productos:
        codigo = str(producto.get("code") or "").strip().lstrip("0")
        if not (codigo.isascii() and codigo.isdigit()):
            continue
        tabla = _tabla(producto)
        if "kcal" not in tabla or "proteinas" not in tabla:
            continue
        try:
            modificado = int(producto.get("last_modified_t") or 0)
        except ValueError:
            modificado = 0
        if codigo not in elegidos or modificado > elegidos[codigo][0]:
            elegidos[codigo] = (modificado, tabla)
    return {
        "fecha": fecha,
        "fuente": "Open Food Facts",
        "licencia": "ODbL",
        "productos": {codigo: elegidos[codigo][1] for codigo in sorted(elegidos)},
    }


def escribir(datos: dict, ruta: Path) -> None:
    # Un producto por renglon: el diff mensual se puede leer y pesa casi lo mismo.
    def compacto(valor) -> str:
        return json.dumps(valor, ensure_ascii=False, separators=(",", ":"))

    cabeza = "".join(f"{compacto(c)}:{compacto(v)},\n" for c, v in datos.items() if c != "productos")
    renglones = ",\n".join(f"{compacto(c)}:{compacto(t)}" for c, t in datos["productos"].items())
    ruta.write_text(f'{{\n{cabeza}"productos":{{\n{renglones}\n}}}}\n', encoding="utf-8", newline="\n")


def bajada_hoy(ruta: Path, hoy: date) -> bool:
    return ruta.exists() and date.fromtimestamp(ruta.stat().st_mtime) == hoy


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Baja las tablas nutricionales de Open Food Facts.")
    parser.add_argument("--forzar", action="store_true", help="volver a bajar aunque ya se haya bajado hoy")
    args = parser.parse_args(argv)
    hoy = date.today()
    try:
        if args.forzar or not bajada_hoy(DESCARGA, hoy):
            with requests.Session() as sesion:
                descargar(sesion, DESCARGA)
        else:
            print("Ya se bajo hoy: se usa esa descarga (--forzar para bajar de nuevo).")
        # La fecha de los datos es la de la descarga.
        fecha = date.fromtimestamp(DESCARGA.stat().st_mtime).isoformat()
        datos = armar_archivo(leer_exportacion(DESCARGA), fecha)
    except (RuntimeError, OSError, EOFError, StopIteration, requests.RequestException) as error:
        print(f"No se escribio nada: {error}")
        return 1
    if not datos["productos"]:
        print("No se escribio nada: la exportacion no trajo productos argentinos con tabla.")
        return 1
    escribir(datos, SALIDA)
    print(f"{len(datos['productos'])} productos, {SALIDA.stat().st_size / 1e6:.2f} MB en {SALIDA}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
