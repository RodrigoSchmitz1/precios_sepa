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


# El aviso de promo bancaria con un servicio de avisos simulado (e2e/avisos.spec.ts):
# nada sale a la red, las promos son fijas y la identidad de la tarea es de mentira.
def _simular_avisos() -> None:
    from datetime import timedelta

    import avisos_promos
    import cuenta

    enviados: list[dict] = []

    def promos() -> list[dict]:
        hoy = avisos_promos.ahora().date()
        base = {
            "entidad": "MODO", "dias": list(avisos_promos.DIAS), "tipo": "reintegro", "medio": "qr", "canal": "sucursal",
            "segmento": None, "rubros": None, "tope": 5000, "tope_periodo": "semana", "compra_minima": None, "acumula": "si",
            "vigente_desde": (hoy - timedelta(days=1)).isoformat(), "vigente_hasta": (hoy + timedelta(days=60)).isoformat(),
            "fuente": "https://www.modo.com.ar/promos", "revisada": hoy.isoformat(),
        }
        return [
            {**base, "id": "e2e-dia", "cadenas": ["Dia"], "porcentaje": 25},
            {**base, "id": "e2e-carrefour", "cadenas": ["Carrefour"], "porcentaje": 15},
        ]

    def enviar(suscripcion: dict, datos: str, ttl: int) -> int:
        enviados.append({"direccion": suscripcion["endpoint"], "datos": datos, "ttl": ttl})
        return 201

    def verificar(token: str) -> dict:
        if token != "tarea-de-prueba":
            raise ValueError("token ajeno")
        return {"email": os.environ["AVISOS_IDENTIDAD"], "email_verified": True}

    avisos_promos._promos = promos
    avisos_promos.enviador = enviar
    avisos_promos.verificador = verificar

    @main.api.get("/e2e/avisos/promos")
    def e2e_promos():
        return {"promos": promos(), "proximas": [], "revisadas_hasta": None}

    @main.api.get("/e2e/avisos/enviados")
    def e2e_enviados():
        return enviados

    @main.api.get("/e2e/avisos/guardado")
    def e2e_guardado(direccion: str):
        return {"guardado": cuenta.obtener_almacen().get(avisos_promos.COLECCION, avisos_promos._id(direccion))}


if os.getenv("AVISOS_PROMOS"):
    _simular_avisos()
