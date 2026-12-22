"""Puntos de Changuito (openspec puntos-changuito).

Un saldo de puntos por persona con cuenta. Suman solo los tickets de super
confirmados: 1 punto por cada PESOS_POR_PUNTO gastados en una marca, y quien
invita suma PUNTOS_INVITADA cuando la persona invitada confirma su primer
ticket. No hay canje, vencimiento, rachas ni niveles.

- Todo va detras de PUNTOS_ACTIVOS=1 (apagado por defecto, hasta que un abogado
  revise los terminos). Apagado, cada ruta responde vacio y no escribe nada.
- La marca y el producto salen del indice de Mismo producto, en memoria: el
  cliente solo manda id_producto e importe. Nada consulta BigQuery.
- Cada ticket suma una sola vez, identificado por un resumen irreversible de
  CUIT + comprobante (y otro del CAE). No se guarda ni el CUIT ni el comprobante.
- Las constantes viven aca; el frontend las recibe de /puntos/estado.
"""

from __future__ import annotations

import hashlib
import logging
import math
import os
import re
import unicodedata
from datetime import date, datetime, timedelta
from typing import Callable
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Body, Depends

import cuenta as c
from cuenta import Persona, falla, persona_actual

log = logging.getLogger("puntos")
router = APIRouter()

# ---------------------------------------------------------------------------
# Las constantes, en un solo lugar
# ---------------------------------------------------------------------------
# El nombre sigue abierto ("puntos Changuito", "changos" o "monedas"): se cambia
# aca y todo texto lo toma de este bloque.
NOMBRE_PUNTOS = {"singular": "punto Changuito", "plural": "puntos Changuito"}
PESOS_POR_PUNTO = 1_000
PUNTOS_INVITADA = 20
DIAS_MAXIMOS_TICKET = 30
# Hasta esa fecha ("AAAA-MM-DD") los socios fundadores suman el doble. Sin fecha,
# sigue abierto. Es la misma de frontend/src/utils/tuMes.ts (un test las compara).
FECHA_CIERRE_FUNDADORES: str | None = None
MULTIPLICADOR_FUNDADOR = 2
MAXIMO_MOVIMIENTOS = 200
# Un ticket de super por encima de esto es un error de lectura o un abuso, no una compra (no es un tope diario).
MAXIMO_TOTAL_TICKET = 5_000_000


def texto_del_canje() -> str:
    return "Los puntos no tienen valor en dinero; el canje se habilita cuando sumemos marcas."


def constantes_para_la_pagina() -> dict:
    return {
        "nombre": NOMBRE_PUNTOS,
        "pesos_por_punto": PESOS_POR_PUNTO,
        "puntos_invitada": PUNTOS_INVITADA,
        "texto_del_canje": texto_del_canje(),
    }


def activos() -> bool:
    return os.getenv("PUNTOS_ACTIVOS") == "1"


_ARGENTINA = ZoneInfo("America/Argentina/Buenos_Aires")


def hoy() -> date:
    return datetime.now(_ARGENTINA).date()


# El indice de Mismo producto: lo pone main.py (una funcion que lo devuelve).
proveedor_indice: Callable[[], dict] = lambda: {}


# ---------------------------------------------------------------------------
# Reglas puras
# ---------------------------------------------------------------------------
_GENERICAS = {"SIN MARCA", "S/M", "S/D", "SM", "GENERICO", "GENERICA", "NULL", "NONE", "MARCA PROPIA", "OTROS", "OTRAS", "VARIOS", "VARIAS"}
# La razon social (S.A., S.R.L., S.A.C.I.F.I.A., LTDA...) no es parte de la marca, vaya donde vaya:
# "MOLINO CAÑUELAS S.A.C.I.F.I.A. ACEITES" y "MOLINO CAÑUELAS S.A.C.I.F.I.A." son MOLINO CAÑUELAS.
# Se corta desde la primera sociedad en adelante (nunca antes de la primera palabra).
_SOCIEDAD = re.compile(
    r" (?:S A S|S A U|S A I C|S A C I|S R L|S A|SRL|SAS|SAU|SCA|SA|SAIC|SACI|SACIF|SACIFI|SACIFIA|SACIFA|SAAI|SAI|IYCSA|LTDA|INC)(?: |$).*"
)
_SIGLA_CON_PUNTOS = re.compile(r"\b([A-Z])\.(?=[A-Z]\b)")


def normalizar_marca(marca) -> str | None:
    """Mayusculas, sin tildes, puntuacion ni sufijos de sociedad ("COLA-CO", "Cola Co S.A." -> "COLA CO").
    None si no hay una marca de verdad (sin marca, marca propia, otros)."""
    if not isinstance(marca, str):
        return None
    texto = unicodedata.normalize("NFD", marca)
    texto = "".join(ch for ch in texto if unicodedata.category(ch) != "Mn").upper()
    # "S.A.C.I.F.I.A." -> "SACIFIA." antes de tirar la puntuacion, para que no queden letras sueltas.
    for _ in range(3):
        texto = _SIGLA_CON_PUNTOS.sub(r"\1", texto)
    texto = re.sub(r"[^A-Z0-9/]+", " ", texto.replace("&", " Y ")).strip()
    if texto in _GENERICAS:
        return None
    texto = _SOCIEDAD.sub("", texto).strip()
    if len(texto) < 2 or texto in _GENERICAS:
        return None
    return texto[:60]


def id_de_marca(marca: str) -> str:
    """Un id de documento seguro: la marca sin simbolos y un sufijo contra choques."""
    base = re.sub(r"[^A-Z0-9]+", "_", marca).strip("_")[:40] or "M"
    return f"{base}_{hashlib.sha1(marca.encode()).hexdigest()[:6]}"


def _resumen(texto: str) -> str:
    return hashlib.sha256(texto.encode()).hexdigest()


def _comprobante_canonico(comprobante: str) -> str:
    """Punto de venta y numero como enteros: "0001-00000001", "000100000001" y "1-1" son el mismo."""
    texto = re.sub(r"^[A-Z]\s*(?=\d)", "", comprobante.strip().upper())  # la letra del tipo de comprobante (A, B, C)
    partes = re.fullmatch(r"(\d+)\s*[-\s]\s*(\d+)", texto)
    if partes:
        return f"{int(partes.group(1))}-{int(partes.group(2))}"
    digitos = re.sub(r"\D", "", texto)
    if texto == digitos and len(digitos) >= 9:
        return f"{int(digitos[:-8])}-{int(digitos[-8:])}"
    return re.sub(r"\s+", "", texto)


def clave_ticket(cuit: str, comprobante: str) -> str:
    cuit = re.sub(r"\D", "", cuit)
    return _resumen(f"t|{cuit}|{_comprobante_canonico(comprobante)}")


def clave_cae(cae: str) -> str:
    return _resumen(f"c|{cae}")


def _fecha(valor) -> date | None:
    if not isinstance(valor, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", valor):
        return None
    try:
        return date.fromisoformat(valor)
    except ValueError:
        return None


def _cuit_valido(cuit: str) -> bool:
    """11 digitos con el digito verificador de ARCA (modulo 11)."""
    if not re.fullmatch(r"\d{11}", cuit):
        return False
    suma = sum(int(d) * p for d, p in zip(cuit[:10], (5, 4, 3, 2, 7, 6, 5, 4, 3, 2)))
    verificador = 11 - suma % 11
    verificador = {11: 0, 10: 9}.get(verificador, verificador)
    return verificador == int(cuit[10])


def validar_ticket(datos: dict, hoy_: date) -> str | None:
    """None si el ticket puede sumar; si no, el motivo ("sin_comprobante", "cae_invalido", ...)."""
    cuit = re.sub(r"\D", "", str(datos.get("cuit") or ""))
    comprobante = str(datos.get("comprobante") or "").strip()
    if not _cuit_valido(cuit) or not comprobante or len(comprobante) > 40 or not re.fullmatch(r"[0-9A-Za-z\- ]+", comprobante):
        return "sin_comprobante"
    total = datos.get("total")
    if isinstance(total, bool) or not isinstance(total, (int, float)) or not math.isfinite(total) or total <= 0:
        return "sin_total"
    if total > MAXIMO_TOTAL_TICKET:
        return "total_inusual"
    cae = str(datos.get("cae") or "")
    if not re.fullmatch(r"\d{14}", cae) or len(set(cae)) <= 2:
        return "cae_invalido"
    fecha = _fecha(datos.get("fecha"))
    if fecha is None:
        return "sin_fecha"
    if fecha > hoy_:
        return "fecha_futura"
    if (hoy_ - fecha).days > DIAS_MAXIMOS_TICKET:
        return "ticket_viejo"
    vto = _fecha(datos.get("cae_vencimiento"))
    if vto is not None and vto < fecha:
        return "cae_invalido"
    return None


def agrupar_por_marca(lineas, indice: dict, total, descuentos=0) -> dict[str, dict]:
    """{marca: {"nombre", "productos": {id_producto: {"nombre", "pesos"}}}} con lo que
    el indice conoce. Lo que no tiene producto o marca no suma. Las lineas van antes
    de descuentos y el total despues: si los importes pasan del total mas los
    descuentos (y un 5% por redondeos), el ticket no cierra y no suma nada."""
    marcas: dict[str, dict] = {}
    suma = 0.0
    for linea in lineas if isinstance(lineas, list) else []:
        if not isinstance(linea, dict):
            continue
        importe = linea.get("importe")
        id_producto = linea.get("id_producto")
        if isinstance(importe, bool) or not isinstance(importe, (int, float)) or not math.isfinite(importe) or importe <= 0 or not isinstance(id_producto, str):
            continue
        suma += importe
        producto = indice.get(id_producto)
        marca = normalizar_marca(producto.get("marca")) if producto else None
        if not marca:
            continue
        m = marcas.setdefault(marca, {"nombre": marca, "productos": {}})
        p = m["productos"].setdefault(id_producto, {"nombre": str(producto.get("descripcion") or "")[:80], "pesos": 0.0})
        p["pesos"] = round(p["pesos"] + float(importe), 2)
    desc = descuentos if isinstance(descuentos, (int, float)) and not isinstance(descuentos, bool) else 0
    if not math.isfinite(desc):
        return {}
    desc = max(desc, 0)
    total_valido = isinstance(total, (int, float)) and not isinstance(total, bool) and math.isfinite(total) and total > 0
    if total_valido and (desc > total or suma > (total + desc) * 1.05):
        return {}
    if not total_valido and total is not None:
        return {}  # un total que no es un numero finito no se puede cruzar con nada
    return marcas


def puntos_base(pesos_antes: float, pesos_ahora: float) -> int:
    """Los puntos nuevos: el resto de pesos no se pierde, queda acumulado."""
    return int(pesos_ahora // PESOS_POR_PUNTO) - int(pesos_antes // PESOS_POR_PUNTO)


def es_fundador_a_la_fecha(es_fundador: bool, hoy_: date, cierre: str | None = None) -> bool:
    """Doble antes de la fecha de cierre, como el cartel y el distintivo; sin fecha, sigue abierto."""
    cierre = FECHA_CIERRE_FUNDADORES if cierre is None else cierre
    return es_fundador and (cierre is None or hoy_.isoformat() < cierre)


def _es_fundador(cuenta: dict | None, hoy_: date) -> bool:
    """Lo decide el servidor con su propia cuenta, no con un registro que sube el telefono:
    quien se hizo la cuenta antes del cierre es socio fundador."""
    if not cuenta or cuenta.get("borrando"):
        return False
    if FECHA_CIERRE_FUNDADORES is None:
        return True
    if not cuenta.get("creado"):
        return False  # sin fecha de alta no se puede probar que es anterior al cierre
    creada = datetime.fromtimestamp(int(cuenta["creado"]) / 1000, _ARGENTINA).date().isoformat()
    return creada < FECHA_CIERRE_FUNDADORES and es_fundador_a_la_fecha(True, hoy_)


# ---------------------------------------------------------------------------
# El libro
# ---------------------------------------------------------------------------
_MENSAJES = {
    "sin_comprobante": "Este ticket no trae CUIT y comprobante legibles, así que no suma puntos.",
    "cae_invalido": "No pudimos leer bien el CAE de este ticket, así que no suma puntos.",
    "sin_fecha": "No pudimos leer la fecha de este ticket, así que no suma puntos.",
    "fecha_futura": "La fecha de este ticket es posterior a hoy, así que no suma puntos.",
    "sin_total": "No pudimos leer el total de este ticket, así que no suma puntos.",
    "total_inusual": "El total de este ticket es demasiado alto para sumar puntos. Si es correcto, escribinos.",
    "importes_no_cierran": "Los importes de los productos no coinciden con el total del ticket, así que no suma puntos.",
    "repetido": "Este ticket ya sumó puntos.",
    "sin_marcas": "Ningún producto de este ticket tiene una marca conocida, así que no suma puntos.",
}


def mensaje_de(motivo: str) -> str:
    """El texto de por que no sumo. Los valores salen de las constantes, no se repiten a mano."""
    if motivo == "ticket_viejo":
        return f"Los tickets de más de {DIAS_MAXIMOS_TICKET} días no suman puntos."
    if motivo == "sin_pesos":
        pesos = f"{PESOS_POR_PUNTO:,}".replace(",", ".")
        return f"Este ticket no llegó a $ {pesos} en una misma marca, así que todavía no suma. Lo gastado queda acumulado."
    return _MENSAJES[motivo]


_PERSONAL = c.espacio_personal


def _ruta_marcas(uid: str) -> str:
    return f"puntos/{uid}/marcas"


def sumar_ticket(al, uid: str, datos: dict, indice: dict, hoy_: date | None = None, ahora_ms: int | None = None) -> dict:
    """Valida y suma un ticket confirmado. Devuelve {"suma": bool, "puntos": n, ...}.
    Nunca falla por un ticket que no sirve: dice el motivo."""
    hoy_ = hoy_ or hoy()
    ahora_ms = ahora_ms or c.ahora_ms()
    motivo = validar_ticket(datos, hoy_)
    if motivo:
        return {"suma": False, "puntos": 0, "motivo": motivo, "mensaje": mensaje_de(motivo)}
    marcas = agrupar_por_marca(datos.get("lineas"), indice, datos.get("total"), datos.get("descuentos"))
    if not marcas:
        # Sin marcas conocidas, o con importes que no cierran con el total: se dice cual de las dos.
        sin_tope = agrupar_por_marca(datos.get("lineas"), indice, None)
        motivo = "importes_no_cierran" if sin_tope else "sin_marcas"
        return {"suma": False, "puntos": 0, "motivo": motivo, "mensaje": mensaje_de(motivo)}

    k_ticket = clave_ticket(datos["cuit"], datos["comprobante"])
    k_cae = clave_cae(datos["cae"])
    # Todo lo que no cambia con la transaccion se lee antes: la cuenta (de ahi sale si es fundadora)
    # y la invitacion que uso esta persona, la mas vieja si usó más de una.
    fundador = _es_fundador(al.get("cuentas", uid), hoy_)
    invitaciones = sorted(al.query("invitaciones", ("usada_por", "==", uid)), key=lambda f: (f[1].get("usada_en") or 0, f[0]))
    id_inv = invitaciones[0][0] if invitaciones else None
    fundador_invitante = _es_fundador(al.get("cuentas", invitaciones[0][1].get("creada_por")), hoy_) if invitaciones and invitaciones[0][1].get("creada_por") else False

    def correr(t):
        if t.get("tickets_contados", k_ticket) or t.get("tickets_contados", k_cae):
            return {"suma": False, "puntos": 0, "motivo": "repetido", "mensaje": mensaje_de("repetido")}
        libro = t.get("puntos", uid) or {"saldo": 0, "tickets": 0, "movimientos": [], "creado": ahora_ms}
        previas = {m: t.get(_ruta_marcas(uid), id_de_marca(m)) for m in marcas}
        inv = t.get("invitaciones", id_inv) if id_inv else None
        if inv and inv.get("usada_por") != uid:
            inv = None
        cuenta_t = t.get("cuentas", uid) if inv else None
        inviter_libro = None
        if inv and inv.get("creada_por") and inv["creada_por"] != uid and not inv.get("puntos_pagados"):
            inviter_libro = t.get("puntos", inv["creada_por"]) or {"saldo": 0, "tickets": 0, "movimientos": [], "creado": ahora_ms}

        multiplicador = MULTIPLICADOR_FUNDADOR if fundador else 1
        detalle, total_base = [], 0
        nuevas = {}
        for marca, info in marcas.items():
            doc = previas[marca] or {"nombre": marca, "pesos": 0.0, "base": 0, "puntos": 0, "productos": {}, "tickets": 0}
            pesos_antes = float(doc["pesos"])
            ganados = sum(p["pesos"] for p in info["productos"].values())
            doc["pesos"] = round(pesos_antes + ganados, 2)
            base = puntos_base(pesos_antes, doc["pesos"])
            doc["base"] += base
            doc["puntos"] += base * multiplicador
            doc["tickets"] += 1
            for id_p, p in info["productos"].items():
                prev = doc["productos"].get(id_p) or {"nombre": p["nombre"], "pesos": 0.0, "tickets": 0}
                prev["pesos"] = round(prev["pesos"] + p["pesos"], 2)
                prev["tickets"] += 1
                doc["productos"][id_p] = prev
            nuevas[marca] = doc
            total_base += base
            if base:
                detalle.append({"marca": marca, "puntos": base * multiplicador})
        puntos = total_base * multiplicador

        libro["tickets"] += 1
        libro["saldo"] += puntos
        libro["movimientos"] = (libro["movimientos"] + [{
            "fecha": ahora_ms, "motivo": "ticket", "puntos": puntos, "doble": multiplicador > 1, "marcas": detalle,
        }])[-MAXIMO_MOVIMIENTOS:]

        # Quien invita suma cuando esta persona confirma su PRIMER ticket valido, si
        # su cuenta nacio despues de la invitacion (no era alguien que ya usaba la app).
        invitante = None
        if inviter_libro is not None and libro["tickets"] == 1 and cuenta_t and cuenta_t.get("creado", 0) >= inv.get("creada", 0):
            invitante = inv["creada_por"]

        t.set("tickets_contados", k_ticket, {"fecha": ahora_ms})
        t.set("tickets_contados", k_cae, {"fecha": ahora_ms})
        t.set("puntos", uid, libro)
        for marca, doc in nuevas.items():
            t.set(_ruta_marcas(uid), id_de_marca(marca), doc)
        if invitante:
            mult_inv = MULTIPLICADOR_FUNDADOR if fundador_invitante else 1
            premio = PUNTOS_INVITADA * mult_inv
            inviter_libro["saldo"] += premio
            inviter_libro["movimientos"] = (inviter_libro["movimientos"] + [{
                "fecha": ahora_ms, "motivo": "invitacion", "puntos": premio, "doble": mult_inv > 1, "marcas": [],
            }])[-MAXIMO_MOVIMIENTOS:]
            t.set("puntos", invitante, inviter_libro)
            inv["puntos_pagados"] = True
            t.set("invitaciones", id_inv, inv)
        resultado = {"suma": puntos > 0, "puntos": puntos, "doble": multiplicador > 1, "marcas": detalle, "saldo": libro["saldo"]}
        if puntos == 0:
            resultado.update(motivo="sin_pesos", mensaje=mensaje_de("sin_pesos"))
        return resultado

    return al.transaccion(correr)


def _resto(pesos: float) -> float:
    """Los pesos de la marca que todavia no completan un punto: siempre menos que PESOS_POR_PUNTO.
    Se redondea hacia abajo: con round(), 999,996 daba 1.000 y la pantalla decia que faltaban $ 0."""
    return math.floor((pesos % PESOS_POR_PUNTO) * 100) / 100


def leer_libro(al, uid: str) -> dict:
    libro = al.get("puntos", uid) or {"saldo": 0, "movimientos": []}
    filas = al.query(_ruta_marcas(uid))
    marcas = []
    for _, d in filas:
        productos = sorted(({"id": i, **p} for i, p in d.get("productos", {}).items()), key=lambda p: -p["pesos"])
        marcas.append({"marca": d["nombre"], "puntos": d.get("puntos", 0), "pesos": d.get("pesos", 0.0),
                       "resto": _resto(d.get("pesos", 0.0)), "tickets": d.get("tickets", 0), "productos": productos})
    marcas.sort(key=lambda m: (-m["puntos"], -m["pesos"]))
    return {"saldo": libro.get("saldo", 0), "movimientos": list(reversed(libro.get("movimientos", []))), "marcas": marcas}


def borrar_de_cuenta(al, uid: str) -> None:
    """Borra el saldo, el historial y el detalle por marca. Las claves de tickets contados quedan."""
    al.borrar_muchos(_ruta_marcas(uid), [i for i, _ in al.query(_ruta_marcas(uid))])
    al.delete("puntos", uid)


# ---------------------------------------------------------------------------
# Rutas
# ---------------------------------------------------------------------------
@router.get("/puntos/estado")
def estado():
    """Si los puntos estan prendidos y las constantes para escribir los textos."""
    return {"activo": activos(), **(constantes_para_la_pagina() if activos() else {})}


@router.post("/puntos")
def mis_puntos(p: Persona = Depends(persona_actual)):
    if not activos():
        return {"activo": False}
    al = c.obtener_almacen()
    c.cuenta_o_falla(al, p.uid)  # sin cuenta (o con la cuenta borrandose) no hay libro
    c.uso.permitir(al, lecturas=60)
    libro = leer_libro(al, p.uid)
    c.uso.registrar(al, lecturas=2 + len(libro["marcas"]))
    return {"activo": True, **libro, **constantes_para_la_pagina()}


@router.post("/puntos/ticket")
def puntos_del_ticket(
    cuit: str = Body(""), comprobante: str = Body(""), cae: str = Body(""), cae_vencimiento: str | None = Body(None),
    fecha: str | None = Body(None), total: float | None = Body(None), descuentos: float | None = Body(None),
    lineas: list = Body(default_factory=list),
    p: Persona = Depends(persona_actual),
):
    """Suma un ticket de super ya confirmado. El cliente no manda puntos ni marcas."""
    if not activos():
        return {"activo": False}
    if len(lineas) > 200:
        raise falla(422, "dato_invalido", "El ticket tiene demasiadas líneas.")
    al = c.obtener_almacen()
    c.cuenta_o_falla(al, p.uid)
    c.uso.permitir(al, lecturas=60, escrituras=60)
    datos = {"cuit": cuit, "comprobante": comprobante, "cae": cae, "cae_vencimiento": cae_vencimiento,
             "fecha": fecha, "total": total, "descuentos": descuentos, "lineas": lineas}
    resultado = sumar_ticket(al, p.uid, datos, proveedor_indice())
    c.uso.registrar(al, lecturas=20, escrituras=3 + len(resultado.get("marcas", [])))
    log.info("puntos %s suma=%s", p.uid[:6], resultado.get("suma"))
    return {"activo": True, **resultado}
