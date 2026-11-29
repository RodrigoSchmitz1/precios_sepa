"""
Registra que commit aplico el dbt run que acaba de terminar bien.

Lo corre pipeline_diario.yml despues de dbt run, solo si dbt run termino bien.
Guarda GITHUB_SHA en la etiqueta commit_aplicado del dataset dbt_precios, y
hay_que_transformar.py la compara contra HEAD para saber si queda codigo de
dbt sin aplicar (ver su docstring: el caso del 27-11).

Si no puede escribir, avisa en el log y termina en 0. El codigo ya quedo
aplicado; el unico costo es que la corrida programada siguiente no encuentre
el registro nuevo y corra una vez de mas. Un workflow en rojo despues de
aplicar todo bien confundiria.

Escribir una etiqueta es metadata: no consume cuota.

    GITHUB_SHA=<sha> python registrar_commit_aplicado.py
    GITHUB_SHA=<sha> python registrar_commit_aplicado.py --simular   # no escribe
"""

import os
import sys

from google.cloud import bigquery

from hay_que_transformar import DATASET, ETIQUETA_COMMIT, SHA_VALIDO


def sha_a_registrar(entorno=os.environ):
    """El SHA de la corrida, o None si falta o no es un SHA completo."""
    sha = (entorno.get("GITHUB_SHA") or "").strip().lower()
    return sha if SHA_VALIDO.match(sha) else None


def main(argumentos=sys.argv[1:]):
    sha = sha_a_registrar()
    if sha is None:
        print("AVISO: GITHUB_SHA falta o no es un SHA de 40 caracteres; no se registra nada.")
        return 0
    if "--simular" in argumentos:
        print(f"Simulacion: escribiria {ETIQUETA_COMMIT}={sha} en {DATASET}.")
        return 0
    try:
        cliente = bigquery.Client.from_service_account_json(
            os.path.join(os.path.dirname(os.path.abspath(__file__)), "credenciales.json"))
        dataset = cliente.get_dataset(DATASET)
        etiquetas = dict(dataset.labels)
        etiquetas[ETIQUETA_COMMIT] = sha
        dataset.labels = etiquetas
        cliente.update_dataset(dataset, ["labels"])
    except Exception as error:  # cualquier falla: avisar y seguir (ver arriba)
        print(f"AVISO: no se pudo registrar el commit aplicado ({error}). "
              "La proxima corrida programada va a correr dbt de nuevo.")
        return 0
    print(f"Registrado: {ETIQUETA_COMMIT}={sha} en {DATASET}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
