"""Gastos especiales (openspec gasto-especial): un viaje o una salida con amigos,
aparte de los gastos diarios, compartido con un link y sin cuenta.

- Un documento por gasto especial en `especiales/{id}`, con los participantes,
  los gastos y los pagos adentro: abrirlo es una lectura; cada cambio, una
  transaccion de una lectura y una escritura.
- El link es `/especial/<id>#<clave>`. La clave va en el fragmento, que el
  navegador no manda al pedir la pagina; la app la manda en `X-Clave-Especial`.
  Aca se guarda solo su sha256. Clave equivocada o id inexistente: el mismo 404.
- La app manda operaciones (anotar, editar, borrar, saldar, sumarme, cerrar,
  reabrir...) que se aplican sobre la ultima version, asi dos personas que
  anotan a la vez no se pisan.
- Topes en cuenta.TOPES y el uso diario compartido con las cuentas. Sin uso
  180 dias, se borra. Todo detras de ESPECIALES_ACTIVOS.
- Nada de esto consulta BigQuery. No se registran nombres ni montos.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import re
import secrets
import string
import threading
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request

import cuenta as c

router = APIRouter()

DIAS_SIN_USO = 180
# Abrirlo renueva el borrado solo si faltan menos de esto: asi abrir no escribe cada vez.
RENOVAR_SI_FALTAN_DIAS = 170
LARGO_NOMBRE = 40
LARGO_PARTICIPANTE = 30
LARGO_DESCRIPCION = 60
MINIMO_PARTICIPANTES = 1
MONTO_MAXIMO = 1e9

_ID_REGISTRO = re.compile(r"^[A-Za-z0-9_-]{1,40}$")
_ID_ESPECIAL = re.compile(r"^[A-Za-z0-9]{12}$")
_FECHA = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_BASE62 = string.ascii_letters + string.digits

NO_ENCONTRADO = "El link no es válido o el gasto especial ya no existe."


def activos() -> bool:
    return os.getenv("ESPECIALES_ACTIVOS") == "1"


def requiere_activos() -> None:
    if not activos():
        raise HTTPException(404, detail={"activo": False})


def _no_encontrado() -> HTTPException:
    return c.falla(404, "no_encontrado", NO_ENCONTRADO)


def _invalido(mensaje: str, motivo: str = "invalido") -> HTTPException:
    return c.falla(422, motivo, mensaje)


def hash_clave(clave: str) -> str:
    return hashlib.sha256(clave.encode()).hexdigest()


def _clave_correcta(doc: dict | None, clave: str | None) -> bool:
    if not doc or not clave or len(clave) > 64:
        return False
    return hmac.compare_digest(doc.get("clave_hash", ""), hash_clave(clave))


def _ahora() -> datetime:
    return datetime.now(timezone.utc)


# ---------------------------------------------------------------------------
# Topes en memoria: creaciones por IP por dia, por instancia (como senales.py)
# ---------------------------------------------------------------------------
class CreacionesPorIP:
    def __init__(self):
        self._candado = threading.Lock()
        self.reiniciar()

    def reiniciar(self):
        self._dia = None
        self._por_ip: dict[str, int] = {}

    def aceptar(self, ip: str, ahora: float | None = None) -> bool:
        dia = c.UsoDiario.fecha(ahora)
        with self._candado:
            if dia != self._dia:
                self._dia, self._por_ip = dia, {}
            n = self._por_ip.get(ip, 0)
            if n >= c.TOPES["especiales_por_ip_por_dia"]["valor"]:
                return False
            self._por_ip[ip] = n + 1
            return True


class PurgaDiaria:
    """Una vez por dia y por instancia, al usar un gasto especial: borra los vencidos."""

    def __init__(self):
        self._ultima = None
        self._candado = threading.Lock()

    def quizas(self, al, ahora: float | None = None) -> None:
        dia = c.UsoDiario.fecha(ahora)
        with self._candado:
            if self._ultima == dia:
                return
            self._ultima = dia
        c.purgar_vencidos(al, "especiales")


creaciones = CreacionesPorIP()
purga = PurgaDiaria()


def _ip(request: Request) -> str:
    reenviada = request.headers.get("x-forwarded-for", "")
    return reenviada.split(",")[0].strip() or (request.client.host if request.client else "")


async def cuerpo_json(request: Request) -> dict:
    """El cuerpo, con tope de tamaño antes de leerlo como JSON."""
    crudo = await request.body()
    if len(crudo) > c.TOPES["bytes_por_cambio_especial"]["valor"]:
        raise c.falla_tope("bytes_por_cambio_especial", 413)
    try:
        datos = json.loads(crudo or b"{}")
    except ValueError:
        raise _invalido("No se entendió el pedido.")
    if not isinstance(datos, dict):
        raise _invalido("No se entendió el pedido.")
    return datos


# ---------------------------------------------------------------------------
# Validacion
# ---------------------------------------------------------------------------
def _texto(valor, largo: int, que: str) -> str:
    if not isinstance(valor, str):
        raise _invalido(f"Falta {que}.")
    limpio = " ".join(valor.split())
    if not 1 <= len(limpio) <= largo:
        raise _invalido(f"{que[0].upper()}{que[1:]} tiene que tener entre 1 y {largo} letras.")
    return limpio


def _monto(valor) -> float:
    if isinstance(valor, bool) or not isinstance(valor, (int, float)) or not 0.01 <= valor <= MONTO_MAXIMO:
        raise _invalido("El monto tiene que ser mayor que cero.")
    return round(float(valor), 2)


def _fecha(valor) -> str:
    if not isinstance(valor, str) or not _FECHA.match(valor):
        raise _invalido("La fecha no es válida.")
    try:
        date.fromisoformat(valor)
    except ValueError:
        raise _invalido("La fecha no es válida.")
    return valor


def _id_registro(valor) -> str:
    if not isinstance(valor, str) or not _ID_REGISTRO.match(valor):
        raise _invalido("Falta el id.")
    return valor


def _nuevo_id_participante(doc: dict) -> str:
    usados = {p["id"] for p in doc["participantes"]}
    while True:
        nuevo = secrets.token_hex(4)
        if nuevo not in usados:
            return nuevo


def _nombre_libre(doc: dict, nombre: str) -> None:
    if any(p["nombre"].casefold() == nombre.casefold() for p in doc["participantes"]):
        raise _invalido(f"Ya hay alguien que se llama «{nombre}» en la lista.", "nombre_repetido")


def _gasto_valido(doc: dict, g) -> dict:
    if not isinstance(g, dict):
        raise _invalido("Falta el gasto.")
    ids = {p["id"] for p in doc["participantes"]}
    pago_de = g.get("pago_de")
    if pago_de not in ids:
        raise _invalido("Elegí quién pagó.")
    entre = g.get("entre")
    if not isinstance(entre, list) or not entre or len(entre) != len(set(entre)) or not all(e in ids for e in entre):
        raise _invalido("Elegí entre quiénes se reparte.")
    return {
        "descripcion": _texto(g.get("descripcion"), LARGO_DESCRIPCION, "la descripción"),
        "monto": _monto(g.get("monto")),
        "fecha": _fecha(g.get("fecha")),
        "pago_de": pago_de,
        "entre": entre,
    }


def _pago_valido(doc: dict, p) -> dict:
    if not isinstance(p, dict):
        raise _invalido("Falta el pago.")
    ids = {x["id"] for x in doc["participantes"]}
    if p.get("de") not in ids or p.get("a") not in ids or p.get("de") == p.get("a"):
        raise _invalido("Elegí quién le paga a quién.")
    return {"de": p["de"], "a": p["a"], "monto": _monto(p.get("monto")), "fecha": _fecha(p.get("fecha"))}


# ---------------------------------------------------------------------------
# Lo que ve la app (sin el hash de la clave ni la fecha de borrado)
# ---------------------------------------------------------------------------
def publico(id_especial: str, doc: dict) -> dict:
    gastos = [{"id": i, **g} for i, g in doc.get("gastos", {}).items()]
    gastos.sort(key=lambda g: (g["fecha"], g.get("creado", 0)), reverse=True)
    pagos = [{"id": i, **p} for i, p in doc.get("pagos", {}).items()]
    pagos.sort(key=lambda p: (p["fecha"], p.get("creado", 0)), reverse=True)
    return {
        "id": id_especial,
        "nombre": doc["nombre"],
        "cerrado": bool(doc.get("cerrado")),
        "version": doc.get("version", 0),
        "actualizado": doc.get("actualizado"),
        "participantes": doc["participantes"],
        "gastos": gastos,
        "pagos": pagos,
    }


# ---------------------------------------------------------------------------
# Operaciones
# ---------------------------------------------------------------------------
def _sin_cerrar(doc: dict) -> None:
    if doc.get("cerrado"):
        raise c.falla(409, "cerrado", "Este gasto especial está terminado. Reabrilo para anotar o cambiar gastos.")


def _sumar_a_los_de_todos(gastos: dict, anteriores: list, nuevo: str, ahora_ms: int) -> None:
    """Quien llega tarde entra en los gastos que eran entre todos los que ya estaban,
    y en ningun otro (openspec cuentas-compartidas-con-estilo-nuevo)."""
    todos = {p["id"] for p in anteriores}
    for g in gastos.values():
        if todos <= set(g["entre"]):
            g["entre"] = [*g["entre"], nuevo]
            g["actualizado"] = ahora_ms


def aplicar(doc: dict, op: dict, ahora_ms: int) -> None:
    """Aplica una operacion sobre el documento (en el lugar). Falla con un motivo legible."""
    tipo = op.get("op")
    gastos = doc.setdefault("gastos", {})
    pagos = doc.setdefault("pagos", {})
    if tipo == "anotar":
        _sin_cerrar(doc)
        g = op.get("gasto") or {}
        id_g = _id_registro(g.get("id") if isinstance(g, dict) else None)
        if id_g in gastos:
            return  # el mismo pedido repetido (se corto la red): ya esta anotado
        if len(gastos) >= c.TOPES["gastos_por_especial"]["valor"]:
            raise c.falla_tope("gastos_por_especial", 409)
        gastos[id_g] = {**_gasto_valido(doc, g), "creado": ahora_ms, "actualizado": ahora_ms}
    elif tipo == "editar":
        _sin_cerrar(doc)
        g = op.get("gasto") or {}
        id_g = _id_registro(g.get("id") if isinstance(g, dict) else None)
        if id_g not in gastos:
            raise c.falla(404, "gasto_borrado", "Ese gasto ya se borró.")
        gastos[id_g] = {**_gasto_valido(doc, g), "creado": gastos[id_g].get("creado", ahora_ms), "actualizado": ahora_ms}
    elif tipo == "borrar":
        _sin_cerrar(doc)
        gastos.pop(_id_registro(op.get("id")), None)
    elif tipo == "saldar":
        p = op.get("pago") or {}
        id_p = _id_registro(p.get("id") if isinstance(p, dict) else None)
        if id_p in pagos:
            return
        if len(pagos) >= c.TOPES["gastos_por_especial"]["valor"]:
            raise c.falla_tope("gastos_por_especial", 409)
        pagos[id_p] = {**_pago_valido(doc, p), "creado": ahora_ms}
    elif tipo == "borrar_pago":
        pagos.pop(_id_registro(op.get("id")), None)
    elif tipo == "sumarme":
        nombre = _texto(op.get("nombre"), LARGO_PARTICIPANTE, "el nombre")
        _nombre_libre(doc, nombre)
        if len(doc["participantes"]) >= c.TOPES["participantes_por_especial"]["valor"]:
            raise c.falla_tope("participantes_por_especial", 409)
        nuevo = _nuevo_id_participante(doc)
        if op.get("a_los_anteriores") is True and not doc.get("cerrado"):
            _sumar_a_los_de_todos(gastos, doc["participantes"], nuevo, ahora_ms)
        doc["participantes"].append({"id": nuevo, "nombre": nombre})
    elif tipo == "cerrar":
        doc["cerrado"] = True
    elif tipo == "reabrir":
        doc["cerrado"] = False
    else:
        raise _invalido("No se entendió el cambio.")


# ---------------------------------------------------------------------------
# Rutas
# ---------------------------------------------------------------------------
@router.get("/especiales/estado")
def estado():
    return {"activo": activos()}


@router.post("/especiales", dependencies=[Depends(requiere_activos)])
def crear(request: Request, datos: dict = Depends(cuerpo_json)):
    nombre = _texto(datos.get("nombre"), LARGO_NOMBRE, "el nombre")
    crudos = datos.get("participantes")
    if not isinstance(crudos, list) or len(crudos) < MINIMO_PARTICIPANTES:
        raise _invalido("Falta tu nombre.")
    if len(crudos) > c.TOPES["participantes_por_especial"]["valor"]:
        raise c.falla_tope("participantes_por_especial", 422)
    doc = {"participantes": []}
    for crudo in crudos:
        n = _texto(crudo, LARGO_PARTICIPANTE, "cada nombre")
        _nombre_libre(doc, n)
        doc["participantes"].append({"id": _nuevo_id_participante(doc), "nombre": n})
    if not creaciones.aceptar(_ip(request)):
        raise c.falla_tope("especiales_por_ip_por_dia")
    al = c.obtener_almacen()
    c.uso.permitir(al, lecturas=1, escrituras=1)
    clave = secrets.token_urlsafe(16)[:22]  # 132 bits
    ahora_ms = c.ahora_ms()
    while True:
        id_especial = "".join(secrets.choice(_BASE62) for _ in range(12))
        if al.get("especiales", id_especial) is None:
            break
    doc.update(
        clave_hash=hash_clave(clave), nombre=nombre, cerrado=False, creado=ahora_ms, actualizado=ahora_ms,
        version=1, purgar_en=_ahora() + timedelta(days=DIAS_SIN_USO), gastos={}, pagos={},
    )
    al.set("especiales", id_especial, doc)
    c.uso.registrar(al, lecturas=1, escrituras=1)
    purga.quizas(al)
    return {"id": id_especial, "clave": clave, "especial": publico(id_especial, doc)}


def _id_especial(id_especial: str) -> str:
    if not _ID_ESPECIAL.match(id_especial):
        raise _no_encontrado()
    return id_especial


@router.get("/especiales/{id_especial}", dependencies=[Depends(requiere_activos)])
def leer(id_especial: str, request: Request):
    _id_especial(id_especial)
    al = c.obtener_almacen()
    c.uso.permitir(al, lecturas=1, escrituras=1)
    doc = al.get("especiales", id_especial)
    if not _clave_correcta(doc, request.headers.get("x-clave-especial")):
        c.uso.registrar(al, lecturas=1)
        raise _no_encontrado()
    escrituras = 0
    purgar_en = doc.get("purgar_en")
    if purgar_en is None or purgar_en < _ahora() + timedelta(days=RENOVAR_SI_FALTAN_DIAS):
        doc["purgar_en"] = _ahora() + timedelta(days=DIAS_SIN_USO)
        al.set("especiales", id_especial, doc)
        escrituras = 1
    c.uso.registrar(al, lecturas=1, escrituras=escrituras)
    purga.quizas(al)
    return publico(id_especial, doc)


@router.post("/especiales/{id_especial}/cambios", dependencies=[Depends(requiere_activos)])
def cambiar(id_especial: str, request: Request, op: dict = Depends(cuerpo_json)):
    _id_especial(id_especial)
    clave = request.headers.get("x-clave-especial")
    al = c.obtener_almacen()
    c.uso.permitir(al, lecturas=1, escrituras=1)

    def en_transaccion(t):
        doc = t.get("especiales", id_especial)
        if not _clave_correcta(doc, clave):
            raise _no_encontrado()
        ahora_ms = c.ahora_ms()
        aplicar(doc, op, ahora_ms)
        doc.update(version=doc.get("version", 0) + 1, actualizado=ahora_ms, purgar_en=_ahora() + timedelta(days=DIAS_SIN_USO))
        t.set("especiales", id_especial, doc)
        return doc

    try:
        doc = al.transaccion(en_transaccion)
    except HTTPException:
        c.uso.registrar(al, lecturas=1)
        raise
    c.uso.registrar(al, lecturas=1, escrituras=1)
    return publico(id_especial, doc)


def reiniciar_para_tests() -> None:
    creaciones.reiniciar()
    globals()["purga"] = PurgaDiaria()
