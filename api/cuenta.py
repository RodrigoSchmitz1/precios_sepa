"""Cuentas de Changuito con Google o con Apple (openspec gastos-compartidos).

- El navegador inicia sesion con Firebase Authentication y manda el token en
  `Authorization: Bearer`. La API lo verifica con google-auth (firma, emisor,
  audiencia y vencimiento) y usa el uid de Firebase como id de la persona.
- Todo va detras del interruptor CUENTAS_ACTIVAS: apagado, cada ruta responde
  404 {"activo": false} y no se crea ni se importa nada de Firestore.
- CUENTAS_ACTIVAS=prueba es la prueba entre telefonos antes de abrirlo a
  todos: solo entran los uids de CUENTAS_UIDS_PERMITIDOS (separados por comas;
  con la lista vacia no entra nadie), y la app ofrece la cuenta solo a quien
  abrio el link con #probar-cuentas. CUENTAS_ACTIVAS=1 la abre a todos.
- Nada de esto consulta ni escribe BigQuery. El cuerpo y el token no se
  registran: en los registros va la ruta, el estado y el uid truncado.

Los gastos y el hogar estan en espacio.py; los dos modulos comparten el
almacen, los topes y la persona que hace el pedido.
"""

from __future__ import annotations

import json
import logging
import os
import threading
import time
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Callable
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Body, Depends, HTTPException, Request

import almacen as almacenes

log = logging.getLogger("cuentas")
router = APIRouter()

PROYECTO = os.getenv("FIREBASE_PROYECTO", "proyecto-precios-504221")

# La version del texto de "Sumar mis gastos a los estudios de Changuito". Es la
# unica: el frontend la recibe de /cuenta/estado y la manda al aceptar. Si el
# texto cambia, se cambia aca y la app vuelve a pedir el consentimiento.
VERSION_TEXTO_ESTUDIOS = "2026-12-04"

# Los topes, en un solo lugar (spec "Topes de la nube"). Cada uno con el motivo
# que la app muestra tal cual. Los diarios quedan por debajo de la capa gratis
# de Firestore (50.000 lecturas y 20.000 escrituras por dia).
TOPES: dict[str, dict] = {
    "miembros_por_hogar": {"valor": 8, "mensaje": "Un hogar puede tener hasta 8 personas."},
    "gastos_por_espacio": {"valor": 3000, "mensaje": "Llegaste a 3.000 gastos en la nube. Borrá algunos viejos para seguir sumando; los nuevos quedan guardados en el teléfono."},
    # El mismo tope que MAXIMO_PRODUCTOS en frontend/src/utils/lista.ts.
    "items_lista_por_espacio": {"valor": 50, "mensaje": "La lista del hogar llegó a 50 productos."},
    # Las compras empezadas o por retirar (openspec terminar-la-compra).
    "compras_por_espacio": {"valor": 10, "mensaje": "Hay 10 compras sin cerrar en el hogar. Tocá “Ya la tengo” en las que ya llegaron."},
    # Mis comidas (openspec comidas-en-la-cuenta): un registro por dia, mas metas, productos propios y comidas guardadas.
    "registros_comidas_por_espacio": {"valor": 1500, "mensaje": "Llegaste al tope de lo que Mis comidas guarda en la nube. Lo nuevo queda en el teléfono; borrá días viejos para seguir respaldando."},
    "bytes_por_gasto": {"valor": 16 * 1024, "mensaje": "Ese gasto es demasiado grande para subirlo a la nube. Queda guardado en el teléfono."},
    "por_tanda": {"valor": 50, "mensaje": "Se suben hasta 50 gastos por vez."},
    "invitaciones_por_dia": {"valor": 10, "mensaje": "Ya hiciste 10 invitaciones hoy. Probá de nuevo mañana."},
    "pedidos_por_hora": {"valor": 600, "mensaje": "Hubo muchos pedidos seguidos. La sincronización sigue en un rato; tus gastos quedan en el teléfono."},
    "escrituras_por_dia": {"valor": 15_000, "mensaje": "La sincronización se reanuda mañana. Tus gastos quedan guardados en el teléfono y se suben solos."},
    "lecturas_por_dia": {"valor": 40_000, "mensaje": "La sincronización se reanuda mañana. Tus gastos quedan guardados en el teléfono y se suben solos."},
    # Gastos especiales (openspec gasto-especial): comparten los topes diarios de arriba.
    "participantes_por_especial": {"valor": 30, "mensaje": "Un gasto especial puede tener hasta 30 personas."},
    "gastos_por_especial": {"valor": 500, "mensaje": "Este gasto especial llegó al tope de 500 gastos."},
    "especiales_por_ip_por_dia": {"valor": 20, "mensaje": "Se crearon muchos gastos especiales desde esta conexión hoy. Probá de nuevo mañana."},
    "bytes_por_cambio_especial": {"valor": 8 * 1024, "mensaje": "Ese cambio es demasiado grande."},
}

DIAS_SIN_USO = 730  # una cuenta sin uso 2 años se borra (spec privacidad)
PROVEEDORES = {"google.com", "apple.com"}
_PACIFICO = ZoneInfo("America/Los_Angeles")  # la capa gratis de Firestore se reinicia a medianoche de ahi


def modo() -> str:
    """"abiertas" (CUENTAS_ACTIVAS=1), "prueba" o "apagadas"."""
    valor = os.getenv("CUENTAS_ACTIVAS", "")
    return "abiertas" if valor == "1" else "prueba" if valor == "prueba" else "apagadas"


def activas() -> bool:
    return modo() != "apagadas"


def ahora_ms() -> int:
    return int(time.time() * 1000)


def hoy_utc():
    return datetime.fromtimestamp(ahora_ms() / 1000, timezone.utc).date()


def espacio_personal(uid: str) -> str:
    return f"p_{uid}"


def falla(estado: int, motivo: str, mensaje: str, **extra) -> HTTPException:
    return HTTPException(estado, detail={"motivo": motivo, "mensaje": mensaje, **extra})


def falla_tope(nombre: str, estado: int = 429) -> HTTPException:
    return falla(estado, nombre, TOPES[nombre]["mensaje"])


# ---------------------------------------------------------------------------
# El almacen: Firestore en el servicio, memoria en los tests y el recorrido local
# ---------------------------------------------------------------------------
_almacen = None
_candado_almacen = threading.Lock()


def _credenciales():
    """Las mismas fuentes que el cliente de BigQuery (main._crear_cliente_bq)."""
    if os.getenv("USAR_CREDENCIALES_DEL_ENTORNO") == "1":
        return None  # ADC: la identidad del servicio de Cloud Run
    from google.oauth2 import service_account

    alcance = ["https://www.googleapis.com/auth/cloud-platform"]
    clave = os.getenv("GCP_SA_KEY")
    if clave:
        return service_account.Credentials.from_service_account_info(json.loads(clave), scopes=alcance)
    ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)), "credenciales.json")
    return service_account.Credentials.from_service_account_file(ruta, scopes=alcance)


def obtener_almacen():
    global _almacen
    if _almacen is None:
        with _candado_almacen:
            if _almacen is None:
                if os.getenv("CUENTAS_ALMACEN") == "memoria":
                    _almacen = almacenes.AlmacenMemoria()
                else:
                    _almacen = almacenes.AlmacenFirestore(PROYECTO, _credenciales())
    return _almacen


def usar_almacen(nuevo) -> None:
    """Para los tests: cambiar el almacen (y empezar de cero los contadores)."""
    global _almacen
    _almacen = nuevo
    uso.reiniciar()
    pedidos.reiniciar()


# ---------------------------------------------------------------------------
# Verificar el token de Firebase
# ---------------------------------------------------------------------------
class _PedidoConCache:
    """Transporte de google-auth que guarda una hora las claves publicas de Google.

    verify_firebase_token las baja en cada llamada; con esto se bajan una vez
    por hora y por instancia."""

    def __init__(self):
        from google.auth.transport import requests as transporte

        self._pedido = transporte.Request()
        self._guardadas: dict[str, tuple[float, object]] = {}

    def __call__(self, url, method="GET", body=None, headers=None, timeout=None, **kwargs):
        if method == "GET" and body is None:
            guardada = self._guardadas.get(url)
            if guardada and time.time() - guardada[0] < 3600:
                return guardada[1]
            respuesta = self._pedido(url, method=method, headers=headers, timeout=timeout or 10, **kwargs)
            if respuesta.status == 200:
                self._guardadas[url] = (time.time(), respuesta)
            return respuesta
        return self._pedido(url, method=method, body=body, headers=headers, timeout=timeout, **kwargs)


_pedido_google = None


def _verificar_con_google(token: str) -> dict:
    global _pedido_google
    from google.oauth2 import id_token

    if _pedido_google is None:
        _pedido_google = _PedidoConCache()
    return id_token.verify_firebase_token(token, _pedido_google, audience=PROYECTO)


def _verificar_de_prueba(token: str) -> dict:
    """Tokens "prueba:<uid>:<nombre>" para el recorrido local (tarea 4.10).

    Solo con el almacen en memoria: nunca contra Firestore. El nombre viene
    con encodeURIComponent: un encabezado HTTP no admite tildes."""
    from urllib.parse import unquote

    _, uid, nombre = token.split(":", 2)
    return {"sub": uid, "name": unquote(nombre), "email": f"{uid}@prueba.local", "firebase": {"sign_in_provider": "google.com"}}


def verificar_token(token: str) -> dict:
    if os.getenv("CUENTAS_TOKENS_DE_PRUEBA") == "1" and os.getenv("CUENTAS_ALMACEN") == "memoria" and token.startswith("prueba:"):
        return _verificar_de_prueba(token)
    return verificador(token)


# Los tests lo reemplazan por uno que no va a la red.
verificador: Callable[[str], dict] = _verificar_con_google


@dataclass
class Persona:
    uid: str
    nombre: str
    mail: str | None


def _permitidos() -> set[str]:
    return {u.strip() for u in os.getenv("CUENTAS_UIDS_PERMITIDOS", "").split(",") if u.strip()}


def requiere_activas() -> None:
    if not activas():
        raise HTTPException(404, detail={"activo": False})


def persona_actual(request: Request, _=Depends(requiere_activas)) -> Persona:
    encabezado = request.headers.get("authorization", "")
    if not encabezado.lower().startswith("bearer ") or not encabezado[7:].strip():
        raise falla(401, "sin_sesion", "Iniciá sesión de nuevo.")
    try:
        datos = verificar_token(encabezado[7:].strip())
    except Exception:
        # Sin el detalle: el mensaje de google-auth puede citar partes del token.
        log.info("%s 401 token rechazado", request.url.path)
        raise falla(401, "sin_sesion", "Iniciá sesión de nuevo.") from None
    uid = datos.get("sub") or datos.get("user_id")
    proveedor = (datos.get("firebase") or {}).get("sign_in_provider")
    if not isinstance(uid, str) or not uid or proveedor not in PROVEEDORES:
        raise falla(401, "sin_sesion", "Iniciá sesión de nuevo con Google o con Apple.")
    # En la prueba, sin lista no entra nadie: un olvido no la abre a todos.
    if modo() == "prueba" and uid not in _permitidos():
        raise falla(403, "no_habilitada", "Las cuentas todavía no están abiertas para todos.")
    if not pedidos.aceptar(uid):
        log.info("%s 429 pedidos_por_hora %s", request.url.path, uid[:6])
        raise falla_tope("pedidos_por_hora")
    mail = datos.get("email") if isinstance(datos.get("email"), str) else None
    nombre = datos.get("name") if isinstance(datos.get("name"), str) and datos.get("name").strip() else None
    return Persona(uid=uid, nombre=(nombre or (mail.split("@")[0] if mail else "Sin nombre"))[:40], mail=mail)


# ---------------------------------------------------------------------------
# Topes en memoria: pedidos por hora y uso diario del servicio
# ---------------------------------------------------------------------------
class PedidosPorHora:
    def __init__(self):
        self._candado = threading.Lock()
        self.reiniciar()

    def reiniciar(self):
        self._hora = None
        self._por_uid: dict[str, int] = {}

    def aceptar(self, uid: str, ahora: float | None = None) -> bool:
        hora = int((time.time() if ahora is None else ahora) // 3600)
        with self._candado:
            if hora != self._hora:
                self._hora, self._por_uid = hora, {}
            n = self._por_uid.get(uid, 0)
            if n >= TOPES["pedidos_por_hora"]["valor"]:
                return False
            self._por_uid[uid] = n + 1
            return True


class UsoDiario:
    """Lecturas y escrituras del dia en todo el servicio, en `uso/{fecha}`.

    Cada instancia junta lo suyo en memoria y lo suma al documento cada 50
    operaciones o cada minuto; el total se relee a lo sumo una vez por minuto.
    Con 3 instancias como maximo, lo que se puede pasar del tope es poco."""

    def __init__(self):
        self._candado = threading.Lock()
        self.reiniciar()

    def reiniciar(self):
        self._fecha = None
        self._total = {"lecturas": 0, "escrituras": 0}
        self._pendiente = {"lecturas": 0, "escrituras": 0}
        self._leido_en = 0.0
        self._subido_en = 0.0

    @staticmethod
    def fecha(ahora: float | None = None) -> str:
        return datetime.fromtimestamp(time.time() if ahora is None else ahora, _PACIFICO).date().isoformat()

    def _al_dia(self, al, ahora: float) -> None:
        fecha = self.fecha(ahora)
        if fecha != self._fecha:
            self._fecha = fecha
            self._pendiente = {"lecturas": 0, "escrituras": 0}
            self._leido_en = 0.0
        if ahora - self._leido_en > 60:
            doc = al.get("uso", fecha) or {}
            self._total = {"lecturas": int(doc.get("lecturas", 0)), "escrituras": int(doc.get("escrituras", 0))}
            self._leido_en = ahora

    def permitir(self, al, lecturas: int = 0, escrituras: int = 0, ahora: float | None = None) -> None:
        ahora = time.time() if ahora is None else ahora
        with self._candado:
            self._al_dia(al, ahora)
            if self._total["escrituras"] + self._pendiente["escrituras"] + escrituras > TOPES["escrituras_por_dia"]["valor"]:
                raise falla_tope("escrituras_por_dia")
            if self._total["lecturas"] + self._pendiente["lecturas"] + lecturas > TOPES["lecturas_por_dia"]["valor"]:
                raise falla_tope("lecturas_por_dia")

    def registrar(self, al, lecturas: int = 0, escrituras: int = 0, ahora: float | None = None) -> None:
        ahora = time.time() if ahora is None else ahora
        with self._candado:
            self._al_dia(al, ahora)
            self._pendiente["lecturas"] += lecturas
            self._pendiente["escrituras"] += escrituras
            if sum(self._pendiente.values()) >= 50 or ahora - self._subido_en > 60:
                al.incrementar("uso", self._fecha, dict(self._pendiente))
                self._total = {k: self._total[k] + self._pendiente[k] for k in self._total}
                self._pendiente = {"lecturas": 0, "escrituras": 0}
                self._subido_en = ahora


pedidos = PedidosPorHora()
uso = UsoDiario()


# ---------------------------------------------------------------------------
# Rutas de la cuenta
# ---------------------------------------------------------------------------
@router.get("/cuenta/estado")
def estado():
    """Si la app debe ofrecer la cuenta (a todos, o solo a quien pidio probarla),
    y la version vigente del texto de estudios."""
    return {"activo": modo() == "abiertas", "prueba": modo() == "prueba", "version_texto_estudios": VERSION_TEXTO_ESTUDIOS}


def resumen_de_cuenta(al, uid: str, cuenta: dict, nueva: bool = False) -> dict:
    hogar = None
    if cuenta.get("hogar"):
        esp = al.get("espacios", cuenta["hogar"])
        if esp and uid in esp.get("miembros", []):
            hogar = {"id": cuenta["hogar"], "miembros": [{"uid": u, "nombre": esp["nombres"].get(u, "Sin nombre")} for u in esp["miembros"]]}
    estudios = cuenta.get("estudios") or {}
    return {
        "uid": uid,
        "nombre": cuenta.get("nombre"),
        "nueva": nueva,
        "espacio_personal": espacio_personal(uid),
        "espacio": hogar["id"] if hogar else espacio_personal(uid),
        "hogar": hogar,
        "estudios": {
            "acepta": bool(estudios.get("acepta")),
            "version": estudios.get("version"),
            "fecha": estudios.get("fecha"),
            "vigente": estudios.get("version") == VERSION_TEXTO_ESTUDIOS,
        },
        "version_texto_estudios": VERSION_TEXTO_ESTUDIOS,
    }


def asegurar_personal(al, uid: str, nombre: str) -> None:
    if al.get("espacios", espacio_personal(uid)) is None:
        al.set("espacios", espacio_personal(uid), {
            "tipo": "personal", "miembros": [uid], "nombres": {uid: nombre}, "ex": [],
            "version": 0, "registros": 0, "creado": ahora_ms(),
        })


@router.post("/cuenta/entrar")
def entrar(p: Persona = Depends(persona_actual)):
    """Crea o actualiza la cuenta y su espacio personal. La app lo llama al
    iniciar sesion y al abrir Mis gastos: asi `ultimo_uso` dice si la cuenta se usa."""
    al = obtener_almacen()
    uso.permitir(al, lecturas=4, escrituras=2)
    cuenta = al.get("cuentas", p.uid)
    if cuenta and cuenta.get("borrando"):
        completo = borrar_cuenta(al, p.uid)
        return {"borrando": not completo, "mensaje": _MENSAJE_BORRANDO if not completo else "Tu cuenta se borró."}
    nueva = cuenta is None
    cuenta = cuenta or {"creado": ahora_ms(), "hogar": None, "hogares_anteriores": [], "estudios": {"acepta": False, "version": None, "fecha": None}}
    if not cuenta.get("nombre_propio"):
        cuenta["nombre"] = p.nombre
    cuenta.update(mail=p.mail, ultimo_uso=ahora_ms())
    al.set("cuentas", p.uid, cuenta)
    asegurar_personal(al, p.uid, cuenta["nombre"])
    uso.registrar(al, lecturas=3, escrituras=2)
    limpieza.quizas(al)
    return resumen_de_cuenta(al, p.uid, cuenta, nueva)


@router.post("/cuenta/nombre")
def cambiar_nombre(nombre: str = Body(..., embed=True), p: Persona = Depends(persona_actual)):
    """El nombre que ven los demas miembros (spec: sale de la cuenta y se puede cambiar)."""
    limpio = " ".join(nombre.split())
    if not 1 <= len(limpio) <= 40:
        raise falla(422, "nombre_invalido", "El nombre tiene que tener entre 1 y 40 letras.")
    al = obtener_almacen()
    uso.permitir(al, lecturas=3, escrituras=3)
    cuenta = cuenta_o_falla(al, p.uid)
    cuenta.update(nombre=limpio, nombre_propio=True)
    al.set("cuentas", p.uid, cuenta)
    for id_esp in [espacio_personal(p.uid)] + ([cuenta["hogar"]] if cuenta.get("hogar") else []):
        esp = al.get("espacios", id_esp)
        if esp:
            esp["nombres"][p.uid] = limpio
            al.set("espacios", id_esp, esp)
    uso.registrar(al, lecturas=3, escrituras=3)
    return resumen_de_cuenta(al, p.uid, cuenta)


def cuenta_o_falla(al, uid: str) -> dict:
    cuenta = al.get("cuentas", uid)
    if cuenta is None:
        raise falla(409, "sin_cuenta", "Iniciá sesión de nuevo.")
    if cuenta.get("borrando"):
        raise falla(410, "borrando", _MENSAJE_BORRANDO)
    return cuenta


@router.post("/cuenta/estudios")
def estudios(acepta: bool = Body(...), version: str = Body(...), p: Persona = Depends(persona_actual)):
    """Acepta o retira "Sumar mis gastos a los estudios de Changuito".

    Cada decision agrega un registro con la fecha, la version del texto y la
    decision; los registros no se pisan. Aceptar un texto viejo no vale."""
    if acepta and version != VERSION_TEXTO_ESTUDIOS:
        raise falla(409, "texto_nuevo", "El texto de los estudios cambió: leelo de nuevo antes de aceptar.", version_vigente=VERSION_TEXTO_ESTUDIOS)
    al = obtener_almacen()
    uso.permitir(al, lecturas=1, escrituras=2)
    cuenta = cuenta_o_falla(al, p.uid)
    fecha = datetime.now(timezone.utc).isoformat()
    al.add(f"cuentas/{p.uid}/consentimientos", {"fecha": fecha, "version": version, "decision": "acepta" if acepta else "retira"})
    cuenta["estudios"] = {"acepta": acepta, "version": version, "fecha": fecha}
    al.set("cuentas", p.uid, cuenta)
    uso.registrar(al, lecturas=1, escrituras=2)
    return resumen_de_cuenta(al, p.uid, cuenta)


# ---------------------------------------------------------------------------
# Borrar la cuenta (decision 8)
# ---------------------------------------------------------------------------
_MENSAJE_BORRANDO = "Tu cuenta se está borrando; termina en menos de 30 días."


def _borrar_usuario_firebase_rest(uid: str) -> None:
    """Borra el usuario de Firebase Authentication con la REST de Identity Toolkit.

    Con el almacen en memoria (tests y recorrido local) no hay usuario de
    Firebase: no se llama a Google."""
    if os.getenv("CUENTAS_ALMACEN") == "memoria":
        return
    import google.auth
    from google.auth.transport.requests import AuthorizedSession

    credenciales = _credenciales()
    if credenciales is None:
        credenciales, _ = google.auth.default(scopes=["https://www.googleapis.com/auth/cloud-platform"])
    respuesta = AuthorizedSession(credenciales).post(
        f"https://identitytoolkit.googleapis.com/v1/projects/{PROYECTO}/accounts:delete",
        json={"localId": uid},
        timeout=15,
    )
    if respuesta.status_code == 400 and "USER_NOT_FOUND" in respuesta.text:
        return
    respuesta.raise_for_status()


# Los tests lo reemplazan.
borrar_usuario_firebase: Callable[[str], None] = _borrar_usuario_firebase_rest


def borrar_cuenta(al, uid: str) -> bool:
    """Borra todo lo de la cuenta. True si termino; si algo falla queda
    `borrando` y la limpieza diaria (o el proximo inicio de sesion) lo termina."""
    import espacio  # evita el import circular
    import puntos
    import tablas_usuarios

    cuenta = al.get("cuentas", uid)
    try:
        if cuenta is not None and not cuenta.get("borrando"):
            cuenta["borrando"] = True
            al.set("cuentas", uid, cuenta)
        # 1. El espacio personal y sus registros.
        espacio.borrar_espacio(al, espacio_personal(uid))
        # 2. El hogar actual y los anteriores: se borra lo que cargo y se lo
        #    reemplaza por un ex miembro en lo demas, para que el saldo cierre.
        hogares = ([cuenta.get("hogar")] if cuenta and cuenta.get("hogar") else []) + list((cuenta or {}).get("hogares_anteriores", []))
        for id_hogar in dict.fromkeys(hogares):
            espacio.quitar_por_borrado(al, id_hogar, uid)
        # 3. Las invitaciones que creo o uso (guardan su uid y su nombre).
        for campo in ("creada_por", "usada_por"):
            al.borrar_muchos("invitaciones", [i for i, _ in al.query("invitaciones", (campo, "==", uid))])
        # 4. Los consentimientos y el usuario de Firebase.
        al.borrar_muchos(f"cuentas/{uid}/consentimientos", [i for i, _ in al.query(f"cuentas/{uid}/consentimientos")])
        # Las tablas nutricionales que compartio (openspec registro-de-comidas).
        tablas_usuarios.borrar_de_cuenta(al, uid, (cuenta or {}).get("tablas", []))
        # Los puntos (openspec puntos-changuito): se borran el saldo y el detalle; las claves de tickets contados quedan.
        puntos.borrar_de_cuenta(al, uid)
        borrar_usuario_firebase(uid)
        # 5. La cuenta, al final: mientras exista con `borrando`, un reintento
        #    sabe que tiene que terminar (si se borrara antes y Firebase fallara,
        #    el proximo inicio de sesion crearia una cuenta nueva).
        al.delete("cuentas", uid)
        return True
    except Exception as error:  # noqa: BLE001 - se reintenta; el detalle no lleva datos
        log.warning("borrar cuenta %s quedo a medias: %s", uid[:6], type(error).__name__)
        return False


@router.post("/cuenta/borrar")
def borrar(p: Persona = Depends(persona_actual)):
    al = obtener_almacen()
    uso.permitir(al, lecturas=50, escrituras=50)
    completo = borrar_cuenta(al, p.uid)
    uso.registrar(al, lecturas=50, escrituras=50)
    if completo:
        return {"borrada": True, "mensaje": "Tu cuenta y tus datos se borraron."}
    return {"borrada": False, "mensaje": _MENSAJE_BORRANDO}


class Limpieza:
    """Una vez por dia y por instancia, al entrar alguien: termina los borrados
    que quedaron a medias, borra las cuentas sin uso hace 2 años y purga las
    invitaciones vencidas. Asi no hace falta un programador de tareas aparte."""

    def __init__(self):
        self._ultima = None
        self._candado = threading.Lock()

    def quizas(self, al, ahora: float | None = None) -> None:
        dia = UsoDiario.fecha(ahora)
        with self._candado:
            if self._ultima == dia:
                return
            self._ultima = dia
        limite = int(((time.time() if ahora is None else ahora) - DIAS_SIN_USO * 86400) * 1000)
        pendientes = [i for i, _ in al.query("cuentas", ("borrando", "==", True), limite=3)]
        viejas = [i for i, _ in al.query("cuentas", ("ultimo_uso", "<", limite), limite=3)]
        for uid in dict.fromkeys(pendientes + viejas):
            borrar_cuenta(al, uid)
        purgar_vencidos(al, "invitaciones")


limpieza = Limpieza()


def vence_en(dias: int) -> datetime:
    """Para los campos `purgar_en`. No hay politica TTL: sus borrados no tienen
    capa gratis en Firestore. Los purga la API con borrados comunes (ver
    purgar_vencidos), que si la tienen."""
    return datetime.now(timezone.utc) + timedelta(days=dias)


TANDA_PURGA = 100


def purgar_vencidos(al, ruta: str, ahora: datetime | None = None) -> int:
    """Borra hasta TANDA_PURGA documentos de `ruta` con `purgar_en` vencido.
    Una sola consulta de rango, sin indice compuesto. Lo que quede, en la proxima."""
    filas = al.query(ruta, ("purgar_en", "<", ahora or datetime.now(timezone.utc)), limite=TANDA_PURGA)
    if filas:
        al.borrar_muchos(ruta, [i for i, _ in filas])
    uso.registrar(al, lecturas=len(filas) + 1, escrituras=len(filas))
    return len(filas)
