"""Aviso de promo bancaria (openspec aviso-de-promo-bancaria).

Un aviso por semana al telefono, el dia de la mejor promo de los bancos y super
que la persona marco. Sin cuenta: la direccion de avisos del telefono es la llave.

- AVISOS_PROMOS: vacio (apagado), "prueba" o "1". Apagado, guardar y consultar
  responden 404 {"activo": false} y no sale ningun envio; borrar anda siempre.
  En prueba la app lo ofrece solo a quien ya prueba las cuentas, con 10 lugares.
- Se guarda lo minimo, en la coleccion "avisos_promos" (el documento se llama
  con el SHA-256 de la direccion). Ni zona, ni nombre, ni cuenta, ni IP.
- En los registros van cantidades y codigos de estado: nunca la direccion, las
  claves ni los bancos.
- Nada de esto consulta BigQuery.

La regla de que promo se avisa esta tambien en frontend/src/utils/avisoDePromo.ts
y las dos se prueban con fixtures/aviso_de_promo.json.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import secrets
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from urllib.parse import quote, urlsplit
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field
from typing import Callable, Optional

import cuenta
import promos_bancarias

router = APIRouter()

# ---------------------------------------------------------------------------
# La regla
# ---------------------------------------------------------------------------
DIAS_DE_REVISION = 31  # con la revision mas vieja que esto, la promo no se avisa
DIAS_ENTRE_AVISOS = 6  # despues de un aviso, el que sigue cae recien a los seis dias
DIAS_DE_VENTANA = 7
DIAS = promos_bancarias.DIAS  # lunes primero, como date.weekday()

_NOMBRES = {
    "La Anonima": "La Anónima",
    "Topsy (La Anonima)": "Topsy (La Anónima)",
    "Bomba (La Anonima)": "Bomba (La Anónima)",
    "Changomas": "Changomás",
    "SuperChangomas": "SuperChangomás",
    "HiperChangomas": "HiperChangomás",
    "Dia": "Día",
    "Comodin": "Comodín",
    "Maxi Comodin": "Maxi Comodín",
    "La Agricola Regional": "La Agrícola Regional",
}


def nombre_cadena(cadena: str) -> str:
    """Como se escribe en pantalla (frontend/src/utils/nombres.ts)."""
    return _NOMBRES.get(cadena, cadena)


def super_del_aviso(promo: dict, prefs: dict, fecha: date) -> str | None:
    """El super en que esa promo sirve ese dia para el aviso, o None."""
    if promo["entidad"] not in prefs["bancos"]:
        return None
    if promo.get("segmento") and promo["segmento"] not in prefs["segmentos"]:
        return None
    if promo["canal"] == "online" or promo.get("rubros"):
        return None
    texto = fecha.isoformat()
    if not promo["vigente_desde"] <= texto <= promo["vigente_hasta"]:
        return None
    if promo["revisada"] < (fecha - timedelta(days=DIAS_DE_REVISION)).isoformat():
        return None
    if DIAS[fecha.weekday()] not in promo["dias"]:
        return None
    return next((c for c in promo["cadenas"] if c in prefs["cadenas"]), None)


def _orden(elegida: dict) -> tuple:
    promo = elegida["promo"]
    tope = promo.get("tope")  # sin tope es el mayor
    return (-promo["porcentaje"], -(float("inf") if tope is None else tope), elegida["fecha"], promo["id"])


def elegir_promo(promos: list[dict], prefs: dict, hoy: str, ultimo_aviso: str | None) -> dict | None:
    """{"promo", "fecha", "cadena"} del proximo aviso, o None. Se avisa el dia en
    que la fecha es hoy. La ventana empieza hoy o, si ya hubo un aviso, a los
    seis dias de ese."""
    desde = date.fromisoformat(hoy)
    if ultimo_aviso:
        desde = max(desde, date.fromisoformat(ultimo_aviso) + timedelta(days=DIAS_ENTRE_AVISOS))
    candidatas = []
    for i in range(DIAS_DE_VENTANA):
        fecha = desde + timedelta(days=i)
        if prefs.get("dia") and DIAS[fecha.weekday()] != prefs["dia"]:
            continue
        for promo in promos:
            cadena = super_del_aviso(promo, prefs, fecha)
            if cadena:
                candidatas.append({"promo": promo, "fecha": fecha.isoformat(), "cadena": cadena})
    return min(candidatas, key=_orden) if candidatas else None


def _porcentaje(valor) -> str:
    return f"{valor:g}".replace(".", ",")


def texto_del_aviso(elegida: dict) -> dict:
    promo = elegida["promo"]
    como = "Te lo devuelven después" if promo["tipo"] == "reintegro" else "Descuento en caja"
    return {
        "titulo": f"Hoy, {_porcentaje(promo['porcentaje'])} % en {nombre_cadena(elegida['cadena'])} con {promo['entidad']}",
        "cuerpo": f"{como}. Tocá para ver la promo.",
        "url": f"/?aviso={quote(promo['id'], safe='')}&dia={elegida['fecha']}",
    }


# ---------------------------------------------------------------------------
# Interruptor, topes y reloj
# ---------------------------------------------------------------------------
COLECCION = "avisos_promos"
CONTADOR = ("estado", "avisos_promos")
TOPE_TELEFONOS = {"prendido": 2000, "prueba": 10}
TOPE_GUARDAR_POR_HORA = 20
TOPE_CONSULTAS_POR_HORA = 120
DIAS_SIN_ABRIR = 180
DIAS_ENTRE_RENOVACIONES = 7
_ARGENTINA = ZoneInfo("America/Argentina/Buenos_Aires")


def modo() -> str:
    """"prendido" (AVISOS_PROMOS=1), "prueba" o "apagado"."""
    valor = os.getenv("AVISOS_PROMOS", "")
    return "prendido" if valor == "1" else "prueba" if valor == "prueba" else "apagado"


def ahora() -> datetime:
    return datetime.now(_ARGENTINA)


def _hoy() -> date:
    return ahora().date()


def _clave_publica() -> str | None:
    return os.getenv("AVISOS_VAPID_PUBLICA") or None


def requiere_activos() -> None:
    if modo() == "apagado" or not _clave_publica():
        raise HTTPException(404, detail={"activo": False})


class PorHora:
    """Pedidos por conexion en la hora, en memoria. No guarda la IP: un resumen
    con una sal que se pierde al reiniciar."""

    def __init__(self, tope: int):
        self.tope = tope
        self._candado = threading.Lock()
        self._sal = secrets.token_bytes(16)
        self.reiniciar()

    def reiniciar(self) -> None:
        self._hora = None
        self._cuenta: dict[bytes, int] = {}

    def aceptar(self, ip: str) -> bool:
        hora = int(time.time() // 3600)
        clave = hashlib.sha256(self._sal + ip.encode()).digest()
        with self._candado:
            if hora != self._hora:
                self._hora, self._cuenta = hora, {}
            n = self._cuenta.get(clave, 0)
            if n >= self.tope:
                return False
            self._cuenta[clave] = n + 1
            return True


guardados_por_hora = PorHora(TOPE_GUARDAR_POR_HORA)
consultas_por_hora = PorHora(TOPE_CONSULTAS_POR_HORA)


def _frenar(request: Request, contador: PorHora) -> None:
    # El ultimo de x-forwarded-for es el que agrega Google; los de antes los escribe quien llama.
    reenviada = request.headers.get("x-forwarded-for", "")
    ip = reenviada.split(",")[-1].strip() or (request.client.host if request.client else "")
    if not contador.aceptar(ip):
        raise HTTPException(429, detail={"motivo": "muchos_pedidos", "mensaje": "Hubo muchos pedidos seguidos. Probá de nuevo en un rato."})


# ---------------------------------------------------------------------------
# La direccion de avisos
#
# El servidor le manda un pedido a la direccion que recibe: solo https y los
# servicios de avisos de los cuatro navegadores.
#   Apple      *.push.apple.com          developer.apple.com, "Sending web push notifications in web apps and browsers"
#   Google     fcm.googleapis.com        firebase.google.com/docs/cloud-messaging/network-configuration
#   Microsoft  *.notify.windows.com      learn.microsoft.com, configuracion de firewall de WNS
#   Mozilla    *.push.services.mozilla.com (updates.push.services.mozilla.com)
# ---------------------------------------------------------------------------
_SERVIDORES = ("fcm.googleapis.com",)
_DOMINIOS = (".push.apple.com", ".notify.windows.com", ".push.services.mozilla.com")


def direccion_valida(direccion: str) -> bool:
    if not direccion.isascii() or not direccion.isprintable() or " " in direccion or "\\" in direccion:
        return False
    try:
        partes = urlsplit(direccion)
    except ValueError:
        return False
    # Sin usuario ni otro puerto: el host tiene que ser todo lo que hay.
    if partes.scheme != "https" or not re.fullmatch(r"[A-Za-z0-9.-]+(:443)?", partes.netloc):
        return False
    host = partes.hostname or ""
    return host in _SERVIDORES or host.endswith(_DOMINIOS)


def _id(direccion: str) -> str:
    return hashlib.sha256(direccion.encode()).hexdigest()


# ---------------------------------------------------------------------------
# Guardar, consultar y borrar
# ---------------------------------------------------------------------------
_CLAVE = r"^[A-Za-z0-9_\-+/=]{16,200}$"


class _Estricto(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Claves(_Estricto):
    p256dh: str = Field(..., pattern=_CLAVE)
    auth: str = Field(..., pattern=_CLAVE)


class Direccion(_Estricto):
    direccion: str = Field(..., max_length=1000)


class Guardar(Direccion):
    claves: Claves
    bancos: list[str] = Field(..., max_length=40)
    segmentos: list[str] = Field(..., max_length=10)
    cadenas: list[str] = Field(..., max_length=40)
    dia: Optional[str] = Field(None, max_length=10)
    # La direccion anterior de este telefono, si la perdio y se anota de nuevo.
    reemplaza: Optional[str] = Field(None, max_length=1000)


def _promos() -> list[dict]:
    """Todas las del archivo, con la revision confirmada por el vigilante."""
    return promos_bancarias.con_revision(promos_bancarias.leer(), promos_bancarias.confirmadas(), _hoy())


def _conocidos(promos: list[dict], campo: str, guardados: list[str]) -> set[str]:
    # Lo ya guardado sigue valiendo: un banco sin promos este mes no se rechaza.
    return {p[campo] for p in promos if p.get(campo)} | set(guardados)


def _cantidad(contador: dict | None) -> int:
    return max(0, int((contador or {}).get("cantidad", 0)))


@router.get("/avisos/estado")
def estado():
    activo = _clave_publica() is not None
    return {"activo": activo and modo() == "prendido", "prueba": activo and modo() == "prueba", "clave_publica": _clave_publica() if modo() != "apagado" else None}


@router.post("/avisos/guardar")
def guardar(datos: Guardar, request: Request, _=Depends(requiere_activos)):
    _frenar(request, guardados_por_hora)
    if not direccion_valida(datos.direccion):
        raise HTTPException(422, detail={"motivo": "direccion", "mensaje": "Ese teléfono no se puede avisar."})
    if datos.dia is not None and datos.dia not in DIAS:
        raise HTTPException(422, detail={"motivo": "dia", "mensaje": "Ese día no existe."})
    al = cuenta.obtener_almacen()
    id_doc = _id(datos.direccion)
    id_anterior = _id(datos.reemplaza) if datos.reemplaza and datos.reemplaza != datos.direccion else None
    promos = _promos()
    tope = TOPE_TELEFONOS[modo()]
    hoy = _hoy().isoformat()

    def escribir(t):
        doc = t.get(COLECCION, id_doc)
        anterior = t.get(COLECCION, id_anterior) if id_anterior else None
        cantidad = _cantidad(t.get(*CONTADOR))
        if doc is None and anterior is None and cantidad >= tope:
            raise HTTPException(429, detail={"motivo": "lleno", "mensaje": "Ya no quedan lugares para los avisos."})
        previo = doc or anterior or {}
        bancos = _conocidos(promos, "entidad", previo.get("bancos", []))
        segmentos = _conocidos(promos, "segmento", previo.get("segmentos", []))
        if not set(datos.bancos) <= bancos or not set(datos.segmentos) <= segmentos:
            raise HTTPException(422, detail={"motivo": "banco", "mensaje": "Ese banco o billetera no está en las promos."})
        t.set(COLECCION, id_doc, {
            "direccion": datos.direccion,
            "p256dh": datos.claves.p256dh,
            "auth": datos.claves.auth,
            "bancos": sorted(set(datos.bancos)),
            "segmentos": sorted(set(datos.segmentos)),
            "cadenas": sorted(set(datos.cadenas) & promos_bancarias.CADENAS_CONOCIDAS),
            "dia": datos.dia,
            "ultimo_aviso": previo.get("ultimo_aviso"),
            "renovado": hoy,
        })
        if anterior is not None:
            t.delete(COLECCION, id_anterior)
        nueva = cantidad + (1 if doc is None else 0) - (1 if anterior is not None else 0)
        if nueva != cantidad:
            t.set(*CONTADOR, {"cantidad": max(0, nueva)})
        return previo.get("ultimo_aviso")

    return {"guardado": True, "ultimo_aviso": al.transaccion(escribir)}


@router.post("/avisos/mio")
def mio(datos: Direccion, request: Request, _=Depends(requiere_activos)):
    """El ultimo aviso, para que la linea diga lo mismo que el envio. De paso
    renueva la fecha, como mucho una vez por semana."""
    _frenar(request, consultas_por_hora)
    al = cuenta.obtener_almacen()
    id_doc = _id(datos.direccion)
    doc = al.get(COLECCION, id_doc)
    if doc is None:
        return {"existe": False, "ultimo_aviso": None}
    hoy = _hoy()
    if doc.get("renovado", "") <= (hoy - timedelta(days=DIAS_ENTRE_RENOVACIONES)).isoformat():
        al.transaccion(lambda t: _cambiar(t, id_doc, renovado=hoy.isoformat()))
    return {"existe": True, "ultimo_aviso": doc.get("ultimo_aviso")}


@router.post("/avisos/borrar")
def borrar(datos: Direccion):
    """Anda siempre, tambien apagado: cada uno puede borrar lo suyo."""
    borrar_documento(cuenta.obtener_almacen(), _id(datos.direccion))
    return {"borrado": True}


def _cambiar(t, id_doc: str, **campos) -> None:
    doc = t.get(COLECCION, id_doc)
    if doc is not None:
        t.set(COLECCION, id_doc, {**doc, **campos})


def borrar_documento(al, id_doc: str) -> None:
    def quitar(t):
        doc = t.get(COLECCION, id_doc)
        if doc is None:
            return
        cantidad = _cantidad(t.get(*CONTADOR))
        t.delete(COLECCION, id_doc)
        t.set(*CONTADOR, {"cantidad": max(0, cantidad - 1)})

    al.transaccion(quitar)


# ---------------------------------------------------------------------------
# El envio: lo dispara una tarea de Cloud Scheduler a las 9 y a las 9:30
# ---------------------------------------------------------------------------
def _verificar_con_google(token: str) -> dict:
    from google.oauth2 import id_token

    return id_token.verify_oauth2_token(token, cuenta._PedidoConCache(), audience=os.environ["AVISOS_AUDIENCIA"])


# Los tests y el recorrido local lo reemplazan por uno que no va a la red.
verificador: Callable[[str], dict] = _verificar_con_google


def es_la_tarea(request: Request) -> None:
    """Solo la identidad creada para esto, que no tiene ningun permiso."""
    rechazo = HTTPException(401, detail={"motivo": "sin_identidad"})
    identidad = os.getenv("AVISOS_IDENTIDAD")
    encabezado = request.headers.get("authorization", "")
    if not identidad or not os.getenv("AVISOS_AUDIENCIA") or not encabezado.lower().startswith("bearer "):
        raise rechazo
    try:
        datos = verificador(encabezado[7:].strip())
    except Exception:
        raise rechazo from None
    if datos.get("email") != identidad or datos.get("email_verified") is not True:
        raise rechazo


def _sesion_sin_redirecciones():
    import requests

    class Sesion(requests.Session):
        def request(self, *args, **kwargs):
            kwargs["allow_redirects"] = False
            return super().request(*args, **kwargs)

    return Sesion()


def _enviar_con_webpush(suscripcion: dict, datos: str, ttl: int) -> int:
    """El codigo de estado del servicio de avisos; 0 si no contesto."""
    from pywebpush import WebPushException, webpush  # import diferido: cuesta memoria

    try:
        respuesta = webpush(
            subscription_info=suscripcion,
            data=datos,
            vapid_private_key=os.environ["AVISOS_VAPID_PRIVADA"],
            vapid_claims={"sub": os.environ["AVISOS_VAPID_SUB"]},
            ttl=ttl,
            timeout=10,
            requests_session=_sesion_sin_redirecciones(),
        )
    except WebPushException as error:
        return error.response.status_code if error.response is not None else 0
    return respuesta.status_code


enviador: Callable[[dict, str, int], int] = _enviar_con_webpush


def _avisar_uno(al, id_doc: str, doc: dict, promos: list[dict], momento: datetime) -> str:
    """Manda el aviso de hoy a un telefono, si toca. Devuelve que paso."""
    hoy = momento.date()
    if doc.get("renovado", "") < (hoy - timedelta(days=DIAS_SIN_ABRIR)).isoformat():
        borrar_documento(al, id_doc)
        return "borrados"
    previo = doc.get("ultimo_aviso")
    elegida = elegir_promo(promos, doc, hoy.isoformat(), previo)
    if not elegida or elegida["fecha"] != hoy.isoformat():
        return "sin_aviso"

    def marcar(t):
        actual = t.get(COLECCION, id_doc)
        if actual is None or actual.get("ultimo_aviso") != previo:
            return False
        t.set(COLECCION, id_doc, {**actual, "ultimo_aviso": hoy.isoformat()})
        return True

    # Marcar antes de mandar: si el servidor se cae en el medio se pierde un aviso,
    # que es mejor que mandarlo dos veces.
    if not al.transaccion(marcar):
        return "sin_aviso"
    # Vence a la noche: un aviso que no se pudo entregar hoy no llega manana.
    medianoche = (momento + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
    ttl = max(60, int((medianoche - momento).total_seconds()))
    try:
        estado = enviador(
            {"endpoint": doc["direccion"], "keys": {"p256dh": doc["p256dh"], "auth": doc["auth"]}},
            json.dumps(texto_del_aviso(elegida), ensure_ascii=False),
            ttl,
        )
    except Exception as error:  # noqa: BLE001 - solo el tipo: el mensaje puede citar la direccion
        print(f"avisos: no se pudo mandar ({type(error).__name__})", flush=True)
        estado = 0
    if 200 <= estado < 300:
        return "enviados"
    if estado in (404, 410):
        borrar_documento(al, id_doc)
        return "borrados"

    def volver_atras(t):
        actual = t.get(COLECCION, id_doc)
        if actual is not None and actual.get("ultimo_aviso") == hoy.isoformat():
            t.set(COLECCION, id_doc, {**actual, "ultimo_aviso": previo})

    al.transaccion(volver_atras)
    print(f"avisos: el servicio contesto {estado}", flush=True)
    return "fallidos"


def enviar_los_de_hoy(al, momento: datetime) -> dict:
    promos = _promos()
    docs = al.query(COLECCION)
    resumen = {"enviados": 0, "sin_aviso": 0, "borrados": 0, "fallidos": 0}

    def uno(fila):
        try:
            return _avisar_uno(al, fila[0], fila[1], promos, momento)
        except Exception as error:  # noqa: BLE001 - uno roto no frena al resto
            print(f"avisos: fallo un telefono ({type(error).__name__})", flush=True)
            return "fallidos"

    with ThreadPoolExecutor(max_workers=8) as hilos:
        for resultado in hilos.map(uno, docs):
            resumen[resultado] += 1
    # El contador se rehace con lo que quedo, por si se corrio.
    al.set(*CONTADOR, {"cantidad": len(docs) - resumen["borrados"]})
    print("avisos: " + " ".join(f"{k}={v}" for k, v in resumen.items()), flush=True)
    return resumen


@router.post("/avisos/enviar")
def enviar(request: Request):
    if modo() == "apagado":
        raise HTTPException(404, detail={"activo": False})
    es_la_tarea(request)
    return enviar_los_de_hoy(cuenta.obtener_almacen(), ahora())
