"""
Carga a mano las categorias que Gemini puso mal (18-12-2026).

Las correcciones estan en correcciones_de_categoria.csv. Se AGREGAN filas a
sepa.producto_categoria, igual que hace categorizar.py: la tabla es de solo
agregado y stg_categorias se queda con la mas nueva de cada producto. Se ven en
el sitio despues de la corrida siguiente del pipeline. Es una carga, no una
consulta: no gasta cuota.

Sin --escribir solo muestra lo que cargaria.

    python corregir_categorias.py [--escribir]   (desde api/, con su venv)
"""

import csv
import sys
from datetime import datetime, timezone
from pathlib import Path

PROYECTO = "proyecto-precios-504221"
TABLA = f"{PROYECTO}.sepa.producto_categoria"
RUTA = Path(__file__).parent / "correcciones_de_categoria.csv"

# El rubro de las categorias que se usan aca; el test lo compara con categorizar.py.
RUBROS = {
    "Leche fluida": "Lacteos", "Cafe": "Infusiones y azucares", "Conservas": "Almacen",
    "Fideos": "Almacen", "Golosinas y chocolates": "Almacen",
    "Otros condimentos": "Condimentos", "Vinos y licores": "Bebidas",
}


def filas(ahora: str, ruta: Path = RUTA) -> list[dict]:
    with open(ruta, encoding="utf-8", newline="") as archivo:
        return [
            {"id_producto": f["id_producto"], "descripcion": f["descripcion"], "marca": f["marca"],
             "categoria": f["categoria"], "rubro": RUBROS[f["categoria"]], "categorizado_en": ahora}
            for f in csv.DictReader(archivo)
        ]


def main() -> None:
    nuevas = filas(datetime.now(timezone.utc).isoformat())
    for f in nuevas:
        print(f"{f['id_producto']}  {f['categoria']:<24} {f['descripcion']}")
    if "--escribir" not in sys.argv[1:]:
        print(f"\n{len(nuevas)} correcciones. No se escribio nada: repetir con --escribir.")
        return

    from google.cloud import bigquery

    cliente = bigquery.Client.from_service_account_json("credenciales.json")
    config = bigquery.LoadJobConfig(write_disposition=bigquery.WriteDisposition.WRITE_APPEND)
    # Con el esquema de la tabla, la carga no puede cambiarlo.
    config.schema = cliente.get_table(TABLA).schema
    cliente.load_table_from_json(nuevas, TABLA, job_config=config).result()
    print(f"\n{len(nuevas)} filas agregadas a {TABLA}.")


if __name__ == "__main__":
    main()
