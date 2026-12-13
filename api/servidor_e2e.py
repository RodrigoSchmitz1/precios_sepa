"""
La API de la suite de recorridos (openspec recorrido-completo-probado):

    uvicorn servidor_e2e:app

Es main.app con las consultas a BigQuery bloqueadas. Los marts se siguen
leyendo con la Storage Read API (no usa cuota); si un recorrido llega a un
endpoint que consulta, responde error y la suite falla nombrandolo, en vez de
gastar. Lo usa frontend/playwright.config.ts; produccion no lo importa.
"""

import os

if os.getenv("K_SERVICE"):
    raise RuntimeError("servidor_e2e es solo para pruebas locales")

import main


def _consulta_bloqueada(*_args, **_kwargs):
    raise RuntimeError("La suite de recorridos no permite consultas a BigQuery")


main.cliente_bq.query = _consulta_bloqueada
app = main.app
