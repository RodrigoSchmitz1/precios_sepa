"""Gastos en la nube y hogar compartido (openspec gastos-compartidos).

Cada gasto vive en un espacio: el personal de cada cuenta (`p_{uid}`) o el de su
hogar. Un solo mecanismo sincroniza los dos:

- `espacios/{id}`: tipo, miembros, nombres, ex (los que salieron o borraron la
  cuenta, para que el saldo siga), version (un contador) y registros (cuantos
  gastos y pagos vivos hay).
- `espacios/{id}/registros/{id}`: un gasto, un pago entre miembros, la lista de
  rubros del hogar o un ex miembro. Cada escritura le pone la version siguiente
  del espacio, en una transaccion. Traer cambios es "version > n". Un borrado
  deja una lapida, que la politica TTL purga a los 90 dias.

Solo los miembros leen o escriben un espacio. Nada de esto toca BigQuery.
"""

from __future__ import annotations

import hashlib
import json
import math
import re
import secrets
import uuid
from datetime import date, timedelta

from fastapi import APIRouter, Body, Depends

import cuenta as c
import nutricion
from cuenta import Persona, falla, falla_tope, persona_actual

router = APIRouter()

PAGINA = 200
DIAS_LAPIDA = 90
# Un telefono que no sincroniza hace mas que esto pudo perderse lapidas ya
# purgadas: se le manda todo de nuevo para que reemplace su copia.
DIAS_PARA_TODO_DE_NUEVO = 85
DIAS_INVITACION = 7
# Mis comidas (openspec comidas-en-la-cuenta): van solo al espacio personal.
TIPOS_COMIDAS = {"comidas_dia", "comidas_metas", "producto_propio", "comida_guardada", "comidas_porciones", "peso", "actividad", "perfil_fitness", "ayudante"}
TIPOS_DEL_TELEFONO = {"gasto", "pago_entre_miembros", "rubros", "fijos", "item_lista", "compra", "fundador"} | TIPOS_COMIDAS
CUENTAN_PARA_EL_TOPE = {"gasto", "pago_entre_miembros"}
TANDA_COPIA = 400  # Firestore acepta 500 escrituras por transaccion

_ID = re.compile(r"^[A-Za-z0-9_-]{1,64}$")
_FECHA = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_MES = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")
_ID_PRODUCTO = re.compile(r"^[0-9]{4,14}$")
MAXIMO_FIJOS = 30  # el mismo tope que frontend/src/utils/gastosFijos.ts
MESES_SALTEAR = 13

MENSAJES_INVITACION = {
    "no_existe": "Esta invitación no existe. Pedile un link nuevo a quien te invitó.",
    "usada": "Esta invitación ya se usó. Pedile una nueva a quien te invitó.",
    "vencida": "Esta invitación venció. Pedile una nueva a quien te invitó.",
    "anulada": "Esta invitación se anuló. Pedile una nueva a quien te invitó.",
    "lleno": c.TOPES["miembros_por_hogar"]["mensaje"],
    "ya_sos_miembro": "Ya estás en este hogar.",
}


def _registros(id_espacio: str) -> str:
    return f"espacios/{id_espacio}/registros"


# ---------------------------------------------------------------------------
# Validar lo que manda el telefono
# ---------------------------------------------------------------------------
def _numero(x, minimo=0.0, maximo=1e10) -> bool:
    return isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x) and minimo <= x <= maximo


def _texto(x, maximo: int, vacio=True) -> bool:
    return isinstance(x, str) and len(x) <= maximo and (vacio or x.strip() != "")


def _uid_valido(x, conocidos: set[str] | None) -> bool:
    return isinstance(x, str) and 0 < len(x) <= 128 and (conocidos is None or x in conocidos)


def _gasto_valido(d: dict, id_reg: str, conocidos: set[str] | None) -> bool:
    if d.get("id") != id_reg or d.get("origen") not in ("foto", "mano", "online"):
        return False
    if not _texto(d.get("cadena"), 120) or not isinstance(d.get("fecha"), str) or not _FECHA.match(d["fecha"]):
        return False
    if not _numero(d.get("total"), 0, 1e9) or not isinstance(d.get("lineas"), list) or not isinstance(d.get("descuentos"), list):
        return False
    if len(d["lineas"]) > 400 or len(d["descuentos"]) > 100:
        return False
    if d.get("rubro") is not None and not (isinstance(d["rubro"], str) and _ID.match(d["rubro"])):
        return False
    if d.get("descripcion") is not None and not _texto(d["descripcion"], 60):
        return False
    return _quien_pago_valido(d, conocidos)


def _quien_pago_valido(d: dict, conocidos: set[str] | None) -> bool:
    """pago_de y reparto de un gasto o de un gasto fijo."""
    if d.get("pago_de") is not None and not _uid_valido(d["pago_de"], conocidos):
        return False
    reparto = d.get("reparto")
    if reparto is not None:
        if not isinstance(reparto, dict) or not 0 < len(reparto) <= c.TOPES["miembros_por_hogar"]["valor"] * 2:
            return False
        if not all(_uid_valido(u, conocidos) and _numero(v, 0, 100) for u, v in reparto.items()):
            return False
        if abs(sum(reparto.values()) - 100) > 0.01:
            return False  # porcentajes que suman 100 (spec "Quién pagó y cómo se reparte")
    return True


def _pago_valido(d: dict, id_reg: str, conocidos: set[str] | None) -> bool:
    return (
        d.get("id") == id_reg
        and _uid_valido(d.get("de"), conocidos)
        and _uid_valido(d.get("a"), conocidos)
        and d.get("de") != d.get("a")
        and _numero(d.get("monto"), 0.01, 1e9)
        and isinstance(d.get("fecha"), str)
        and bool(_FECHA.match(d["fecha"]))
    )


def _rubros_validos(d: dict, id_reg: str) -> bool:
    lista = d.get("lista")
    return (
        id_reg == "rubros"
        and isinstance(lista, list)
        and 1 <= len(lista) <= 20
        and all(
            isinstance(r, dict)
            and isinstance(r.get("clave"), str) and bool(_ID.match(r["clave"]))
            and _texto(r.get("nombre"), 30, vacio=False)
            and _texto(r.get("icono"), 16)
            for r in lista
        )
    )


def _fundador_valido(d: dict, id_reg: str) -> bool:
    """El mes desde el que es socio fundador (openspec socios-fundadores)."""
    return id_reg == "fundador" and set(d) == {"desde"} and isinstance(d["desde"], str) and bool(_MES.match(d["desde"]))


def _fijos_validos(d: dict, id_reg: str, conocidos: set[str] | None) -> bool:
    """La lista de gastos fijos del espacio (openspec carga-rapida-en-gastos)."""
    lista = d.get("lista")
    if id_reg != "fijos" or not isinstance(lista, list) or len(lista) > MAXIMO_FIJOS:
        return False
    for f in lista:
        if not isinstance(f, dict):
            return False
        ok = (
            isinstance(f.get("id"), str) and bool(_ID.match(f["id"])) and len(f["id"]) <= 20
            and isinstance(f.get("rubro"), str) and bool(_ID.match(f["rubro"]))
            and (f.get("descripcion") is None or _texto(f["descripcion"], 60))
            and _numero(f.get("monto"), 0.01, 1e9)
            and isinstance(f.get("dia"), int) and not isinstance(f["dia"], bool) and 1 <= f["dia"] <= 31
            and isinstance(f.get("desde"), str) and bool(_MES.match(f["desde"]))
            and isinstance(f.get("saltear"), list) and len(f["saltear"]) <= MESES_SALTEAR
            and all(isinstance(m, str) and _MES.match(m) for m in f["saltear"])
            and _quien_pago_valido(f, conocidos)
        )
        if not ok:
            return False
    return True


def _item_lista_valido(d: dict, id_reg: str) -> bool:
    """Un producto de la lista compartida (openspec lista-compartida-en-vivo)."""
    id_producto, cantidad = d.get("id_producto"), d.get("cantidad")
    return (
        isinstance(id_producto, str) and bool(_ID_PRODUCTO.match(id_producto)) and id_reg == f"l-{id_producto}"
        and _texto(d.get("nombre"), 120)
        and isinstance(cantidad, int) and not isinstance(cantidad, bool) and 1 <= cantidad <= 99
        and (d.get("categoria") is None or _texto(d["categoria"], 80))
        and (d.get("pedido") is None or _texto(d["pedido"], 60))
        and isinstance(d.get("tachado"), bool)
        and _numero(d.get("orden"), 0, 1e14)
    )


CAMPOS_COMPRA = {"id", "sitio", "modo", "estado", "de", "desde"}


def _compra_valida(d: dict, id_reg: str, conocidos: set[str] | None) -> bool:
    """Una compra empezada o por retirar (openspec terminar-la-compra): sin
    productos ni montos, que ya estan en la lista y en el gasto."""
    return (
        set(d) == CAMPOS_COMPRA
        and isinstance(d["id"], str) and bool(_ID.match(d["id"])) and id_reg == f"c-{d['id']}"
        and _texto(d["sitio"], 40, vacio=False)
        and d["modo"] in ("retira", "traen", "voy")
        and d["estado"] in ("en_curso", "pagada")
        and _uid_valido(d["de"], conocidos)
        and _numero(d["desde"], 0, 1e14)
    )


# ---------------------------------------------------------------------------
# Mis comidas (openspec comidas-en-la-cuenta)
# ---------------------------------------------------------------------------
MAXIMO_ANOTACIONES_POR_DIA = 60
MAXIMO_PARTES_POR_COMIDA = 20  # el mismo tope que MAX_PARTES_POR_COMIDA en comidasGuardadas.ts
MOMENTOS = {"desayuno", "almuerzo", "merienda", "cena", "colacion"}
ORIGENES = {"corte", "fresco", "sepa", "propio", "usuarios", "estimado"}
CAMPOS_ANOTACION = {"id", "momento", "codigo", "nombre", "origen", "estado", "como", "nota", "porcion", "personas", "desde", "del_ticket", "costo", "gramos", "por100"}
METAS = {"kcal", "proteinas", "hidratos", "grasas"}


def _tabla_comida_valida(t) -> bool:
    """Una tabla cada 100 g: solo numeros finitos y que cierre (nutricion.tabla_valida)."""
    return (
        isinstance(t, dict) and 0 < len(t) <= 20
        and all(isinstance(k, str) and len(k) <= 30 and _numero(v, -1e6, 1e6) for k, v in t.items())
        and nutricion.tabla_valida(t)
    )


def _del_ticket_valido(t) -> bool:
    """El renglon del ticket del que salio (openspec del-ticket-al-plato)."""
    return (
        isinstance(t, dict) and set(t) == {"gasto", "renglon"}
        and isinstance(t["gasto"], str) and 0 < len(t["gasto"]) <= 64
        and isinstance(t["renglon"], int) and not isinstance(t["renglon"], bool) and 0 <= t["renglon"] <= 200
    )


def _costo_valido(costo) -> bool:
    """Lo que costaba el kilo al anotar; hoy viaja el de las anotaciones del ticket."""
    return (
        isinstance(costo, dict) and set(costo) <= {"precio_kg", "fuente", "cadena", "fecha"}
        and _numero(costo.get("precio_kg"), 0, 1e9)
        and costo.get("fuente") in ("sepa", "tuyo", "ticket")
        and (costo.get("cadena") is None or _texto(costo["cadena"], 60))
        and (costo.get("fecha") is None or (isinstance(costo["fecha"], str) and bool(_FECHA.match(costo["fecha"]))))
    )


def _anotacion_valida(a) -> bool:
    return (
        isinstance(a, dict) and set(a) <= CAMPOS_ANOTACION
        and isinstance(a.get("id"), str) and bool(_ID.match(a["id"]))
        and _texto(a.get("nombre"), 120, vacio=False)
        and a.get("origen") in ORIGENES
        and _numero(a.get("gramos"), 1, 5000)
        and (a.get("momento") is None or a["momento"] in MOMENTOS)
        and (a.get("estado") is None or a["estado"] in ("crudo", "cocido"))
        and a.get("desde") in (None, "foto", "ticket")  # "foto": anotaciones viejas
        and (a.get("del_ticket") is None or _del_ticket_valido(a["del_ticket"]))
        and (a.get("costo") is None or _costo_valido(a["costo"]))
        and all(a.get(k) is None or _texto(a[k], 200) for k in ("codigo", "como", "nota", "porcion"))
        and (a.get("personas") is None or (isinstance(a["personas"], int) and not isinstance(a["personas"], bool) and 0 <= a["personas"] <= 1_000_000))
        and _tabla_comida_valida(a.get("por100"))
    )


def _comidas_dia_valido(d: dict, id_reg: str) -> bool:
    fecha, anotaciones = d.get("fecha"), d.get("anotaciones")
    if set(d) != {"fecha", "anotaciones"} or not isinstance(fecha, str) or not _FECHA.match(fecha) or id_reg != f"cd-{fecha}":
        return False
    try:
        dia = date.fromisoformat(fecha)
    except ValueError:
        return False
    if dia > c.hoy_utc() + timedelta(days=1):
        return False
    if not isinstance(anotaciones, list) or not 1 <= len(anotaciones) <= MAXIMO_ANOTACIONES_POR_DIA:
        return False
    return all(_anotacion_valida(a) for a in anotaciones) and len({a["id"] for a in anotaciones}) == len(anotaciones)


def _comidas_metas_validas(d: dict, id_reg: str) -> bool:
    return id_reg == "cm" and set(d) <= METAS and all(_numero(v, 0, 100_000) for v in d.values())


def _comidas_porciones_validas(d: dict, id_reg: str) -> bool:
    """Tus porciones (openspec foto-del-plato-precisa): por alimento, las ultimas
    razones entre los gramos confirmados y los estimados."""
    razones = d.get("razones")
    return (
        id_reg == "cp" and set(d) == {"razones"} and isinstance(razones, dict) and len(razones) <= 300
        and all(
            isinstance(k, str) and 0 < len(k) <= 80 and isinstance(v, list) and 1 <= len(v) <= 10
            and all(_numero(x, 0.05, 20) for x in v)
            for k, v in razones.items()
        )
    )


PESO_MINIMO, PESO_MAXIMO = 30, 300
ALTURA_MINIMA, ALTURA_MAXIMA = 100, 250
# Caminatas y corridas (openspec caminatas-y-corridas): los limites de utils/actividad.ts.
RITMOS = {"caminar": (480, 1200), "correr": (180, 600)}  # segundos por km
MAXIMO_MINUTOS = 600
MAXIMO_ACTIVIDADES_DE_MES = 200
ANIO_MINIMO = 1900  # mismos limites que utils/objetivo.ts
MAXIMO_DIAS_DE_MES = 31


def _peso_valido(d: dict, id_reg: str) -> bool:
    """Los pesos de un mes (openspec objetivo-y-progreso): peso, de 30 a 300 kg, un registro por mes."""
    mes, dias = d.get("mes"), d.get("dias")
    if set(d) != {"mes", "dias"} or not isinstance(mes, str) or not _MES.match(mes) or id_reg != f"pe-{mes}":
        return False
    if not isinstance(dias, dict) or not 1 <= len(dias) <= MAXIMO_DIAS_DE_MES:
        return False
    limite = c.hoy_utc() + timedelta(days=1)
    for fecha, kg in dias.items():
        if not isinstance(fecha, str) or not _FECHA.match(fecha) or not fecha.startswith(f"{mes}-") or not _numero(kg, PESO_MINIMO, PESO_MAXIMO):
            return False
        try:
            if date.fromisoformat(fecha) > limite:
                return False
        except ValueError:
            return False
    return True


def _entrada_de_actividad_valida(e, mes: str, limite: date) -> bool:
    if not isinstance(e, dict) or set(e) - {"kg"} != {"id", "fecha", "que", "minutos", "ritmo"}:
        return False
    ident, fecha, que = e["id"], e["fecha"], e["que"]
    if not isinstance(ident, str) or not 0 < len(ident) <= 40 or que not in RITMOS:
        return False
    if type(e["minutos"]) is not int or not 1 <= e["minutos"] <= MAXIMO_MINUTOS:
        return False
    if type(e["ritmo"]) is not int or not RITMOS[que][0] <= e["ritmo"] <= RITMOS[que][1]:
        return False
    if "kg" in e and not _numero(e["kg"], PESO_MINIMO, PESO_MAXIMO):
        return False
    if not isinstance(fecha, str) or not _FECHA.match(fecha) or not fecha.startswith(f"{mes}-"):
        return False
    try:
        return date.fromisoformat(fecha) <= limite
    except ValueError:
        return False


def _actividad_valida(d: dict, id_reg: str) -> bool:
    """Las caminatas y corridas de un mes: un registro por mes, como el peso."""
    mes, entradas = d.get("mes"), d.get("entradas")
    if set(d) != {"mes", "entradas"} or not isinstance(mes, str) or not _MES.match(mes) or id_reg != f"ac-{mes}":
        return False
    if not isinstance(entradas, list) or not 1 <= len(entradas) <= MAXIMO_ACTIVIDADES_DE_MES:
        return False
    limite = c.hoy_utc() + timedelta(days=1)
    return all(_entrada_de_actividad_valida(e, mes, limite) for e in entradas) and len({e["id"] for e in entradas}) == len(entradas)


def _perfil_fitness_valido(d: dict, id_reg: str) -> bool:
    """El perfil para sugerir metas (openspec objetivo-y-progreso): datos de salud, solo en el espacio personal."""
    if id_reg != "pf" or not set(d) <= {"sexo", "nacimiento", "altura", "actividad", "objetivo", "peso_meta", "embarazo_lactancia"}:
        return False
    if not {"sexo", "nacimiento", "altura", "actividad", "objetivo"} <= set(d):
        return False
    entero = lambda v, minimo, maximo: isinstance(v, int) and not isinstance(v, bool) and minimo <= v <= maximo
    return (
        d["sexo"] in ("hombre", "mujer")
        and entero(d["nacimiento"], ANIO_MINIMO, c.hoy_utc().year)
        and _numero(d["altura"], ALTURA_MINIMA, ALTURA_MAXIMA)
        and entero(d["actividad"], 0, 4)
        and d["objetivo"] in ("bajar", "mantener", "subir")
        and (d.get("peso_meta") is None or _numero(d["peso_meta"], PESO_MINIMO, PESO_MAXIMO))
        and (d.get("embarazo_lactancia") is None or isinstance(d["embarazo_lactancia"], bool))
    )


HABITOS_DEL_AYUDANTE = {"proteina-desayuno", "proteina-almuerzo", "proteina-cena", "verduras", "anotar"}


def _ayudante_valido(d: dict, id_reg: str) -> bool:
    """El ayudante de Fitness (openspec ayudante-fitness): mascota, apodo del usuario, consejos silenciados y vistos, y el foco de la semana. Un solo registro por persona, con tope en cada parte."""
    if id_reg != "ay" or not set(d) <= {"mascota", "apodo", "silenciados", "vistos", "foco"}:
        return False
    apodo, silenciados, vistos, foco = d.get("apodo"), d.get("silenciados"), d.get("vistos"), d.get("foco")
    if d.get("mascota") not in (None, "gorila", "coneja", "ninguna"):
        return False
    if apodo is not None and not (isinstance(apodo, str) and len(apodo) <= 20 and "<" not in apodo and ">" not in apodo):
        return False
    if silenciados is not None and not (isinstance(silenciados, list) and len(silenciados) <= 50 and all(isinstance(s, str) and 0 < len(s) <= 40 for s in silenciados)):
        return False
    if vistos is not None and not (
        isinstance(vistos, dict) and len(vistos) <= 60 and all(isinstance(k, str) and 0 < len(k) <= 40 and isinstance(v, str) and _FECHA.match(v) for k, v in vistos.items())
    ):
        return False
    if foco is not None and not (
        isinstance(foco, dict) and set(foco) == {"semana", "habito"}
        and isinstance(foco["semana"], str) and _FECHA.match(foco["semana"])
        and (foco["habito"] is None or foco["habito"] in HABITOS_DEL_AYUDANTE)
    ):
        return False
    return True


def _producto_propio_valido(d: dict, id_reg: str) -> bool:
    return (
        set(d) <= {"id", "nombre", "codigo", "tabla"}
        and isinstance(d.get("id"), str) and bool(_ID.match(d["id"])) and id_reg == f"pp-{d['id']}"
        and _texto(d.get("nombre"), 120, vacio=False)
        and (d.get("codigo") is None or _texto(d["codigo"], 30))
        and _tabla_comida_valida(d.get("tabla"))
    )


def _comida_guardada_valida(d: dict, id_reg: str) -> bool:
    partes = d.get("partes")
    return (
        set(d) == {"id", "nombre", "partes"}
        and isinstance(d["id"], str) and bool(_ID.match(d["id"])) and id_reg == f"cg-{d['id']}"
        and _texto(d.get("nombre"), 120, vacio=False)
        and isinstance(partes, list) and 1 <= len(partes) <= MAXIMO_PARTES_POR_COMIDA
        and all(_anotacion_valida(p) for p in partes)
    )


def _es_comida(reg: dict | None) -> bool:
    return bool(reg) and not reg.get("borrado") and reg.get("tipo") in TIPOS_COMIDAS


def validar_registro(r, conocidos: set[str] | None) -> tuple[str, str, dict | None, bool]:
    """(id, tipo, datos, borrado), o falla con el id que no sirve.

    conocidos: los uids que pueden aparecer en quien pago y el reparto (los
    miembros y ex miembros de un hogar); None en un espacio personal."""
    id_reg = r.get("id") if isinstance(r, dict) else None
    if not isinstance(r, dict) or set(r) - {"id", "tipo", "datos", "borrado"} or not isinstance(id_reg, str) or not _ID.match(id_reg):
        raise falla(422, "dato_invalido", "Un gasto no tiene el formato esperado.", id=id_reg if isinstance(id_reg, str) else None)
    tipo = r.get("tipo")
    if tipo not in TIPOS_DEL_TELEFONO:
        raise falla(422, "dato_invalido", "Un gasto no tiene el formato esperado.", id=id_reg)
    # Lo que come cada uno es de cada uno: nunca en el espacio de un hogar.
    if tipo in TIPOS_COMIDAS and conocidos is not None:
        raise falla(422, "dato_invalido", "Lo de Mis comidas se guarda solo en tu cuenta personal.", id=id_reg)
    if r.get("borrado") is True:
        return id_reg, tipo, None, True
    datos = r.get("datos")
    if not isinstance(datos, dict):
        raise falla(422, "dato_invalido", "Un gasto no tiene el formato esperado.", id=id_reg)
    if len(json.dumps(datos, ensure_ascii=False).encode()) > c.TOPES["bytes_por_gasto"]["valor"]:
        raise falla(413, "bytes_por_gasto", c.TOPES["bytes_por_gasto"]["mensaje"], id=id_reg)
    ok = (
        _gasto_valido(datos, id_reg, conocidos) if tipo == "gasto"
        else _pago_valido(datos, id_reg, conocidos) if tipo == "pago_entre_miembros"
        else _fijos_validos(datos, id_reg, conocidos) if tipo == "fijos"
        else _item_lista_valido(datos, id_reg) if tipo == "item_lista"
        else _compra_valida(datos, id_reg, conocidos) if tipo == "compra"
        else _fundador_valido(datos, id_reg) if tipo == "fundador"
        else _comidas_dia_valido(datos, id_reg) if tipo == "comidas_dia"
        else _comidas_metas_validas(datos, id_reg) if tipo == "comidas_metas"
        else _comidas_porciones_validas(datos, id_reg) if tipo == "comidas_porciones"
        else _peso_valido(datos, id_reg) if tipo == "peso"
        else _actividad_valida(datos, id_reg) if tipo == "actividad"
        else _perfil_fitness_valido(datos, id_reg) if tipo == "perfil_fitness"
        else _ayudante_valido(datos, id_reg) if tipo == "ayudante"
        else _producto_propio_valido(datos, id_reg) if tipo == "producto_propio"
        else _comida_guardada_valida(datos, id_reg) if tipo == "comida_guardada"
        else _rubros_validos(datos, id_reg)
    )
    if not ok:
        raise falla(422, "dato_invalido", "Un gasto no tiene el formato esperado.", id=id_reg)
    return id_reg, tipo, datos, False


# ---------------------------------------------------------------------------
# Escribir con version
# ---------------------------------------------------------------------------
def _conocidos(esp: dict) -> set[str] | None:
    if esp.get("tipo") != "hogar":
        return None
    return set(esp.get("miembros", [])) | set(esp.get("ex", [])) | set(esp.get("nombres", {}))


def _vivo(reg: dict | None) -> bool:
    return bool(reg) and not reg.get("borrado") and reg.get("tipo") in CUENTAN_PARA_EL_TOPE


def _en_lista(reg: dict | None) -> bool:
    return bool(reg) and not reg.get("borrado") and reg.get("tipo") == "item_lista"


def _es_compra(reg: dict | None) -> bool:
    return bool(reg) and not reg.get("borrado") and reg.get("tipo") == "compra"


def escribir(al, id_espacio: str, cambios: list[tuple[str, str, dict | None, bool]], autor: str, exigir_miembro: str | None = None,
             rechazados: list[str] | None = None) -> int:
    """Escribe registros con la version siguiente, en una transaccion. Devuelve la version final.

    cambios: (id, tipo, datos, borrado). exigir_miembro: el uid que tiene que
    ser miembro (None en las copias que hace el servidor). rechazados: se llena
    con los productos de la lista que no entraron por el tope; el resto de la
    tanda se escribe igual."""
    # Los borrados de la lista van primero: cambiar un producto por otro con la lista llena entra.
    cambios = sorted(cambios, key=lambda x: not (x[1] == "item_lista" and x[3]))

    def correr(t):
        esp = t.get("espacios", id_espacio)
        if esp is None:
            raise falla(404, "no_existe", "El hogar se borró; tus gastos quedaron en tu cuenta.")
        if exigir_miembro is not None and exigir_miembro not in esp.get("miembros", []):
            raise falla(403, "no_miembro", "Ya no estás en este hogar.")
        anteriores = {id_reg: t.get(_registros(id_espacio), id_reg) for id_reg, *_ in cambios}
        vivos = esp.get("registros", 0)
        version = esp.get("version", 0)
        ahora = c.ahora_ms()
        escrituras = []
        en_lista = esp.get("items_lista", 0)
        en_comidas = esp.get("registros_comidas", 0)
        compras = esp.get("compras", 0)
        afuera = []
        for id_reg, tipo, datos, borrado in cambios:
            anterior = anteriores[id_reg]
            if borrado and anterior is None:
                continue  # borrar lo que nunca subio: nada que avisar
            # Una lapida no guarda quien cargo el gasto: solo avisa que ya no esta.
            nuevo = {"tipo": tipo, "datos": None if borrado else datos, "borrado": borrado,
                     "autor": None if borrado else ((anterior or {}).get("autor") or autor), "actualizado": ahora, "editado_por": autor}
            if borrado:
                nuevo["purgar_en"] = c.vence_en(DIAS_LAPIDA)
            suma = int(_en_lista(nuevo)) - int(_en_lista(anterior))
            if suma > 0 and en_lista >= c.TOPES["items_lista_por_espacio"]["valor"]:
                afuera.append(id_reg)
                continue
            suma_comidas = int(_es_comida(nuevo)) - int(_es_comida(anterior))
            if suma_comidas > 0 and en_comidas >= c.TOPES["registros_comidas_por_espacio"]["valor"]:
                afuera.append(id_reg)
                continue
            suma_compras = int(_es_compra(nuevo)) - int(_es_compra(anterior))
            if suma_compras > 0 and compras >= c.TOPES["compras_por_espacio"]["valor"]:
                afuera.append(id_reg)
                continue
            en_lista += suma
            en_comidas += suma_comidas
            compras += suma_compras
            vivos += int(_vivo(nuevo)) - int(_vivo(anterior))
            anteriores[id_reg] = nuevo
            version += 1
            nuevo["version"] = version
            escrituras.append((id_reg, nuevo))
        if vivos > c.TOPES["gastos_por_espacio"]["valor"] and vivos > esp.get("registros", 0):
            raise falla_tope("gastos_por_espacio")
        for id_reg, nuevo in escrituras:
            t.set(_registros(id_espacio), id_reg, nuevo)
        if escrituras:
            esp.update(version=version, registros=vivos, items_lista=en_lista, registros_comidas=en_comidas, compras=compras)
            t.set("espacios", id_espacio, esp)
        if rechazados is not None:
            rechazados[:] = afuera  # la transaccion puede reintentarse
        return version

    return al.transaccion(correr)


def _leer_todos(al, id_espacio: str) -> list[tuple[str, dict]]:
    return al.query(_registros(id_espacio))


def copiar_gastos(al, origen: str, destino: str, *, de_autor: str | None, pagado_por: str | None) -> int:
    """Copia los gastos vivos de un espacio a otro, en tandas.

    de_autor: solo los que cargo esa persona. pagado_por: al llevarlos a un
    hogar, quien pago (si no lo decian) y todo a su cargo (si no tenian
    reparto), para que sumar lo anterior no le genere deudas a nadie."""
    copias = []
    for id_reg, reg in _leer_todos(al, origen):
        if reg.get("borrado") or reg.get("tipo") != "gasto" or (de_autor and reg.get("autor") != de_autor):
            continue
        datos = dict(reg["datos"])
        if pagado_por:
            datos["pago_de"] = datos.get("pago_de") or pagado_por
            if not datos.get("reparto"):
                datos["reparto"] = {datos["pago_de"]: 100}
        elif destino.startswith("p_"):
            # A un espacio personal: quien pago y el reparto del hogar no aplican.
            datos.pop("pago_de", None)
            datos.pop("reparto", None)
        copias.append((id_reg, "gasto", datos, False))
    for i in range(0, len(copias), TANDA_COPIA):
        tanda = copias[i : i + TANDA_COPIA]
        # Las copias son de quien las cargo: el de_autor al llevarlas a su espacio
        # personal, o quien suma lo suyo al hogar.
        escribir(al, destino, tanda, autor=de_autor or pagado_por or "")
    c.uso.registrar(al, lecturas=len(copias) + 1, escrituras=len(copias) + 1)
    return len(copias)


def borrar_espacio(al, id_espacio: str) -> None:
    al.borrar_muchos(_registros(id_espacio), [i for i, _ in _leer_todos(al, id_espacio)])
    al.delete("espacios", id_espacio)


# ---------------------------------------------------------------------------
# Sincronizar
# ---------------------------------------------------------------------------
def _miembros(esp: dict) -> list[dict]:
    return [{"uid": u, "nombre": esp["nombres"].get(u, "Sin nombre")} for u in esp.get("miembros", [])]


def _ex(esp: dict) -> list[dict]:
    return [{"uid": u, "nombre": esp["nombres"].get(u, "Ex miembro")} for u in esp.get("ex", [])]


class PurgaDeLapidas:
    """Las lapidas vencidas (DIAS_LAPIDA) de un espacio se purgan al subir, una
    vez por dia por espacio y por instancia: subir es mucho menos frecuente que
    traer cambios, y una consulta vacia igual cuesta una lectura."""

    def __init__(self):
        self._dia = ""
        self._hechos: set[str] = set()

    def quizas(self, al, id_espacio: str, ahora: float | None = None) -> int:
        dia = c.UsoDiario.fecha(ahora)
        if dia != self._dia:
            self._dia, self._hechos = dia, set()
        if id_espacio in self._hechos:
            return 0
        self._hechos.add(id_espacio)
        return c.purgar_vencidos(al, _registros(id_espacio))


purga = PurgaDeLapidas()


@router.post("/espacio/subir")
def subir(espacio: str = Body(...), registros: list = Body(...), p: Persona = Depends(persona_actual)):
    if len(registros) > c.TOPES["por_tanda"]["valor"]:
        raise falla_tope("por_tanda", 413)
    al = c.obtener_almacen()
    c.uso.permitir(al, lecturas=len(registros) + 1, escrituras=len(registros) + 1)
    esp = al.get("espacios", espacio)
    if esp is None:
        raise falla(404, "no_existe", "El hogar se borró; tus gastos quedaron en tu cuenta.")
    if p.uid not in esp.get("miembros", []):
        raise falla(403, "no_miembro", "Ya no estás en este hogar.")
    cambios = [validar_registro(r, _conocidos(esp)) for r in registros]
    rechazados: list[str] = []
    version = escribir(al, espacio, cambios, autor=p.uid, exigir_miembro=p.uid, rechazados=rechazados)
    c.uso.registrar(al, lecturas=len(registros) + 2, escrituras=len(registros) + 1)
    purga.quizas(al, espacio)
    respuesta = {"version": version, "aceptados": len(cambios) - len(rechazados)}
    if rechazados:
        tipos = {tipo for i, tipo, *_ in cambios if i in set(rechazados)}
        tope = ("registros_comidas_por_espacio" if tipos & TIPOS_COMIDAS
                else "compras_por_espacio" if tipos == {"compra"} else "items_lista_por_espacio")
        respuesta.update(rechazados=rechazados, mensaje=c.TOPES[tope]["mensaje"])
    return respuesta


@router.post("/espacio/cambios")
def cambios(espacio: str = Body(...), desde: int = Body(0), ultima_vez: int | None = Body(None), p: Persona = Depends(persona_actual)):
    al = c.obtener_almacen()
    c.uso.permitir(al, lecturas=PAGINA + 1)
    esp = al.get("espacios", espacio)
    if esp is None:
        raise falla(404, "no_existe", "El hogar se borró; tus gastos quedaron en tu cuenta.")
    if p.uid not in esp.get("miembros", []):
        raise falla(403, "no_miembro", "Ya no estás en este hogar.")
    completo = False
    if desde > 0 and ultima_vez is not None and c.ahora_ms() - ultima_vez > DIAS_PARA_TODO_DE_NUEVO * 86_400_000:
        desde, completo = 0, True
    # Sin novedades no se consultan los registros: el espacio ya dice la version.
    if desde > 0 and not completo and esp.get("version", 0) <= desde:
        filas = []
    else:
        filas = al.query(_registros(espacio), ("version", ">", max(0, desde)), orden="version", limite=PAGINA)
    c.uso.registrar(al, lecturas=len(filas) + 1)
    return {
        "espacio": {"id": espacio, "tipo": esp["tipo"], "miembros": _miembros(esp), "ex": _ex(esp), "version": esp.get("version", 0)},
        "registros": [
            {"id": i, "tipo": r["tipo"], "datos": r.get("datos"), "borrado": bool(r.get("borrado")), "version": r["version"], "autor": r.get("autor"),
             "editado_por": r.get("editado_por")}
            for i, r in filas
        ],
        "hay_mas": len(filas) == PAGINA,
        "completo": completo,
    }


# ---------------------------------------------------------------------------
# Hogar
# ---------------------------------------------------------------------------
def _hash(codigo: str) -> str:
    return hashlib.sha256(codigo.encode()).hexdigest()


def _hogar_del_miembro(al, uid: str) -> tuple[dict, str, dict]:
    cuenta = c.cuenta_o_falla(al, uid)
    id_hogar = cuenta.get("hogar")
    esp = al.get("espacios", id_hogar) if id_hogar else None
    if not esp or uid not in esp.get("miembros", []):
        raise falla(409, "sin_hogar", "No estás en un hogar.")
    return cuenta, id_hogar, esp


@router.post("/hogar/crear")
def crear(sumar_anteriores: bool = Body(False, embed=True), p: Persona = Depends(persona_actual)):
    al = c.obtener_almacen()
    c.uso.permitir(al, lecturas=3, escrituras=3)
    id_hogar = uuid.uuid4().hex

    def correr(t):
        cuenta = t.get("cuentas", p.uid)
        if cuenta is None or cuenta.get("borrando"):
            raise falla(409, "sin_cuenta", "Iniciá sesión de nuevo.")
        if cuenta.get("hogar"):
            raise falla(409, "ya_tenes_hogar", "Ya estás en un hogar. Salí de ese para crear otro.")
        t.set("espacios", id_hogar, {"tipo": "hogar", "miembros": [p.uid], "nombres": {p.uid: cuenta["nombre"]}, "ex": [],
                                     "version": 0, "registros": 0, "creado": c.ahora_ms(), "creado_por": p.uid})
        cuenta["hogar"] = id_hogar
        t.set("cuentas", p.uid, cuenta)
        return cuenta

    cuenta = al.transaccion(correr)
    c.uso.registrar(al, lecturas=1, escrituras=2)
    if sumar_anteriores:
        copiar_gastos(al, c.espacio_personal(p.uid), id_hogar, de_autor=None, pagado_por=p.uid)
    return c.resumen_de_cuenta(al, p.uid, cuenta)


@router.post("/hogar/invitar")
def invitar(p: Persona = Depends(persona_actual)):
    """Un codigo de un solo uso que vence a los 7 dias. Se devuelve una sola
    vez: el servidor guarda solo su hash."""
    al = c.obtener_almacen()
    c.uso.permitir(al, lecturas=2, escrituras=2)
    cuenta, id_hogar, esp = _hogar_del_miembro(al, p.uid)
    hoy = c.UsoDiario.fecha()
    cuenta_inv = cuenta.get("invitaciones") or {}
    hechas = cuenta_inv.get("n", 0) if cuenta_inv.get("fecha") == hoy else 0
    if hechas >= c.TOPES["invitaciones_por_dia"]["valor"]:
        raise falla_tope("invitaciones_por_dia")
    codigo = secrets.token_urlsafe(16)
    vence = c.ahora_ms() + DIAS_INVITACION * 86_400_000
    al.set("invitaciones", _hash(codigo), {"hogar": id_hogar, "creada_por": p.uid, "invita": esp["nombres"].get(p.uid, p.nombre),
                                           "creada": c.ahora_ms(), "vence": vence, "usada_por": None, "anulada": False,
                                           "purgar_en": c.vence_en(DIAS_INVITACION + 30)})
    cuenta["invitaciones"] = {"fecha": hoy, "n": hechas + 1}
    al.set("cuentas", p.uid, cuenta)
    c.uso.registrar(al, lecturas=2, escrituras=2)
    return {"codigo": codigo, "id": _hash(codigo), "vence": vence}


@router.post("/hogar/invitaciones")
def invitaciones(p: Persona = Depends(persona_actual)):
    """Las invitaciones activas del hogar, para mostrarlas y poder anularlas."""
    al = c.obtener_almacen()
    c.uso.permitir(al, lecturas=20)
    _, id_hogar, _ = _hogar_del_miembro(al, p.uid)
    ahora = c.ahora_ms()
    filas = al.query("invitaciones", ("hogar", "==", id_hogar))
    c.uso.registrar(al, lecturas=len(filas) + 2)
    return {"invitaciones": [{"id": i, "invita": d["invita"], "vence": d["vence"]} for i, d in filas
                             if not d.get("usada_por") and not d.get("anulada") and d["vence"] > ahora]}


@router.post("/hogar/anular-invitacion")
def anular(id: str = Body(..., embed=True), p: Persona = Depends(persona_actual)):
    al = c.obtener_almacen()
    c.uso.permitir(al, lecturas=3, escrituras=1)
    _, id_hogar, _ = _hogar_del_miembro(al, p.uid)
    inv = al.get("invitaciones", id) if isinstance(id, str) and re.fullmatch(r"[0-9a-f]{64}", id) else None
    if inv is None or inv.get("hogar") != id_hogar:
        raise falla(404, "no_existe", MENSAJES_INVITACION["no_existe"])
    inv["anulada"] = True
    al.set("invitaciones", id, inv)
    c.uso.registrar(al, lecturas=3, escrituras=1)
    return {"anulada": True}


def _motivo_invitacion(inv: dict | None, esp: dict | None, uid: str) -> str | None:
    if inv is None or esp is None:
        return "no_existe"
    if inv.get("anulada"):
        return "anulada"
    if inv.get("usada_por"):
        return "ya_sos_miembro" if inv["usada_por"] == uid and uid in esp.get("miembros", []) else "usada"
    if inv["vence"] <= c.ahora_ms():
        return "vencida"
    if uid in esp.get("miembros", []):
        return "ya_sos_miembro"
    if len(esp.get("miembros", [])) >= c.TOPES["miembros_por_hogar"]["valor"]:
        return "lleno"
    return None


def _leer_invitacion(al, codigo) -> tuple[str | None, dict | None, dict | None]:
    if not isinstance(codigo, str) or not 10 <= len(codigo) <= 64:
        return None, None, None
    id_inv = _hash(codigo)
    inv = al.get("invitaciones", id_inv)
    esp = al.get("espacios", inv["hogar"]) if inv else None
    return id_inv, inv, esp


@router.post("/hogar/ver-invitacion")
def ver_invitacion(codigo: str = Body(..., embed=True), p: Persona = Depends(persona_actual)):
    al = c.obtener_almacen()
    c.uso.permitir(al, lecturas=3)
    _, inv, esp = _leer_invitacion(al, codigo)
    motivo = _motivo_invitacion(inv, esp, p.uid)
    cuenta = al.get("cuentas", p.uid) or {}
    c.uso.registrar(al, lecturas=3)
    if motivo:
        return {"valida": False, "motivo": motivo, "mensaje": MENSAJES_INVITACION[motivo]}
    return {"valida": True, "invita": inv["invita"], "miembros": len(esp["miembros"]),
            "otro_hogar": bool(cuenta.get("hogar")) and cuenta.get("hogar") != inv["hogar"]}


@router.post("/hogar/unirse")
def unirse(codigo: str = Body(...), sumar_anteriores: bool = Body(False), p: Persona = Depends(persona_actual)):
    al = c.obtener_almacen()
    c.uso.permitir(al, lecturas=5, escrituras=4)
    id_inv, inv, esp = _leer_invitacion(al, codigo)
    motivo = _motivo_invitacion(inv, esp, p.uid)
    if motivo:
        raise falla(409, motivo, MENSAJES_INVITACION[motivo])
    cuenta = c.cuenta_o_falla(al, p.uid)
    # Si estaba en otro hogar, sale de ese (la app ya se lo aviso).
    if cuenta.get("hogar") and cuenta["hogar"] != inv["hogar"]:
        quitar_miembro(al, cuenta["hogar"], p.uid)
    id_hogar = inv["hogar"]

    def correr(t):
        inv_t = t.get("invitaciones", id_inv)
        esp_t = t.get("espacios", id_hogar)
        cuenta_t = t.get("cuentas", p.uid)
        motivo_t = _motivo_invitacion(inv_t, esp_t, p.uid)
        if motivo_t:
            raise falla(409, motivo_t, MENSAJES_INVITACION[motivo_t])
        inv_t.update(usada_por=p.uid, usada_en=c.ahora_ms())
        t.set("invitaciones", id_inv, inv_t)
        esp_t["miembros"].append(p.uid)
        esp_t["ex"] = [u for u in esp_t.get("ex", []) if u != p.uid]
        esp_t["nombres"][p.uid] = cuenta_t["nombre"]
        t.set("espacios", id_hogar, esp_t)
        cuenta_t["hogar"] = id_hogar
        cuenta_t["hogares_anteriores"] = [h for h in cuenta_t.get("hogares_anteriores", []) if h != id_hogar]
        t.set("cuentas", p.uid, cuenta_t)
        return cuenta_t

    cuenta = al.transaccion(correr)
    c.uso.registrar(al, lecturas=5, escrituras=3)
    if sumar_anteriores:
        copiar_gastos(al, c.espacio_personal(p.uid), id_hogar, de_autor=None, pagado_por=p.uid)
    return c.resumen_de_cuenta(al, p.uid, cuenta)


def quitar_miembro(al, id_hogar: str, uid: str) -> None:
    """Saca a alguien del hogar: lo que cargo le queda como personal y tambien
    sigue en el hogar, para que el saldo no cambie. Sin miembros, el hogar se borra."""
    esp = al.get("espacios", id_hogar)
    if not esp or uid not in esp.get("miembros", []):
        return
    cuenta = al.get("cuentas", uid)
    if cuenta:
        c.asegurar_personal(al, uid, cuenta.get("nombre") or "Sin nombre")
        copiar_gastos(al, id_hogar, c.espacio_personal(uid), de_autor=uid, pagado_por=None)

    def correr(t):
        esp_t = t.get("espacios", id_hogar)
        cuenta_t = t.get("cuentas", uid)
        if esp_t is None:
            return []
        esp_t["miembros"] = [u for u in esp_t["miembros"] if u != uid]
        esp_t["ex"] = list(dict.fromkeys(esp_t.get("ex", []) + [uid]))
        t.set("espacios", id_hogar, esp_t)
        if cuenta_t and cuenta_t.get("hogar") == id_hogar:
            cuenta_t["hogar"] = None
            cuenta_t["hogares_anteriores"] = list(dict.fromkeys(cuenta_t.get("hogares_anteriores", []) + [id_hogar]))
            t.set("cuentas", uid, cuenta_t)
        return esp_t["miembros"]

    quedan = al.transaccion(correr)
    if not quedan:
        _borrar_hogar(al, id_hogar)


def _borrar_hogar(al, id_hogar: str) -> None:
    esp = al.get("espacios", id_hogar)
    if esp:
        for uid in esp.get("miembros", []):
            cuenta = al.get("cuentas", uid)
            if cuenta:
                c.asegurar_personal(al, uid, cuenta.get("nombre") or "Sin nombre")
                copiar_gastos(al, id_hogar, c.espacio_personal(uid), de_autor=uid, pagado_por=None)
                if cuenta.get("hogar") == id_hogar:
                    cuenta["hogar"] = None
                    al.set("cuentas", uid, cuenta)
        # Los que ya habian salido dejan de tenerlo entre sus hogares anteriores.
        for uid in esp.get("ex", []):
            cuenta = al.get("cuentas", uid)
            if cuenta and id_hogar in cuenta.get("hogares_anteriores", []):
                cuenta["hogares_anteriores"] = [h for h in cuenta["hogares_anteriores"] if h != id_hogar]
                al.set("cuentas", uid, cuenta)
    al.borrar_muchos("invitaciones", [i for i, _ in al.query("invitaciones", ("hogar", "==", id_hogar))])
    borrar_espacio(al, id_hogar)


@router.post("/hogar/sacar")
def sacar(uid: str = Body(..., embed=True), p: Persona = Depends(persona_actual)):
    al = c.obtener_almacen()
    c.uso.permitir(al, lecturas=50, escrituras=50)
    _, id_hogar, esp = _hogar_del_miembro(al, p.uid)
    if uid == p.uid:
        raise falla(422, "sos_vos", "Para irte del hogar usá \"Salir del hogar\".")
    if uid not in esp.get("miembros", []):
        raise falla(404, "no_es_miembro", "Esa persona ya no está en el hogar.")
    quitar_miembro(al, id_hogar, uid)
    return c.resumen_de_cuenta(al, p.uid, al.get("cuentas", p.uid))


@router.post("/hogar/salir")
def salir(p: Persona = Depends(persona_actual)):
    al = c.obtener_almacen()
    c.uso.permitir(al, lecturas=50, escrituras=50)
    _, id_hogar, _ = _hogar_del_miembro(al, p.uid)
    quitar_miembro(al, id_hogar, p.uid)
    return c.resumen_de_cuenta(al, p.uid, al.get("cuentas", p.uid))


@router.post("/hogar/borrar")
def borrar(p: Persona = Depends(persona_actual)):
    al = c.obtener_almacen()
    c.uso.permitir(al, lecturas=100, escrituras=100)
    _, id_hogar, _ = _hogar_del_miembro(al, p.uid)
    _borrar_hogar(al, id_hogar)
    return c.resumen_de_cuenta(al, p.uid, al.get("cuentas", p.uid))


def quitar_por_borrado(al, id_hogar: str, uid: str) -> None:
    """Al borrar una cuenta: en el hogar se borra lo que cargo, y en lo demas su
    uid pasa a un "ex miembro", para que el saldo de los otros siga cerrando."""
    esp = al.get("espacios", id_hogar)
    if not esp:
        return
    otros = [u for u in esp.get("miembros", []) if u != uid]
    if not otros:
        borrar_espacio(al, id_hogar)
        al.borrar_muchos("invitaciones", [i for i, _ in al.query("invitaciones", ("hogar", "==", id_hogar))])
        return
    filas = _leer_todos(al, id_hogar)
    n_ex = sum(1 for _, r in filas if r.get("tipo") == "ex_miembro" and not r.get("borrado")) + 1
    ex_uid = f"ex_{n_ex}"
    cambios: list[tuple[str, str, dict | None, bool]] = []
    for id_reg, reg in filas:
        # Su uid tampoco queda como "quien lo cambio por ultima vez".
        edito = reg.get("editado_por") == uid
        if reg.get("borrado"):
            if edito:
                cambios.append((id_reg, reg["tipo"], None, True))
            continue
        if reg.get("autor") == uid:
            cambios.append((id_reg, reg["tipo"], None, True))
            continue
        d = reg.get("datos") or {}
        nuevo = json.loads(json.dumps(d).replace(json.dumps(uid), json.dumps(ex_uid))) if uid in json.dumps(d) else None
        if nuevo is not None and nuevo != d:
            cambios.append((id_reg, reg["tipo"], nuevo, False))
        elif edito:
            cambios.append((id_reg, reg["tipo"], d, False))
    cambios.append((ex_uid, "ex_miembro", {"id": ex_uid, "nombre": f"Ex miembro {n_ex}" if n_ex > 1 else "Ex miembro"}, False))
    for i in range(0, len(cambios), TANDA_COPIA):
        escribir(al, id_hogar, cambios[i : i + TANDA_COPIA], autor="")

    def correr(t):
        esp_t = t.get("espacios", id_hogar)
        if esp_t is None:
            return
        esp_t["miembros"] = [u for u in esp_t["miembros"] if u != uid]
        esp_t["ex"] = [ex_uid if u == uid else u for u in esp_t.get("ex", []) if u != uid] + [ex_uid]
        esp_t["ex"] = list(dict.fromkeys(esp_t["ex"]))
        esp_t["nombres"].pop(uid, None)
        esp_t["nombres"][ex_uid] = "Ex miembro" if n_ex == 1 else f"Ex miembro {n_ex}"
        t.set("espacios", id_hogar, esp_t)

    al.transaccion(correr)
    c.uso.registrar(al, lecturas=len(filas) + 2, escrituras=len(cambios) + 1)

