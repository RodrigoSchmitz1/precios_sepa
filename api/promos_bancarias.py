"""
Promos de bancos y billeteras en supermercados (openspec promos-bancarias).

SEPA no las trae. La fuente son las paginas de descuentos de cada cadena,
curadas a mano en datos/promos_bancarias.json (ver docs/promos-bancarias.md).
Aca se valida cada promo y se filtran las vigentes. Se lee una vez por
instancia: no consulta BigQuery ni a terceros.

Solo hechos y palabras propias: nada de textos legales copiados ni datos de
otros agregadores.
"""

from __future__ import annotations

import json
import os
import re
import threading
import time
from datetime import date, timedelta
from pathlib import Path

RUTA = Path(__file__).parent / "datos" / "promos_bancarias.json"

# Las cadenas como las nombra SEPA (y zona.cadenas en el frontend). Una promo
# que nombra otra cosa es un error de tipeo.
CADENAS_CONOCIDAS = {
    "Carrefour", "Market (Carrefour)", "Express (Carrefour)", "Maxi (Carrefour)",
    "Coto", "Dia", "Jumbo", "Disco", "Vea",
    "Changomas", "SuperChangomas", "HiperChangomas",
    "La Anonima", "Topsy (La Anonima)", "Bomba (La Anonima)",
    "Cooperativa Obrera", "Toledo", "Comodin", "Maxi Comodin",
    "La Agricola Regional", "Mariano Max", "Unicoop", "California",
}

DIAS = ("lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo")
MEDIOS = {"credito", "debito", "qr", "billetera", "prepaga"}
TIPOS = {"descuento", "reintegro"}
CANALES = {"sucursal", "online", "ambos"}
# Con mas dias que estos sin revisar, /health lo dice (openspec
# vigilar-promos-bancarias). Es un aviso para quien cura, no para el usuario.
DIAS_REVISION_VIEJA = 10
PERIODOS_TOPE = {"compra", "dia", "semana", "mes", None}
ACUMULA = {"si", "no", "no_se_sabe"}
OBLIGATORIOS = (
    "id", "cadenas", "entidad", "medio", "dias", "porcentaje", "tipo", "canal",
    "vigente_desde", "vigente_hasta", "fuente", "revisada",
)
_FECHA = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def _fecha(valor) -> date | None:
    if not isinstance(valor, str) or not _FECHA.match(valor):
        return None
    try:
        return date.fromisoformat(valor)
    except ValueError:
        return None


def errores_de_promo(promo: dict, hoy: date) -> list[str]:
    """Lo que esta mal en una promo, en palabras. Vacio si esta bien."""
    nombre = promo.get("id") or "(sin id)"
    errores = [f"{nombre}: falta {campo}" for campo in OBLIGATORIOS if promo.get(campo) in (None, "", [])]
    if errores:
        return errores
    desconocidas = [c for c in promo["cadenas"] if c not in CADENAS_CONOCIDAS]
    if desconocidas:
        errores.append(f"{nombre}: cadena desconocida {', '.join(desconocidas)}")
    if any(d not in DIAS for d in promo["dias"]):
        errores.append(f"{nombre}: dia invalido")
    if not isinstance(promo["porcentaje"], (int, float)) or not 1 <= promo["porcentaje"] <= 100:
        errores.append(f"{nombre}: el porcentaje tiene que estar entre 1 y 100")
    if promo["medio"] not in MEDIOS:
        errores.append(f"{nombre}: medio invalido")
    if promo["tipo"] not in TIPOS:
        errores.append(f"{nombre}: tipo invalido")
    if promo["canal"] not in CANALES:
        errores.append(f"{nombre}: canal invalido")
    if promo.get("tope_periodo") not in PERIODOS_TOPE:
        errores.append(f"{nombre}: periodo de tope invalido")
    if promo.get("tope") is not None and (not isinstance(promo["tope"], (int, float)) or promo["tope"] <= 0):
        errores.append(f"{nombre}: el tope tiene que ser un monto positivo")
    plazo = promo.get("acreditacion_dias")
    if plazo is not None and not (
        isinstance(plazo, list)
        and len(plazo) == 2
        and all(isinstance(d, int) and not isinstance(d, bool) and 0 <= d <= 120 for d in plazo)
        and plazo[0] <= plazo[1]
    ):
        errores.append(f"{nombre}: acreditacion_dias tiene que ser [minimo, maximo] en dias, de 0 a 120")
    if promo.get("acumula", "no_se_sabe") not in ACUMULA:
        errores.append(f"{nombre}: acumula tiene que ser si, no o no_se_sabe")
    desde, hasta, revisada = _fecha(promo["vigente_desde"]), _fecha(promo["vigente_hasta"]), _fecha(promo["revisada"])
    if not desde or not hasta or not revisada:
        errores.append(f"{nombre}: fecha invalida (AAAA-MM-DD)")
    else:
        if hasta < desde:
            errores.append(f"{nombre}: la vigencia termina antes de empezar")
        if revisada > hoy:
            errores.append(f"{nombre}: la fecha de revision es posterior a hoy")
    if not str(promo["fuente"]).startswith("https://"):
        errores.append(f"{nombre}: la fuente tiene que ser una URL https")
    return errores


def errores_del_archivo(promos: list[dict], hoy: date) -> list[str]:
    errores = [e for p in promos for e in errores_de_promo(p, hoy)]
    ids = [p.get("id") for p in promos]
    repetidos = sorted({i for i in ids if ids.count(i) > 1 and i})
    errores += [f"{i}: id repetido" for i in repetidos]
    return errores


def leer(ruta: Path = RUTA) -> list[dict]:
    with open(ruta, encoding="utf-8") as archivo:
        datos = json.load(archivo)
    return datos.get("promos", [])


# Las fechas en que cada fuente se confirmo igual (openspec
# vigilar-promos-bancarias). Las escribe el vigilante en Firestore, asi la
# revision avanza sin desplegar. Apagado sin PROMOS_CONFIRMADAS=1.
TTL_CONFIRMADAS_SEGUNDOS = 900
ESPERA_CONFIRMADAS_SEGUNDOS = 2
_confirmadas: dict = {"fuentes": {}, "pedido": None}
_candado_confirmadas = threading.Lock()


def _pedir_confirmadas() -> dict:
    import almacen
    import cuenta

    documento = almacen.AlmacenFirestore(cuenta.PROYECTO, cuenta._credenciales()).get("estado", "promos_confirmadas")
    return (documento or {}).get("fuentes", {})


def _refrescar_confirmadas() -> None:
    try:
        _confirmadas["fuentes"] = _pedir_confirmadas()
    except Exception as error:  # sin esto se muestran las fechas del archivo
        print(f"promos: no se pudieron leer las confirmadas: {error}", flush=True)


def confirmadas() -> dict:
    """{url de la fuente: "AAAA-MM-DD"}. Se vuelve a pedir cada 15 minutos y
    nunca demora un pedido mas de 2 segundos ni lo rompe."""
    if os.getenv("PROMOS_CONFIRMADAS") != "1":
        return {}
    with _candado_confirmadas:
        ultimo = _confirmadas["pedido"]
        if ultimo is None or time.monotonic() - ultimo >= TTL_CONFIRMADAS_SEGUNDOS:
            _confirmadas["pedido"] = time.monotonic()
            hilo = threading.Thread(target=_refrescar_confirmadas, daemon=True)
            hilo.start()
            hilo.join(ESPERA_CONFIRMADAS_SEGUNDOS)
    return _confirmadas["fuentes"]


def _revisada(promo: dict, fechas: dict, hoy: date) -> str:
    """La del archivo o la confirmacion posterior de su fuente."""
    confirmada = _fecha(fechas.get(promo.get("fuente")))
    if confirmada and confirmada <= hoy:
        return max(promo["revisada"], confirmada.isoformat())
    return promo["revisada"]


def con_revision(promos: list[dict], fechas: dict, hoy: date) -> list[dict]:
    """Las promos con la revision confirmada, este o no vigente cada una."""
    return [
        {**p, "acumula": p.get("acumula", "no_se_sabe"), "revisada": _revisada(p, fechas, hoy)}
        for p in promos
    ]


# La linea del aviso elige entre los proximos dias (openspec
# aviso-de-promo-bancaria): la ventana puede terminar a 13 dias de hoy.
DIAS_PROXIMAS = 13


def vigentes(promos: list[dict], hoy: date, fechas: dict | None = None) -> dict:
    """Las promos vigentes hoy, la revision mas vieja entre ellas y hace cuantos
    dias fue. hoy es la fecha de la Argentina."""
    hoy_texto = hoy.isoformat()
    todas = con_revision(promos, fechas or {}, hoy)
    lista = [p for p in todas if p["vigente_desde"] <= hoy_texto <= p["vigente_hasta"]]
    hasta = (hoy + timedelta(days=DIAS_PROXIMAS)).isoformat()
    revisadas_hasta = min((p["revisada"] for p in lista), default=None)
    dias = (hoy - date.fromisoformat(revisadas_hasta)).days if revisadas_hasta else None
    return {
        "promos": lista,
        # Las que todavia no empezaron: aparte, para que nadie las muestre como de hoy.
        "proximas": [p for p in todas if hoy_texto < p["vigente_desde"] <= hasta],
        "revisadas_hasta": revisadas_hasta,
        "dias_desde_revision": dias,
        "revision_vieja": dias is not None and dias > DIAS_REVISION_VIEJA,
    }
