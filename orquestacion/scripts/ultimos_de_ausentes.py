"""
El ultimo archivo de un super que falta (openspec ultimo-precio-de-un-super-ausente).

Cuando una cadena pasa el tope de arrastre, sus precios ya no estan en BigQuery:
int_precio_producto_cadena guarda 14 dias y el crudo 3. El ZIP de ese dia si
esta, en la carpeta de respaldo. Este script toma de ahi las filas de esa cadena
y las sube una sola vez a sepa.productos_de_ausentes, con un trabajo de carga:
no gasta cuota. Los modelos ultimos_precios_de_ausentes y
ultimas_promos_de_ausentes hacen el resto.

Quien falta sale de historico_cadenas_ausentes (lo escribe dbt). Saber que ya
esta cargado sale de la propia tabla, porque la ingesta corre en dos PC. Las dos
lecturas son list_rows, que tampoco gasta cuota.

    python ultimos_de_ausentes.py             # carga lo que falte
    python ultimos_de_ausentes.py --simular   # dice que cargaria, sin escribir
"""

import argparse
import csv
import gzip
import io
import os
import sys
import tempfile
import zipfile
from datetime import date
from pathlib import Path

from google.cloud import bigquery
from google.cloud.exceptions import NotFound

from cargar_datos import COLUMNAS_OBLIGATORIAS, COLUMNAS_PRODUCTOS, CREDENCIALES, PROYECTO
from descargar_sepa import CARPETA_RESPALDO

TABLA = f"{PROYECTO}.sepa.productos_de_ausentes"
TABLA_AUSENTES = f"{PROYECTO}.dbt_precios.historico_cadenas_ausentes"
SEED_CADENAS = Path(__file__).resolve().parents[2] / "seeds" / "mapeo_cadenas.csv"
COLUMNAS = COLUMNAS_PRODUCTOS + ["cadena", "fecha_datos"]

# Codigo de salida cuando se cargo algo: ingesta_backfill dispara dbt.
SALIDA_CARGO = 10


def esquema():
    return [bigquery.SchemaField(c, "DATE" if c == "fecha_datos" else "STRING") for c in COLUMNAS]


def ausentes_actuales(filas):
    """[(cadena, ultimo_precio)] de las ausentes que confirmo la ultima corrida de dbt."""
    filas = [dict(f) for f in filas]
    if not filas:
        return []
    ultima = max(f["fecha_datos"] for f in filas)
    return sorted((f["cadena"], f["ultimo_precio"]) for f in filas if f["fecha_datos"] == ultima)


def banderas_de(cadena, seed=SEED_CADENAS):
    """{id_comercio: {id_bandera}} de una cadena de SEPA, segun el seed."""
    banderas = {}
    with open(seed, encoding="utf-8-sig", newline="") as f:
        for fila in csv.DictReader(f):
            if fila["nombre_comercial"] == cadena and fila["origen"] == "sepa":
                banderas.setdefault(fila["id_comercio"], set()).add(fila["id_bandera"])
    return banderas


def escribir_csv(ruta_zip, cadena, fecha, banderas, destino):
    """Las filas de la cadena que trae el ZIP del dia, comprimidas y con las
    columnas de la tabla. Devuelve cuantas escribio."""
    csv.field_size_limit(10 * 1024 * 1024)
    escritas = 0
    with zipfile.ZipFile(ruta_zip) as principal, gzip.open(destino, "wt", encoding="utf-8", newline="",
                                                           compresslevel=1) as salida:
        escritor = csv.writer(salida, delimiter="|", lineterminator="\n")
        escritor.writerow(COLUMNAS)
        for nombre in principal.namelist():
            comercio = next((c for c in banderas if f"comercio-sepa-{c}_" in nombre), None)
            if comercio is None:
                continue
            with zipfile.ZipFile(io.BytesIO(principal.read(nombre))) as interno:
                productos = [n for n in interno.namelist() if n.lower().endswith("productos.csv")]
                if not productos:
                    continue
                with interno.open(productos[0]) as crudo:
                    lector = csv.reader(io.TextIOWrapper(crudo, encoding="utf-8-sig", errors="replace", newline=""),
                                        delimiter="|")
                    encabezado = [c.replace("\ufeff", "").strip().lower() for c in next(lector)]
                    posicion = {c: i for i, c in enumerate(encabezado)}
                    faltan = sorted(COLUMNAS_OBLIGATORIAS - posicion.keys())
                    if faltan or "id_bandera" not in posicion:
                        print(f"  ATENCION: {nombre} no trae {faltan or ['id_bandera']}: se saltea")
                        continue
                    for fila in lector:
                        # Una fila corta o larga (la de metadata del final, un renglon roto) no entra.
                        if len(fila) != len(encabezado) or fila[posicion["id_bandera"]] not in banderas[comercio]:
                            continue
                        escritor.writerow([fila[posicion[c]] if c in posicion else "" for c in COLUMNAS_PRODUCTOS]
                                          + [cadena, fecha.isoformat()])
                        escritas += 1
    return escritas


def ya_cargadas(cliente):
    """{(cadena, fecha)} que ya estan en la tabla. Sin tabla, ninguna."""
    campos = [c for c in esquema() if c.name in ("cadena", "fecha_datos")]
    try:
        return {(f["cadena"], f["fecha_datos"]) for f in cliente.list_rows(TABLA, selected_fields=campos)}
    except NotFound:
        return set()


def cargar(cliente, ruta):
    config = bigquery.LoadJobConfig(
        source_format=bigquery.SourceFormat.CSV,
        field_delimiter="|",
        skip_leading_rows=1,
        autodetect=False,
        write_disposition=bigquery.WriteDisposition.WRITE_APPEND,
        encoding="UTF-8",
        max_bad_records=1000,
        schema=esquema(),
    )
    with open(ruta, "rb") as f:
        trabajo = cliente.load_table_from_file(f, TABLA, job_config=config)
        trabajo.result()
    # El dataset puede tener vencimiento por defecto: esta tabla no vence.
    tabla = cliente.get_table(TABLA)
    if tabla.expires is not None:
        tabla.expires = None
        cliente.update_table(tabla, ["expires"])
    return trabajo.output_rows


def procesar(cliente, carpeta=CARPETA_RESPALDO, seed=SEED_CADENAS, simular=False):
    """Carga lo que falte. Devuelve las (cadena, fecha) cargadas."""
    try:
        ausentes = ausentes_actuales(cliente.list_rows(TABLA_AUSENTES))
    except NotFound:
        return []
    if not ausentes:
        print("Ningun super ausente.")
        return []
    cargadas, hechas = ya_cargadas(cliente), []
    for cadena, fecha in ausentes:
        if (cadena, fecha) in cargadas:
            print(f"{cadena}: su archivo del {fecha} ya esta cargado.")
            continue
        banderas = banderas_de(cadena, seed)
        ruta_zip = Path(carpeta) / f"sepa_{fecha.isoformat()}.zip"
        if not banderas or not ruta_zip.exists():
            motivo = "no esta en seeds/mapeo_cadenas.csv" if not banderas else f"no esta {ruta_zip}"
            print(f"ATENCION: sin los ultimos precios de {cadena} ({fecha}): {motivo}.")
            continue
        descriptor, temporal = tempfile.mkstemp(suffix=".csv.gz")
        os.close(descriptor)
        try:
            filas = escribir_csv(ruta_zip, cadena, fecha, banderas, temporal)
            if not filas:
                print(f"ATENCION: el ZIP del {fecha} no trae filas de {cadena}.")
                continue
            tamano = os.path.getsize(temporal) / 1024**2
            print(f"{cadena}: {filas:,} filas del {fecha} ({tamano:.0f} MB comprimido).")
            if simular:
                continue
            print(f"  -> cargadas {cargar(cliente, temporal):,} filas en {TABLA}")
            hechas.append((cadena, fecha))
        finally:
            os.remove(temporal)
    return hechas


def main(argv=None):
    parser = argparse.ArgumentParser(description="Sube el ultimo archivo de los super que faltan.")
    parser.add_argument("--simular", action="store_true", help="Decir que cargaria, sin escribir")
    args = parser.parse_args(argv)
    cliente = bigquery.Client.from_service_account_json(CREDENCIALES)
    return SALIDA_CARGO if procesar(cliente, simular=args.simular) else 0


if __name__ == "__main__":
    sys.exit(main())
