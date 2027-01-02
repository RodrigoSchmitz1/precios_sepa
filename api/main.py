import time

# Desde aca se cuenta el arranque (openspec arranque-en-frio-rapido): va antes
# que los demas imports para que lo que tardan quede adentro.
_INICIO = time.perf_counter()

import functools
import itertools
import json
import logging
import os
import threading
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager, contextmanager
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.responses import JSONResponse, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from google.api_core.exceptions import GoogleAPICallError
from google.cloud import bigquery
from google.oauth2 import service_account
from pydantic import BaseModel, ConfigDict, Field
from typing import Literal, Optional
from interpretar_canasta import CATEGORIAS, interpretar_descripcion
from calcular_canasta import calcular_costo_canasta
import avisos_promos
import compartir
import mapa_promos
import marcas
import carrito
import cuenta
import especial
import espacio
import fotos
import genericas
import indices_guardados
import mismo_producto
import precios_viejos
import parecidos
import nutricion
import nutricion_cortes
import nutricion_frescos
import paginas
import promos_bancarias
import precios_por_sucursal
import puntos
import reenvio_firebase
import senales
import foto_del_plato
import tabla_del_envase
import tablas_usuarios
import tickets
import vidriera_guardada


def anotar_etapa(nombre: str, segundos: float, **datos) -> None:
    """Una linea por etapa del arranque, para leerla en Cloud Logging
    (openspec arranque-en-frio-rapido). desde_inicio cuenta desde que se empezo
    a importar este modulo."""
    extra = "".join(f" {clave}={valor}" for clave, valor in datos.items())
    print(
        f"arranque etapa={nombre} segundos={segundos:.2f} "
        f"desde_inicio={time.perf_counter() - _INICIO:.2f}{extra}",
        flush=True,
    )


@contextmanager
def etapa(nombre: str):
    empezo = time.perf_counter()
    try:
        yield
    finally:
        anotar_etapa(nombre, time.perf_counter() - empezo)


anotar_etapa("imports", time.perf_counter() - _INICIO)

api = FastAPI(title="precios_sepa API")

# Cuentas, sincronizacion y hogar compartido (openspec gastos-compartidos). Detras
# de CUENTAS_ACTIVAS: apagado, responden 404 {"activo": false}.
api.include_router(cuenta.router)
api.include_router(espacio.router)
api.include_router(puntos.router)
api.include_router(especial.router)
# El aviso de promo bancaria (openspec aviso-de-promo-bancaria), detras de AVISOS_PROMOS.
api.include_router(avisos_promos.router)
# Mis comidas (openspec registro-de-comidas): los cortes y las tablas compartidas,
# estas detras de TABLAS_DE_USUARIOS_ACTIVAS.
api.include_router(nutricion_cortes.router)
api.include_router(nutricion_frescos.router)
api.include_router(tablas_usuarios.router)

# Origenes permitidos: en desarrollo el dev server de Vite, en produccion el
# dominio donde quede publicado el frontend. Se pasa por variable de entorno
# separada por comas para no tener que tocar el codigo al desplegar.
ORIGENES = [
    o.strip()
    for o in os.getenv("ORIGENES_PERMITIDOS", "http://localhost:5173").split(",")
    if o.strip()
]

# El origen de la app de Android (openspec app-nativa): el WebView de Capacitor.
# Va en el codigo y no en la variable de entorno, que el deploy no toca.
ORIGEN_DE_LA_APP = "https://localhost"

api.add_middleware(
    CORSMiddleware,
    allow_origins=[*ORIGENES, ORIGEN_DE_LA_APP],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

PROYECTO = "proyecto-precios-504221"
MAPEO_CADENAS = f"{PROYECTO}.dbt_precios.mapeo_cadenas"


def _crear_cliente_bq() -> bigquery.Client:
    """Resuelve las credenciales segun donde este corriendo, de mas segura a menos.

    1. Credenciales del propio entorno (ADC). Es el camino en Cloud Run: el
       servicio corre COMO una service account, asi que no hace falta que exista
       una clave privada en ningun lado. Es la opcion preferida justamente
       porque no hay material secreto que filtrar.
    2. GCP_SA_KEY, la clave completa en una variable de entorno. Para hostings
       que no son de Google y no tienen forma de asumir una identidad.
    3. El archivo credenciales.json al lado del codigo, que es el desarrollo
       local de siempre.
    """
    if os.getenv("USAR_CREDENCIALES_DEL_ENTORNO") == "1":
        return bigquery.Client(project=PROYECTO)

    # Para los tests en GitHub Actions, que no tienen credenciales y no las
    # necesitan: ningun test consulta BigQuery. Con credenciales anonimas el
    # cliente se crea sin red, y cualquier consulta que se escape falla en vez
    # de gastar cuota.
    if os.getenv("SIN_BIGQUERY") == "1":
        from google.auth.credentials import AnonymousCredentials

        return bigquery.Client(project=PROYECTO, credentials=AnonymousCredentials())

    clave = os.getenv("GCP_SA_KEY")
    if clave:
        return bigquery.Client(
            credentials=service_account.Credentials.from_service_account_info(
                json.loads(clave)
            ),
            project=PROYECTO,
        )

    return bigquery.Client.from_service_account_json("credenciales.json")

with etapa("cliente_bigquery"):
    cliente_bq = _crear_cliente_bq()

# ---------------------------------------------------------------------------
# Cache en memoria
#
# Los datos cambian UNA VEZ POR DIA, cuando corre el pipeline, pero cada request
# lanzaba una consulta a BigQuery. El mapa de promos es el caso critico: escanea
# 211,8 MB por request y se dispara cada vez que el usuario mueve el mapa, asi
# que sin cache un rato jugando con el mapa cuesta varios GB.
#
# El TTL es de 6 horas: el pipeline corre una vez al dia, asi que servir un dato
# de hasta 6 horas de antiguedad no cambia nada para el usuario y recorta el
# gasto de forma brutal cuando varias visitas miran la misma zona.
#
# Es cache por proceso, no compartida: si el hosting levanta varias instancias
# cada una tiene la suya. Alcanza de sobra para el trafico de un portfolio, y no
# agrega una dependencia (Redis) que habria que sostener.
# ---------------------------------------------------------------------------
TTL_CACHE_SEGUNDOS = 6 * 3600
_cache: dict = {}


def cachear(fn):
    """Cachea por argumentos. Solo para endpoints cuyo dato cambia una vez al dia.

    Si BigQuery falla al refrescar y hay un valor guardado, se sirve ese valor
    aunque tenga mas de 6 horas. El caso que lo motiva es la cuota diaria: cuando
    se agota, BigQuery rechaza todo hasta la medianoche del Pacifico, y antes de
    esto el sitio respondia 500 aunque tuviera en memoria un dato de hace un rato
    que seguia siendo valido, porque el pipeline actualiza una vez por dia.
    Mostrar el dato de ayer es mejor que mostrar un error; si no hay nada
    guardado, el error sigue su curso y lo responde el manejador de abajo.
    """

    @functools.wraps(fn)
    def envoltorio(*args, **kwargs):
        clave = (fn.__name__, args, tuple(sorted(kwargs.items())))
        ahora = time.time()
        guardado = _cache.get(clave)
        if guardado and ahora - guardado[0] < TTL_CACHE_SEGUNDOS:
            return guardado[1]
        try:
            valor = fn(*args, **kwargs)
        except GoogleAPICallError:
            if guardado:
                return guardado[1]
            raise
        _cache[clave] = (ahora, valor)
        return valor

    return envoltorio


# ---------------------------------------------------------------------------
# Errores de BigQuery
#
# El proyecto tiene una cuota diaria de consultas para que no pueda generar
# costos. Cuando se agota, BigQuery responde 403 con reason "quotaExceeded" y,
# sin manejarlo, FastAPI devolvia "500 Internal Server Error": el sitio parecia
# roto cuando en realidad estaba funcionando el limite que lo protege. Ahora se
# responde 503 con un mensaje que el frontend muestra tal cual, y con la hora a
# la que vuelven los datos.
#
# Cualquier otro error de BigQuery tambien responde 503, pero sin detalles: el
# mensaje interno puede incluir nombres de tablas o del proyecto.
# ---------------------------------------------------------------------------
def _reinicio_de_cuota() -> tuple[str, int]:
    """Hora de Argentina a la que se reinicia la cuota, y segundos que faltan.

    La cuota diaria de BigQuery se reinicia a la medianoche del Pacifico, que en
    Argentina son las 04:00 o las 05:00 segun el horario de verano de EE.UU.
    """
    pacifico = ZoneInfo("America/Los_Angeles")
    ahora = datetime.now(pacifico)
    medianoche = (ahora + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
    hora = medianoche.astimezone(ZoneInfo("America/Argentina/Buenos_Aires")).strftime("%H:%M")
    return hora, max(int((medianoche - ahora).total_seconds()), 0)


def _es_cuota_agotada(error: GoogleAPICallError) -> bool:
    detalles = getattr(error, "errors", None) or []
    return any(isinstance(d, dict) and d.get("reason") == "quotaExceeded" for d in detalles)


@api.exception_handler(GoogleAPICallError)
async def responder_error_de_bigquery(request: Request, error: GoogleAPICallError):
    if not _es_cuota_agotada(error):
        return JSONResponse(
            status_code=503,
            content={"detail": "No se pudo consultar la base de datos. Probá de nuevo en unos minutos."},
        )
    try:
        hora, segundos = _reinicio_de_cuota()
        cuando = f"a las {hora} (hora de Argentina)"
        encabezados = {"Retry-After": str(segundos)}
    except Exception:
        cuando = "a la medianoche del Pacífico"
        encabezados = {}
    return JSONResponse(
        status_code=503,
        headers=encabezados,
        content={
            "detail": (
                "El sitio alcanzó el límite diario de consultas a la base de datos, "
                "que existe para que el proyecto no genere costos. Los datos vuelven "
                f"a estar disponibles {cuando}."
            )
        },
    )


def solo_ultima_fecha(tabla: str) -> str:
    """Condicion para acotar un mart al ultimo dia que tenga cargado.

    Desde el arreglo de grano del 2026-09-06 los marts devuelven UNA FILA POR
    FECHA (antes solo calculaban la fecha maxima del crudo, y por eso un dia
    perdido se volvia irrecuperable). Esta API no se actualizo junto con ese
    cambio y quedo consultandolos sin filtrar, asi que devolvia una fila por
    cada fecha disponible: /canasta listaba la misma localidad varias veces con
    precios distintos, y como ordena por costo ascendente terminaba rankeando
    combinaciones de localidad-y-dia en vez de localidades.

    Cualquier consulta a un mart que tenga fecha_datos en el grano tiene que
    pasar por aca. Los historicos son la excepcion: ahi las fechas multiples son
    justamente el punto.
    """
    return f"fecha_datos = (SELECT MAX(fecha_datos) FROM `{tabla}`)"


@api.get("/health")
def health():
    """Ok mientras el servidor responda. Si las promos bancarias llevan demasiado
    sin revisar lo agrega (openspec vigilar-promos-bancarias), sin dejar de estar ok."""
    respuesta = {"status": "ok"}
    try:
        promos = obtener_promos_bancarias()
    except Exception as error:  # un archivo roto no puede tirar el chequeo
        print(f"health: no se pudieron leer las promos bancarias: {error}", flush=True)
        return respuesta
    if promos["revision_vieja"]:
        respuesta["promos_bancarias_sin_revisar_dias"] = promos["dias_desde_revision"]
    return respuesta


# ---------------------------------------------------------------------------
# Mapa de promos
#
# Se resuelve en memoria (ver mapa_promos.py). Hasta el 2026-09-11 cada paneo era
# una consulta que escaneaba la tabla entera (0,39 GiB) con un recuadro distinto,
# asi que la cache nunca se reutilizaba y unos 18 paneos agotaban la cuota libre.
# ---------------------------------------------------------------------------
_candado_mapa = threading.Lock()

# Cargas que el precalentado del arranque todavia no hizo (openspec
# arranque-en-frio-rapido). Un pedido que necesita una espera a que le llegue el
# turno en vez de empezarla por su cuenta: varias tablas cargandose a la vez se
# pelean la unica vCPU y ninguna termina antes. Vacio fuera del arranque.
_turnos: dict[str, threading.Event] = {}
_hilo = threading.local()


def _esperar_turno(carga: str) -> None:
    turno = _turnos.get(carga)
    if turno and not getattr(_hilo, "precalienta", False):
        turno.wait()


# Filas por pagina cuando leer_tabla (abajo) tiene que caer a list_rows.
#
# Sin este parametro list_rows trae paginas enormes, y la memoria salta mientras
# se decodifican. Medido el 2026-09-23 sobre mart_mismo_producto (200 mil filas),
# solo recorriendolas sin armar nada:
#
#   sin definir   pico 508 MB   59 s
#   20.000        pico 226 MB   66 s
#   5.000         pico  57 MB   77 s
#
# Cloud Run corre este servicio con 512 MiB. Con el default, la carga de Mismo
# producto sola ya se pasaba y el contenedor moria al primer pedido. Con 5.000,
# el peor caso -una instancia recien levantada cargando los dos indices a la
# vez, mas lo que ya retienen y el proceso base- queda cerca de 330 MB. Con
# 20.000 dejaria de entrar. Cuesta unos 18 segundos mas en la primera carga de
# cada instancia, que despues queda en la cache de 6 horas.
FILAS_POR_PAGINA = 5_000


def leer_tabla(tabla, campos=None):
    """Recorre un mart entero, fila por fila como dict, sin consumir cuota.

    Usa la Storage Read API: lee en columnas (Arrow) y en paralelo. Medido el
    2026-09-26 sobre mart_mismo_producto (200 mil filas), desde la PC:

      list_rows de a 5.000    55 s   pico 141 MB
      Storage Read API        3,6 s  pico  92 MB

    Era la espera de la primera visita a El mismo producto o al mapa despues de
    que Cloud Run apagara la instancia. Tampoco consume la cuota de consultas:
    se factura aparte, por bytes leidos, con 300 TiB gratis por mes, y cada
    carga lee unas decenas de MB.

    Si la Storage API falla antes de la primera fila (sin permiso, API
    deshabilitada), se vuelve a list_rows, que anda igual pero lento. Una falla
    a mitad de camino se propaga: reintentar desde cero duplicaria filas.
    """
    lectura = {"segundos": 0.0, "filas": 0}
    for tanda in _tandas(tabla, campos, lectura):
        lectura["filas"] += len(tanda)
        yield from tanda
        del tanda
    nombre = getattr(tabla, "table_id", None) or str(tabla).rsplit(".", 1)[-1]
    anotar_etapa(f"leer_{nombre}", lectura["segundos"], filas=lectura["filas"])


def _tandas(tabla, campos, lectura):
    """Las filas del mart en listas, sumando en lectura["segundos"] solo lo que
    tarda traerlas: quien las consume arma su indice entre una y otra."""
    empezo = time.perf_counter()
    try:
        lotes = cliente_bq.list_rows(tabla, selected_fields=campos).to_arrow_iterable(
            bqstorage_client=_cliente_storage())
        primer_lote = next(lotes, None)
    except Exception as error:  # noqa: BLE001 - cualquier falla aca tiene el mismo remedio
        print(f"Storage Read API no disponible para {tabla} ({error!r}); uso list_rows")
        filas = iter(cliente_bq.list_rows(tabla, selected_fields=campos, page_size=FILAS_POR_PAGINA))
        # De a una pagina: juntar el mart entero en una lista no entra en memoria.
        while tanda := [dict(f) for f in itertools.islice(filas, FILAS_POR_PAGINA)]:
            lectura["segundos"] += time.perf_counter() - empezo
            yield tanda
            empezo = time.perf_counter()
        lectura["segundos"] += time.perf_counter() - empezo
        return
    lote = primer_lote
    while lote is not None:
        tanda = lote.to_pylist()
        lectura["segundos"] += time.perf_counter() - empezo
        yield tanda
        del tanda  # que no convivan dos lotes convertidos en memoria
        empezo = time.perf_counter()
        lote = next(lotes, None)
    lectura["segundos"] += time.perf_counter() - empezo


_candado_storage = threading.Lock()


def _cliente_storage():
    # Las dos tablas del mapa se leen a la vez: sin el candado se crearian dos clientes.
    with _candado_storage:
        return _crear_cliente_storage()


@functools.lru_cache(maxsize=1)
def _crear_cliente_storage():
    with etapa("cliente_storage"):
        from google.cloud import bigquery_storage

        return bigquery_storage.BigQueryReadClient(credentials=cliente_bq._credentials)


@cachear
def _cargar_indice_mapa():
    # leer_tabla no es una consulta y no consume la cuota.
    with etapa("indice_mapa"):
        promos = leer_tabla(f"{PROYECTO}.dbt_precios.mart_mapa_promos")
        # Las dos lecturas son espera de red: mientras un hilo trae las
        # sucursales (pocas), se abre la de promos y llega su primer lote. Las
        # promos siguen entrando de a un lote, sin juntarlas en memoria.
        with ThreadPoolExecutor(max_workers=1) as hilo:
            sucursales = hilo.submit(
                lambda: list(leer_tabla(f"{PROYECTO}.dbt_precios.mart_mapa_sucursales")))
            primera = next(promos, None)
            sucursales = sucursales.result()
        if primera is not None:
            promos = itertools.chain([primera], promos)
        return mapa_promos.armar_indice(sucursales, promos)


def _indice_mapa():
    _esperar_turno("mapa")
    # Sin el candado, dos pedidos a una instancia recien levantada cargarian todo dos veces.
    with _candado_mapa:
        indice = _cargar_indice_mapa()
    # Si el indice se renovo por otro pedido (el mapa), la vidriera guardada se
    # rehace ya: mientras no, el indice viejo sigue ocupando memoria.
    guardada = _vidriera_nacional.get("entrada")
    if guardada and guardada["indice"] is not indice:
        _recalcular_vidriera_en_segundo_plano()
    return indice


@api.get("/cadenas/origen")
def obtener_origen_de_cadenas():
    """Las cadenas cuyo precio sale de su tienda online y no de SEPA (openspec
    sumar-monarca), para que la app lo diga junto a cada precio.

    Sale del indice del mapa, que ya esta en memoria: no consulta BigQuery.
    """
    return {"tienda_online": _indice_mapa().cadenas_tienda_online}


@api.get("/promos/lugares")
def obtener_lugares_del_mapa():
    """Localidades y barrios para el buscador que mueve el mapa.

    Sale del indice del mapa, que ya esta en memoria: no consulta BigQuery. La
    lista entera pesa unas decenas de KB y la pagina la filtra al tipear, asi
    que cada letra no es un pedido.
    """
    return mapa_promos.lugares(_indice_mapa())


_zonas_armadas: dict = {}


@api.get("/zonas")
def obtener_zonas():
    """Los lugares que se pueden elegir como zona, con las cadenas de cada uno.

    Es la misma lista del buscador del mapa, con las cadenas que tienen
    sucursal en cada lugar: el frontend la pide una vez y resuelve en el
    navegador la busqueda, la ubicacion del telefono y "las cadenas de tu
    zona". Sale del indice del mapa, que ya esta en memoria: no consulta
    BigQuery.
    """
    _esperar_turno("zonas")
    # Se arma una vez por indice del mapa (cadenas-cerca-de-tu-zona): sumar las
    # cadenas cercanas recorre las sucursales de cada lugar.
    indice = _indice_mapa()
    if _zonas_armadas.get("indice") is not indice:
        with etapa("zonas"):
            _zonas_armadas.update(indice=indice, zonas=mapa_promos.lugares(indice, con_cadenas=True))
    return _zonas_armadas["zonas"]


@api.get("/promos/mapa")
def obtener_promos_mapa(
    busqueda: Optional[str] = Query(None, description="Buscar en la descripcion del producto"),
    provincia: Optional[str] = Query(None, description="Filtrar por provincia (ej: AR-B)"),
    lat_min: Optional[float] = Query(None, description="Limite sur del area visible"),
    lat_max: Optional[float] = Query(None, description="Limite norte del area visible"),
    lng_min: Optional[float] = Query(None, description="Limite oeste del area visible"),
    lng_max: Optional[float] = Query(None, description="Limite este del area visible"),
    limite: int = Query(500, ge=1, le=6000, description="Cantidad maxima de resultados"),
    rubro: Optional[str] = Query(None, max_length=80, description="Rubro, como nombre o slug (pagina de una categoria)"),
    latitud: Optional[float] = Query(None, ge=-90, le=90, description="Centro de la zona: solo sucursales cerca"),
    longitud: Optional[float] = Query(None, ge=-180, le=180, description="Centro de la zona"),
):
    # Sin @cachear: cada recuadro distinto quedaba guardado para siempre en _cache.
    indice = _indice_mapa()
    promos, hay_mas = mapa_promos.buscar(
        indice,
        busqueda=busqueda,
        provincia=provincia,
        lat_min=lat_min,
        lat_max=lat_max,
        lng_min=lng_min,
        lng_max=lng_max,
        limite=limite,
        rubro=rubro,
        # Con zona (la pagina de una categoria) se cuenta como la vidriera: el
        # mismo circulo.
        cerca_de=(latitud, longitud) if latitud is not None and longitud is not None else None,
        # Sin las vencidas, con zona o sin ella (auditoria del 14-12): el mapa
        # no manda latitud y mostraba las de la semana anterior.
        hoy=_hoy_en_argentina(),
    )
    # Cada promo trae los numeros de sus sucursales; los datos de cada sucursal
    # viajan una sola vez en "sucursales". Ver mapa_promos._fila.
    # JSONResponse directo y no el dict: FastAPI pasaria cada campo de cada promo
    # por jsonable_encoder, y con 6000 promos eso eran 290 ms, mas que la busqueda
    # entera. Todo lo que arma mapa_promos ya son tipos de JSON.
    return JSONResponse(
        {"promos": promos, "hay_mas": hay_mas, "sucursales": mapa_promos.tabla_de_sucursales(indice, promos)}
    )


# La vidriera de todo el pais y las promos de cada super sin zona son una sola
# por indice y por dia: se guardan juntas, con el indice del que salieron (las
# posiciones de del_pais solo valen en ese indice). La de cada zona no, como
# /promos/mapa (cada combinacion quedaria guardada). Se calculan al arrancar la
# instancia (openspec portada-rapida-en-el-celular): en frio, la primera visita
# esperaba 3,5 s.
_vidriera_nacional: dict = {}
_candado_vidriera = threading.Lock()


def _hoy_en_argentina() -> str:
    return vidriera_guardada.hoy_en_argentina()


def _calcular_vidriera_nacional() -> dict:
    """La entrada de hoy con el indice actual, calculandola si falta."""
    with _candado_vidriera:
        indice = _indice_mapa()
        hoy = _hoy_en_argentina()
        guardada = _vidriera_nacional.get("entrada")
        if guardada and guardada["indice"] is indice and guardada["hoy"] == hoy:
            return guardada
        with etapa("vidriera"):
            entrada = {
                "indice": indice,
                "hoy": hoy,
                "valor": mapa_promos.vidriera(indice, hoy=hoy),
                "del_pais": mapa_promos.cadenas_del_pais(indice, hoy),
            }
        _vidriera_nacional["entrada"] = entrada
        # Adentro del calculo: hay un pedido esperando y la CPU no esta recortada.
        _guardar_vidriera(entrada)
        return entrada


def _guardar_vidriera(entrada: dict) -> None:
    """Deja la vidriera sin zona para las instancias nuevas, la de hoy y la de
    manana (openspec vidriera-guardada). Sin bucket configurado no hace nada."""
    if not vidriera_guardada.activa():
        return
    try:
        hoy, manana = entrada["hoy"], vidriera_guardada.dia_siguiente(entrada["hoy"])
        guardados = vidriera_guardada.leer() or {}
        # Como sale del JSON, para comparar con lo leido.
        valor = json.loads(json.dumps(entrada["valor"]))
        if guardados.get(hoy) == valor and manana in guardados:
            return
        vidriera_guardada.guardar({hoy: valor, manana: mapa_promos.vidriera(entrada["indice"], hoy=manana)})
    except Exception as error:  # noqa: BLE001 - la respuesta no depende de guardarla
        print(f"No se pudo guardar la vidriera ({error!r})")


def tiene_vidriera() -> bool:
    """Si ya hay una en memoria; hasta entonces entrada.py sirve la guardada."""
    return "entrada" in _vidriera_nacional


def _precalentar_vidriera():
    try:
        _calcular_vidriera_nacional()
    except Exception as error:  # noqa: BLE001 - sin vidriera, la calcula el primer pedido
        print(f"No se pudo calcular la vidriera en segundo plano ({error!r})")


def _recalcular_vidriera_en_segundo_plano():
    if not _candado_vidriera.locked():
        threading.Thread(target=_precalentar_vidriera, daemon=True).start()


def _vidriera_nacional_al_dia() -> dict:
    """La vidriera guardada, sin hacer esperar a nadie: si quedo vieja (cambio el
    dia, llego otro indice o vencio su cache) se devuelve igual y se rehace en
    segundo plano. Solo se calcula en el momento si no hay ninguna."""
    guardada = _vidriera_nacional.get("entrada")
    if guardada is None:
        _esperar_turno("vidriera")
        return _calcular_vidriera_nacional()
    cargado = _cache.get(("_cargar_indice_mapa", (), ()))
    indice_viejo = cargado is not None and (
        cargado[1] is not guardada["indice"] or time.time() - cargado[0] >= TTL_CACHE_SEGUNDOS
    )
    if indice_viejo or guardada["hoy"] != _hoy_en_argentina():
        _recalcular_vidriera_en_segundo_plano()
    return guardada


# Promos de bancos y billeteras (openspec promos-bancarias): un archivo curado,
# leido una vez por instancia. No consulta BigQuery ni recibe datos del usuario.
_promos_bancarias: dict = {}


def _promos_bancarias_del_archivo() -> list[dict]:
    if "promos" not in _promos_bancarias:
        _promos_bancarias["promos"] = promos_bancarias.leer()
    return _promos_bancarias["promos"]


def _foto_generica(id_producto: str, lado: int) -> bytes | None:
    """La foto propia del producto, SIN_FOTO si no le corresponde ninguna, o
    None si todavia no se sabe que producto es porque los indices no estan en
    memoria (openspec fotos-sin-fallas). Los mira sin cargarlos ni renovarlos:
    una foto no puede provocar el arranque."""
    mismo = _cache.get(("_cargar_indice_mismo_producto", (), ()))
    mapa = _cache.get(("_cargar_indice_mapa", (), ()))
    producto = mismo[1].get(id_producto) if mismo else None
    if producto is not None:
        datos = producto["descripcion"], producto["categoria"], producto.get("rubro")
    elif mapa and id_producto in mapa[1].por_producto:
        indice = mapa[1]
        pos = indice.por_producto[id_producto][0]
        datos = indice.descripcion[pos], indice.categoria[pos], indice.rubro[pos]
    elif mismo and mapa:
        return fotos.SIN_FOTO
    else:
        return None
    clave = genericas.elegir(*datos)
    return genericas.imagen(clave, lado) if clave else fotos.SIN_FOTO


@api.get("/fotos/{id_producto}")
def obtener_foto(id_producto: str, lado: int = fotos.LADO_MINIATURA):
    """La foto chica (o, con lado=480, la mediana) de un producto, de los catalogos de los super,
    pedida por la API y guardada (openspec diseno-v2, fotos-de-los-supers). Lo que se pesa,
    y el envasado que ningun catalogo tiene, llevan una generica propia si hay una segura
    (openspec fotos-sin-fallas). El celular no habla con terceros. No consulta BigQuery."""
    if not fotos.CODIGO.match(id_producto):
        return JSONResponse(status_code=422, content={"detail": "Codigo de barras invalido."})
    if lado not in (fotos.LADO_MINIATURA, fotos.LADO_MEDIANA):
        return JSONResponse(status_code=422, content={"detail": "Tamaño de foto invalido."})
    try:
        contenido = fotos.foto(id_producto, lado=lado)
    except fotos.SinRed:
        return JSONResponse(status_code=503, content={"detail": "No se pudo traer la foto ahora."})
    if contenido == fotos.SIN_FOTO:
        contenido = _foto_generica(id_producto, lado)
        if contenido is None:
            return JSONResponse(status_code=503, content={"detail": "La foto todavia no esta lista."})
    if contenido == fotos.SIN_FOTO:
        return Response(status_code=404, headers={"Cache-Control": "public, max-age=86400"})
    return Response(
        content=contenido,
        media_type=fotos.tipo_de_imagen(contenido),
        headers={"Cache-Control": "public, max-age=604800"},
    )


@api.get("/promos-bancarias")
def obtener_promos_bancarias():
    """Las promos bancarias vigentes hoy en la Argentina, con la revision mas vieja."""
    hoy = date.fromisoformat(datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).strftime("%Y-%m-%d"))
    return promos_bancarias.vigentes(_promos_bancarias_del_archivo(), hoy, promos_bancarias.confirmadas())


@api.get("/promos/vidriera")
def obtener_vidriera(
    latitud: Optional[float] = Query(None, ge=-90, le=90, description="Centro de la zona"),
    longitud: Optional[float] = Query(None, ge=-180, le=180, description="Centro de la zona"),
):
    """La portada de Promos: promos fuertes y filas por rubro y por cadena, cerca
    de la zona o en todo el pais (openspec promos-navegables-y-mes-en-gastos).
    Sale del indice del mapa, en memoria: no consulta BigQuery."""
    if latitud is None or longitud is None:
        return JSONResponse(_vidriera_nacional_al_dia()["valor"])
    return JSONResponse(mapa_promos.vidriera(_indice_mapa(), latitud, longitud, hoy=_hoy_en_argentina()))


@api.get("/promos/super/{cadena}")
def obtener_promos_de_un_super(
    cadena: str,
    latitud: Optional[float] = Query(None, ge=-90, le=90, description="Centro de la zona"),
    longitud: Optional[float] = Query(None, ge=-180, le=180, description="Centro de la zona"),
    busqueda: Optional[str] = Query(None, max_length=80, description="Buscar en la descripcion del producto"),
    limite: int = Query(500, ge=1, le=6000, description="Cantidad maxima de resultados"),
):
    """Todas las promos de un super que cuenta su fila de la vidriera, cerca de
    la zona o en todo el pais (openspec promos-de-un-super). La cadena va como
    nombre o slug ("dia"). Sale del indice del mapa, en memoria: no consulta
    BigQuery."""
    if len(cadena) > 80:
        raise HTTPException(status_code=404, detail="No hay una cadena con ese nombre")
    con_zona = latitud is not None and longitud is not None
    if con_zona:
        indice, hoy, del_pais = _indice_mapa(), _hoy_en_argentina(), None
    else:
        guardada = _vidriera_nacional_al_dia()
        indice, hoy, del_pais = guardada["indice"], guardada["hoy"], guardada["del_pais"]
    nombre = mapa_promos.nombre_de_cadena(indice, cadena)
    if nombre is None:
        raise HTTPException(status_code=404, detail="No hay una cadena con ese nombre")
    promos, hay_mas = mapa_promos.promos_de_cadena(
        indice,
        nombre,
        latitud if con_zona else None,
        longitud if con_zona else None,
        hoy=hoy,
        busqueda=busqueda,
        limite=limite,
        del_pais=del_pais,
    )
    return JSONResponse(
        {
            "cadena": nombre,
            "con_zona": con_zona,
            "radio_km": mapa_promos.RADIO_CERCA_KM,
            "promos": promos,
            "hay_mas": hay_mas,
            "sucursales": mapa_promos.tabla_de_sucursales(indice, promos),
        }
    )


class OfertasDeSucursalesRequest(BaseModel):
    latitud: float = Field(..., ge=-90, le=90)
    longitud: float = Field(..., ge=-180, le=180)
    cadena: Optional[str] = Field(None, max_length=80)
    elegidas: list[str] = Field(default_factory=list, max_length=mapa_promos.MAXIMO_SUCURSALES_ELEGIDAS)
    gondola: Optional[str] = Field(None, max_length=60)
    busqueda: Optional[str] = Field(None, max_length=80)
    productos: list[str] = Field(default_factory=list, max_length=mapa_promos.MAXIMO_PRODUCTOS)


@api.post("/promos/sucursales")
def obtener_ofertas_de_sucursales(req: OfertasDeSucursalesRequest):
    """Las ofertas de la sucursal mas cercana de cada super, por gondola
    (openspec ofertas-en-una-pantalla). Va por POST porque los productos de la
    persona no viajan en la direccion. Sale del indice del mapa, en memoria: no
    consulta BigQuery."""
    return JSONResponse(
        mapa_promos.ofertas_de_sucursales(
            _indice_mapa(),
            req.latitud,
            req.longitud,
            hoy=_hoy_en_argentina(),
            cadena=req.cadena,
            elegidas=req.elegidas,
            gondola=req.gondola,
            busqueda=req.busqueda,
            productos=req.productos,
        )
    )


class SuperAusenteRequest(BaseModel):
    latitud: float = Field(..., ge=-90, le=90)
    longitud: float = Field(..., ge=-180, le=180)
    cadena: str = Field(..., max_length=80)
    elegidas: list[str] = Field(default_factory=list, max_length=mapa_promos.MAXIMO_SUCURSALES_ELEGIDAS)
    busqueda: Optional[str] = Field(None, max_length=80)


@api.post("/promos/ausente")
def obtener_super_ausente(req: SuperAusenteRequest):
    """Lo de un super que dejo de publicar, para Inicio y Ofertas: sus ofertas
    que siguen vigentes hoy y productos a precio de lista, con la fecha. Va por
    POST como /promos/sucursales. 404 si no falta, no hay precios o no tiene
    sucursal cerca. No consulta BigQuery."""
    indice = _indice_mismo_producto()
    viejos, ausentes = _precios_viejos(indice)
    cadena = next((c for c in ausentes if mapa_promos.slug_rubro(c) == mapa_promos.slug_rubro(req.cadena)), None)
    sucursales = []
    if cadena:
        mapa = _indice_mapa()
        cerca = mapa_promos.sucursales_a(mapa, req.latitud, req.longitud, mapa_promos.RADIO_CERCA_KM)
        sucursales = [
            {"sucursal": mapa.claves_sucursal[i], **mapa.sucursales[i], "distancia_km": round(km, 2)}
            for i, km in sorted(cerca.items(), key=lambda kv: kv[1])
            if mapa.sucursales[i]["cadena"] == cadena
        ]
    if not sucursales:
        return JSONResponse(status_code=404, content={"detail": "No hay precios de ese súper cerca."})
    return JSONResponse({
        "radio_km": mapa_promos.RADIO_CERCA_KM,
        **precios_viejos.pantalla_del_super(
            viejos, indice, sucursales, cadena, _hoy_en_argentina(), req.elegidas, req.busqueda),
    })


@api.get("/promos/productos")
def obtener_promos_de_productos(
    ids: str = Query(..., min_length=1, max_length=2000, description="id_producto separados por coma"),
    latitud: float = Query(..., ge=-90, le=90, description="Centro de la zona"),
    longitud: float = Query(..., ge=-180, le=180, description="Centro de la zona"),
):
    """Las promos vigentes de unos productos en sucursales cerca de la zona.

    Para Tu lista y el detalle de un producto (openspec promos-de-tu-lista).
    Sale del indice del mapa, que ya esta en memoria: no consulta BigQuery.
    Sin @cachear, como /promos/mapa: cada combinacion quedaria guardada.
    """
    lista = [i.strip() for i in ids.split(",") if i.strip()]
    if len(lista) > mapa_promos.MAXIMO_PRODUCTOS:
        raise HTTPException(status_code=422, detail=f"Hasta {mapa_promos.MAXIMO_PRODUCTOS} productos por pedido")
    hoy = datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).strftime("%Y-%m-%d")
    return JSONResponse(
        {
            "promos": mapa_promos.promos_de_productos(_indice_mapa(), lista, latitud, longitud, hoy),
            "radio_km": mapa_promos.RADIO_PROMOS_KM,
        }
    )


class PromosDeProductosRequest(BaseModel):
    ids: list[str] = Field(..., min_length=1)
    latitud: float = Field(..., ge=-90, le=90)
    longitud: float = Field(..., ge=-180, le=180)


@api.post("/promos/productos")
def obtener_promos_de_productos_post(req: PromosDeProductosRequest):
    """Lo mismo que el GET, con los productos y la zona en el cuerpo (openspec
    arreglos-del-consejo): en la URL quedaban en los registros de Cloud Run junto
    con la IP. El GET sigue para las versiones de la app ya abiertas."""
    lista = [str(i).strip()[:40] for i in req.ids if str(i).strip()]
    if not lista:
        raise HTTPException(status_code=422, detail="Faltan productos")
    if len(lista) > mapa_promos.MAXIMO_PRODUCTOS:
        raise HTTPException(status_code=422, detail=f"Hasta {mapa_promos.MAXIMO_PRODUCTOS} productos por pedido")
    hoy = datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).strftime("%Y-%m-%d")
    return JSONResponse(
        {
            "promos": mapa_promos.promos_de_productos(_indice_mapa(), lista, req.latitud, req.longitud, hoy),
            "radio_km": mapa_promos.RADIO_PROMOS_KM,
        }
    )


class CarritoRequest(BaseModel):
    cadena: str = Field(..., max_length=60)
    items: list = Field(..., min_length=1)
    # El punto de la zona elegida, para el retiro y el envio (openspec terminar-la-compra).
    latitud: float | None = Field(None, ge=-90, le=90)
    longitud: float | None = Field(None, ge=-180, le=180)


@api.post("/carrito")
def llevar_al_super(req: CarritoRequest):
    """Llevar la compra al sitio del super (openspec carrito-del-super): carrito
    armado en Carrefour, link de carrito en Dia y un link por producto en Jumbo,
    Disco, Vea y Coto. Con el punto de la zona suma el retiro y el envio con su
    costo. No guarda la lista ni consulta BigQuery."""
    if req.cadena not in carrito.CADENAS:
        raise HTTPException(status_code=422, detail="Esa cadena no tiene tienda online soportada")
    if len(req.items) > carrito.MAXIMO_PRODUCTOS:
        raise HTTPException(status_code=422, detail=f"Hasta {carrito.MAXIMO_PRODUCTOS} productos")
    items = []
    for item in req.items:
        if not isinstance(item, dict):
            raise HTTPException(status_code=422, detail="Producto invalido")
        id_producto = str(item.get("id_producto") or "").strip()
        cantidad = item.get("cantidad")
        if not fotos.CODIGO.match(id_producto) or not isinstance(cantidad, int) or not 1 <= cantidad <= carrito.MAXIMO_CANTIDAD:
            raise HTTPException(status_code=422, detail="Producto o cantidad invalidos")
        items.append({"id_producto": id_producto, "cantidad": cantidad})
    punto = None if req.latitud is None or req.longitud is None else (req.latitud, req.longitud)
    return JSONResponse(carrito.llevar(req.cadena, items, punto=punto))


class PromosDeListaRequest(BaseModel):
    items: list
    cadenas: list
    latitud: float = Field(..., ge=-90, le=90)
    longitud: float = Field(..., ge=-180, le=180)


@api.post("/promos/lista")
def obtener_promos_de_lista(datos: PromosDeListaRequest):
    """Cuanto sale Tu lista en cada cadena cerca con sus promos vigentes, en una
    sola sucursal por cadena (openspec total-con-promos-cerca).

    Va aparte del total de siempre, que sigue sin promos: no todas las cadenas
    las informan, y por eso vuelve tambien cuales casi no informan. Sale de los
    indices del mapa y de Mismo producto, en memoria: no consulta BigQuery.
    """
    if len(datos.items) > mapa_promos.MAXIMO_PRODUCTOS_LISTA:
        raise HTTPException(status_code=422, detail=f"Hasta {mapa_promos.MAXIMO_PRODUCTOS_LISTA} productos por pedido")
    items = [i for i in datos.items if isinstance(i, dict)]
    cadenas = [c for c in datos.cadenas if isinstance(c, str)][:40]
    indice_mp = _indice_mismo_producto()
    precios = {}
    for item in items:
        producto = indice_mp.get(str(item.get("id_producto", "")))
        if producto:
            precios[producto["id_producto"]] = {p["cadena"]: p["precio_mediano"] for p in producto["precios"] if p["precio_creible"]}
    hoy = datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).strftime("%Y-%m-%d")
    mapa = _indice_mapa()
    return JSONResponse(
        {
            "cadenas": mapa_promos.promos_de_lista(mapa, items, precios, cadenas, datos.latitud, datos.longitud, hoy),
            "poco_informan": mapa_promos.poco_informan(mapa, cadenas),
            "radio_km": mapa_promos.RADIO_CERCA_KM,
        }
    )


@api.get("/gama")
@cachear
def obtener_gama(
    categoria: Optional[str] = Query(None, description="Filtrar por categoria"),
    gama: Optional[str] = Query(None, description="economico, medio o premium"),
    limite: int = Query(50, le=200, description="Cantidad maxima de resultados"),
):
    condiciones = []
    parametros = []

    if categoria:
        condiciones.append("categoria = @categoria")
        parametros.append(bigquery.ScalarQueryParameter("categoria", "STRING", categoria))
    if gama:
        condiciones.append("gama = @gama")
        parametros.append(bigquery.ScalarQueryParameter("gama", "STRING", gama))

    where = f"WHERE {' AND '.join(condiciones)}" if condiciones else ""

    # La unidad va en la respuesta porque es parte del grano: un mismo producto
    # puede tener una gama en gramos y otra por unidad (ver mart_gama_productos).
    query = f"""
        SELECT id_producto, categoria, rubro, unidad_normalizada,
               precio_mediano, precio_por_unidad, gama
        FROM `{PROYECTO}.dbt_precios.mart_gama_productos`
        {where}
        ORDER BY precio_mediano DESC
        LIMIT @limite
    """
    parametros.append(bigquery.ScalarQueryParameter("limite", "INT64", limite))

    job_config = bigquery.QueryJobConfig(query_parameters=parametros)
    resultados = cliente_bq.query(query, job_config=job_config).result()
    return [dict(fila) for fila in resultados]


@api.get("/quien-gana/zona")
def obtener_quien_gana_zona(
    cadenas: list[str] = Query(..., description="Las cadenas de la zona del usuario"),
):
    """Quien gana en cada categoria contando solo las cadenas de una zona.

    Se recalcula desde el indice de El mismo producto, que ya esta en memoria:
    no consulta BigQuery (ver mismo_producto.quien_gana_entre). Una cadena que
    no existe es un 422: las cadenas salen de /zonas, asi que un nombre
    desconocido es un error de quien llama y no una zona sin datos.
    """
    indice = _indice_mismo_producto()
    conocidas = mismo_producto.cadenas_con_precio(indice)
    # Una cadena con sucursales puede no tener precios el ultimo dia: el
    # 2026-11-11 faltaron Vea, Disco y Jumbo, y la zona de Palermo daba 422. Se
    # compite con las que tienen; es un error solo si no queda ninguna.
    if not set(cadenas) & conocidas:
        raise HTTPException(status_code=422, detail="Ninguna de esas cadenas tiene precios hoy")
    return mismo_producto.quien_gana_entre(indice, set(cadenas))


def _quien_gana_nacional():
    """Quien gana en cada categoria entre todas las cadenas con precio.

    Hasta el 2026-11-12 consultaba mart_quien_gana. Se calcula desde el indice
    de El mismo producto, con la misma regla que la vista de la zona, porque ese
    indice incluye a una cadena que falto en el ultimo dia con su precio mas
    reciente (ver mismo_producto.cadenas_de_otro_dia). mart_quien_gana no puede
    arrastrarlo: alimenta a historico_quien_gana, que guarda lo que SEPA
    publico. En un dia completo los dos dan lo mismo (test_quien_gana_nacional).

    Ordenado por pct_gana_cuando_compite, no por pct_victorias: esta ultima
    divide por todos los comparables de la categoria y no por los que la cadena
    ofrece, asi que premia el surtido amplio antes que el precio bajo.
    """
    indice = _indice_mismo_producto()
    # Recorre ~47 mil productos: se recalcula solo cuando cambia el indice.
    guardado = _quien_gana_nacional_guardado.get("valor")
    if guardado and guardado[0] is indice:
        return guardado[1]
    filas = mismo_producto.quien_gana_entre(indice, mismo_producto.cadenas_con_precio(indice))
    _quien_gana_nacional_guardado["valor"] = (indice, filas)
    return filas


_quien_gana_nacional_guardado: dict = {}


@api.get("/quien-gana")
def obtener_quien_gana(
    categoria: Optional[str] = Query(None, description="Filtrar por categoria exacta"),
):
    filas = _quien_gana_nacional()
    return [f for f in filas if f["categoria"] == categoria] if categoria else filas


@api.get("/quien-gana/categorias")
def obtener_categorias_disponibles():
    return sorted({f["categoria"] for f in _quien_gana_nacional()})


@api.get("/datos/indices")
def renovar_indices():
    """Deja en memoria y guardados los indices de los datos actuales. Lo pide el
    pipeline al terminar. Si las tablas no cambiaron, no hace nada."""
    for nombre, cargador, indice in (
        ("mismo_producto", "_cargar_indice_mismo_producto", _indice_mismo_producto),
        ("sucursales", "_cargar_indice_sucursales", _indice_sucursales),
    ):
        indice()
        fechas = _fechas_de_tablas(nombre)
        if fechas and fechas != _fechas_en_memoria.get(nombre):
            _cache.pop((cargador, (), ()), None)
            indice()
    # Quien falta y sus precios viejos cambian con la corrida, sin esperar las 6 h.
    _cache.pop(("_cargar_cadenas_ausentes", (), ()), None)
    _cache.pop(("_cargar_precios_viejos", (), ()), None)
    return {"al_dia": True}


@cachear
def _cargar_cadenas_ausentes():
    # Una fila por ausencia: unos pocos KB, sin cuota.
    return list(leer_tabla(f"{PROYECTO}.dbt_precios.historico_cadenas_ausentes"))


def _cadenas_ausentes() -> list:
    """Sin la tabla (deploy antes de la corrida de dbt) o si no se puede leer, no
    hay aviso y el resto sigue andando. La falla no queda cacheada."""
    try:
        return _cargar_cadenas_ausentes()
    except Exception as error:  # noqa: BLE001
        print(f"Sin cadenas ausentes: no se pudo leer historico_cadenas_ausentes ({error!r})")
        return []


@api.get("/datos/cadenas-de-otro-dia")
def obtener_cadenas_de_otro_dia():
    """Las cadenas que hoy se muestran con precios de otro dia y las que pasaron
    el tope y no estan en la comparacion (estas son las que avisa el sitio)."""
    indice, ausentes = _indice_mismo_producto(), _cadenas_ausentes()
    respuesta = mismo_producto.cadenas_de_otro_dia(indice, ausentes)
    if respuesta["ausentes"]:
        _, cadenas = _precios_viejos(indice, ausentes)
        for a in respuesta["ausentes"]:
            if a["cadena"] in cadenas:
                a["con_precios"] = True
    return respuesta


# ---------------------------------------------------------------------------
# Los ultimos precios de un super que falta (openspec
# ultimo-precio-de-un-super-ausente). Aparte del indice: ver precios_viejos.py.
# Se leen solo si falta alguien, con leer_tabla: ningun pedido consulta BigQuery.
# ---------------------------------------------------------------------------
@cachear
def _cargar_precios_viejos():
    return precios_viejos.armar(
        leer_tabla(f"{PROYECTO}.dbt_precios.ultimos_precios_de_ausentes"),
        leer_tabla(f"{PROYECTO}.dbt_precios.ultimas_promos_de_ausentes"),
    )


_candado_viejos = threading.Lock()


def _precios_viejos(indice=None, ausentes=None):
    """(precios viejos, cadenas de las que hoy se pueden mostrar). Sin las
    tablas no hay precios viejos y queda el cartel; la falla no se cachea."""
    ausentes = _cadenas_ausentes() if ausentes is None else ausentes
    if not ausentes:
        return precios_viejos.VACIO, frozenset()
    indice = _indice_mismo_producto() if indice is None else indice
    try:
        with _candado_viejos:
            viejos = _cargar_precios_viejos()
    except Exception as error:  # noqa: BLE001
        print(f"Sin precios de los super ausentes ({error!r})")
        return precios_viejos.VACIO, frozenset()
    return viejos, precios_viejos.vigentes(viejos, indice, ausentes)


def _viejos_de(pedidas, indice):
    """Los precios viejos de las cadenas pedidas (las de la zona)."""
    viejos, vigentes = _precios_viejos(indice)
    return viejos, vigentes & {c.strip() for c in pedidas or ()}


# /canasta y /canasta/detalle se retiraron el 2026-10-08 junto con la seccion
# Canasta basica (ver frontend/src/components/Presentacion.tsx). La composicion
# sigue: es la base del boton "Empezar con la canasta basica" de Tu canasta.

# Grupos para mostrar la composicion de la canasta. Es presentacion: el orden
# dentro de cada grupo es el de las listas y una categoria que falte aca cae en
# "Otros" en vez de desaparecer.
GRUPOS_CANASTA = {
    "Pan, harinas y almacen": [
        "Pan", "Galletitas saladas", "Galletitas dulces", "Arroz", "Harina", "Fideos",
        "Legumbres", "Azucar", "Dulces y mermeladas",
    ],
    "Frutas y verduras": ["Papa y tuberculos", "Verduras", "Frutas"],
    "Carnes y huevos": ["Carne vacuna", "Pollo", "Pescado", "Achuras y menudencias", "Fiambres", "Huevos"],
    "Lacteos": ["Leche fluida", "Quesos", "Yogur", "Manteca y margarina"],
    "Aceite y condimentos": ["Aceite", "Sal", "Otros condimentos", "Vinagre"],
    "Bebidas e infusiones": ["Gaseosas", "Aguas", "Jugos", "Cerveza", "Vinos y licores", "Cafe", "Yerba mate"],
}


@cachear
def _composicion_canasta():
    # La seed es chica y list_rows no consume cuota.
    filas = {f["categoria"]: dict(f) for f in cliente_bq.list_rows(f"{PROYECTO}.dbt_precios.composicion_canasta")}
    grupos = []
    for grupo, categorias in GRUPOS_CANASTA.items():
        items = [filas.pop(c) for c in categorias if c in filas]
        if items:
            grupos.append({"grupo": grupo, "items": items})
    if filas:
        grupos.append({"grupo": "Otros", "items": sorted(filas.values(), key=lambda f: f["categoria"])})
    return grupos


@api.get("/canasta/composicion")
def obtener_composicion_canasta():
    """Que tiene la canasta basica: cada categoria con su cantidad mensual por adulto.

    Sin esto el visitante veia un total de $243.000 sin saber que compraba con
    eso, y lo comparaba con Tu canasta de una familia entera.
    """
    return _composicion_canasta()


def _ctes_periodo_mensual(tabla: str) -> str:
    """Subconsultas que definen el periodo (un mes) y su cadena de eslabones.

    Las usan los dos endpoints de inflacion. Estaban copiadas en cada uno, y dos
    copias de la misma definicion terminan diciendo cosas distintas. Esperan el
    parametro @mes (DATE, primer dia del mes, o NULL para el mes de la ultima
    fecha cargada).

    EL PERIODO ES UN MES CALENDARIO (2026-10-27). Hasta esa fecha era la cadena
    contigua mas reciente, que arrancaba el 15-09 y crecia un dia por vez. Una
    serie que fallaba un solo dia quedaba afuera para siempre, asi que la
    cobertura se achicaba a medida que se acumulaba historia; y un periodo de 42
    dias no se puede comparar con nada publicado. Un mes se compara con el IPC.

    La cadena se recorre hacia atras desde la ultima fecha del mes siguiendo
    fecha_base, y se corta al llegar al mes anterior: el primer eslabon compara
    el primer dia del mes contra el ultimo del mes anterior, como un indice
    mensual. Si un hueco la corta antes, el periodo arranca despues del hueco y
    desde_inicio_de_mes lo dice: es menos pero es cierto. Nunca se multiplica
    salteando un eslabon que falta.

    Devuelve las CTE sin el WITH: quien la usa arranca con "WITH RECURSIVE".
    """
    return f"""
        eslabones AS (
            SELECT DISTINCT fecha_datos, fecha_base
            FROM `{tabla}`
            WHERE factor_vs_base IS NOT NULL
        ),
        limites AS (
            SELECT ultima, DATE_TRUNC(ultima, MONTH) AS inicio_mes
            FROM (
                SELECT MAX(fecha_datos) AS ultima
                FROM eslabones
                WHERE @mes IS NULL OR DATE_TRUNC(fecha_datos, MONTH) = @mes
            )
        ),
        cadena AS (
            SELECT e.fecha_datos, e.fecha_base
            FROM eslabones AS e
            JOIN limites AS l ON e.fecha_datos = l.ultima
            UNION ALL
            -- El eslabon anterior entra solo si su fecha final sigue dentro del
            -- mes: el que termina en el mes anterior es la base, no un eslabon.
            SELECT e.fecha_datos, e.fecha_base
            FROM eslabones AS e
            JOIN cadena AS c ON e.fecha_datos = c.fecha_base
            JOIN limites AS l ON c.fecha_base >= l.inicio_mes
        ),
        periodo AS (
            SELECT
                MIN(c.fecha_base) AS fecha_inicio,
                MAX(c.fecha_datos) AS fecha_fin,
                COUNT(DISTINCT c.fecha_datos) AS eslabones_esperados,
                ANY_VALUE(l.inicio_mes) AS mes,
                MIN(c.fecha_base) < ANY_VALUE(l.inicio_mes) AS desde_inicio_de_mes
            FROM cadena AS c, limites AS l
        ),
        encadenado AS (
            SELECT
                h.categoria,
                h.cadena,
                h.unidad_normalizada,
                -- Producto de los factores, via exp(suma de logaritmos).
                EXP(SUM(LN(h.factor_vs_base))) AS factor_total,
                COUNT(*) AS eslabones,
                MIN(h.fecha_base) AS desde,
                MAX(h.fecha_datos) AS hasta
            FROM `{tabla}` AS h
            JOIN cadena AS c USING (fecha_datos, fecha_base)
            WHERE h.factor_vs_base IS NOT NULL
            GROUP BY h.categoria, h.cadena, h.unidad_normalizada
        )"""


def _ctes_mercado(tabla: str) -> str:
    """El indice de MERCADO de cada categoria en el periodo: diario y del mes.

    Lo usan el resumen y la incidencia, que tienen que decir lo mismo de cada
    categoria. Cada dia, la categoria es la media geometrica de los factores de
    sus series (cadena x unidad) que tienen dato ese dia, con al menos 3
    cadenas; el mes encadena esos factores diarios (ver obtener_inflacion_resumen).

    Entran todas las unidades. La incidencia las filtraba a la unidad de la
    canasta y la misma pagina mostraba Verduras +4,48% en el ranking y +7,25% en
    la cascada (2026-10-27). La unidad importa para el peso, que es un precio
    por kilo o por litro, pero no para la variacion: cada relativo es de un
    producto contra si mismo.

    El minimo es de 3 EMPRESAS, no 3 cadenas (2026-10-28). Market, Express y
    Maxi son banderas de Carrefour y fijan precios juntas: Verduras se midio 16
    de los 27 dias de octubre con Carrefour, Market, Maxi y Coto, "4 cadenas" que
    son 2 empresas. Es la misma regla que ya usaban los destacados de El mismo
    producto. La empresa sale de la seed mapeo_cadenas (las banderas de una
    empresa comparten id_comercio); una cadena que no esta en la seed cuenta
    como empresa propia.

    Espera las CTE de _ctes_periodo_mensual antes. Devuelve diario y
    por_categoria, sin coma final.
    """
    return f"""
        diario AS (
            SELECT
                h.categoria,
                h.fecha_datos,
                EXP(AVG(LN(h.factor_vs_base))) AS factor,
                COUNT(*) AS series,
                COUNT(DISTINCT h.cadena) AS cadenas,
                COUNT(DISTINCT COALESCE(CAST(e.id_comercio AS STRING), h.cadena)) AS empresas
            FROM `{tabla}` AS h
            JOIN cadena AS c USING (fecha_datos, fecha_base)
            LEFT JOIN `{MAPEO_CADENAS}` AS e ON e.nombre_comercial = h.cadena
            WHERE h.factor_vs_base IS NOT NULL
            GROUP BY h.categoria, h.fecha_datos
            HAVING empresas >= 3
        ),
        por_categoria AS (
            SELECT
                categoria,
                EXP(SUM(LN(factor))) AS factor_total,
                COUNT(*) AS eslabones,
                CAST(ROUND(AVG(series)) AS INT64) AS series,
                -- El dia mas flaco: "al menos N empresas todos los dias". Las
                -- cadenas quedan como dato; el minimo se cuenta en empresas.
                MIN(cadenas) AS cadenas,
                MIN(empresas) AS empresas
            FROM diario
            GROUP BY categoria
        )"""


def armar_incidencia(filas: list[dict]) -> dict:
    """Cuanto aporta cada categoria a la variacion de la canasta del mes.

    Cada fila es una categoria de la canasta con `gasto` (cantidad del INDEC x
    precio al cierre del mes anterior; None si no hay precio) y `factor` (el
    indice de mercado del mes; None si la categoria no se pudo encadenar).

    La canasta es un indice de Laspeyres sobre esas categorias: pesa cada una
    por lo que se gastaba en ella al empezar el mes. La incidencia de una
    categoria es su peso por su variacion, y las incidencias SUMAN exactamente
    la variacion de la canasta: es lo que permite leerla como una cascada.

    Las categorias sin indice no se inventan: quedan afuera, los pesos se
    reparten entre las que si tienen, y la cobertura dice cuanto del gasto se
    midio. Una variacion sobre el 60% del gasto no es la de la canasta.

    Una categoria SIN PRECIO no se puede pesar, asi que tampoco entra en el
    denominador de la cobertura: va en `sin_precio`, separada de `sin_indice`
    (auditoria 2026-10-28; antes las dos iban juntas y la cobertura parecia
    sobre toda la canasta).
    """
    con_gasto = [f for f in filas if f["gasto"]]
    gasto_total = sum(f["gasto"] for f in con_gasto)
    medidas = [f for f in con_gasto if f["factor"] is not None]
    gasto_medido = sum(f["gasto"] for f in medidas)
    sin_precio = sorted(f["categoria"] for f in filas if not f["gasto"])
    sin_indice = sorted(f["categoria"] for f in con_gasto if f["factor"] is None)
    if not medidas:
        return {"variacion_canasta_pct": None, "cobertura_pct": 0.0, "categorias": [], "sin_indice": sin_indice, "sin_precio": sin_precio}

    categorias = []
    for f in medidas:
        peso = f["gasto"] / gasto_medido
        variacion = (f["factor"] - 1) * 100
        categorias.append(
            {
                "categoria": f["categoria"],
                "peso_pct": round(peso * 100, 2),
                "variacion_pct": round(variacion, 2),
                # Puntos porcentuales de la variacion de la canasta.
                "incidencia_pp": round(peso * variacion, 4),
                "cadenas": f["cadenas"],
            }
        )
    categorias.sort(key=lambda c: c["incidencia_pp"], reverse=True)
    variacion_canasta = sum(f["gasto"] / gasto_medido * (f["factor"] - 1) * 100 for f in medidas)
    return {
        "variacion_canasta_pct": round(variacion_canasta, 2),
        "cobertura_pct": round(gasto_medido / gasto_total * 100, 1),
        "categorias": categorias,
        "sin_indice": sin_indice,
        "sin_precio": sin_precio,
    }


def _parametro_mes(mes: Optional[str]) -> bigquery.ScalarQueryParameter:
    """"2026-10" -> DATE 2026-10-01; None deja que la consulta use el ultimo mes."""
    fecha = datetime.strptime(mes, "%Y-%m").date() if mes else None
    return bigquery.ScalarQueryParameter("mes", "DATE", fecha)


PATRON_MES = r"^\d{4}-(0[1-9]|1[0-2])$"


@api.get("/inflacion")
@cachear
def obtener_inflacion(
    categoria: Optional[str] = Query(None, description="Filtrar por categoria exacta"),
    mes: Optional[str] = Query(None, pattern=PATRON_MES, description="AAAA-MM; por defecto, el ultimo"),
):
    condiciones = []
    parametros = [_parametro_mes(mes)]

    if categoria:
        condiciones.append("e.categoria = @categoria")
        parametros.append(bigquery.ScalarQueryParameter("categoria", "STRING", categoria))

    where_extra = f"AND {' AND '.join(condiciones)}" if condiciones else ""

    tabla = f"{PROYECTO}.dbt_precios.historico_precios_cadena_categoria"

    # Se encadenan los factores diarios en vez de restar el nivel de precios de
    # dos fechas. El nivel es la mediana de los productos que hubiera ese dia, y
    # restar dos niveles mezcla cambios de precio con cambios de surtido: medido
    # sobre 564 combinaciones entre el 09-05 y el 09-07, 101 se desviaban mas de
    # un punto y "Bazar y hogar" en Disco daba +75,76% cuando en realidad ningun
    # precio se habia movido. El factor diario se calcula sobre los productos
    # presentes en ambas fechas (ver mart_precios_cadena_categoria).
    query = f"""
        WITH RECURSIVE {_ctes_periodo_mensual(tabla)},
        nivel_actual AS (
            SELECT h.categoria, h.cadena, h.unidad_normalizada, h.precio_mediano_unidad
            FROM `{tabla}` AS h, periodo
            WHERE h.fecha_datos = periodo.fecha_fin
        )
        SELECT
            e.categoria,
            e.cadena,
            -- La unidad es parte del grano: una cadena puede tener dos filas en
            -- la misma categoria (ej. jugos en cc y en unidad). Sin este campo
            -- se veian dos "Coto" con numeros distintos y sin forma de saber
            -- cual era cual.
            e.unidad_normalizada,
            -- Puede ser nulo desde el 2026-10-27: el factor usa todas las gamas
            -- y el nivel solo la economica, que en una cadena chica puede no
            -- llegar al minimo de muestras.
            n.precio_mediano_unidad AS precio_actual,
            ROUND((e.factor_total - 1) * 100, 2) AS variacion_pct,
            p.fecha_inicio,
            p.fecha_fin
        FROM encadenado AS e
        CROSS JOIN periodo AS p
        LEFT JOIN nivel_actual AS n
            USING (categoria, cadena, unidad_normalizada)
        -- Solo series con la cadena COMPLETA en el mes: un eslabon por cada
        -- fecha del periodo. Una serie a la que le falta un dia no se puede
        -- encadenar, y multiplicar salteando el hueco daria un numero inventado.
        WHERE e.eslabones = p.eslabones_esperados
        {where_extra}
        ORDER BY e.categoria, variacion_pct DESC
    """

    job_config = bigquery.QueryJobConfig(query_parameters=parametros)
    resultados = cliente_bq.query(query, job_config=job_config).result()
    return [dict(fila) for fila in resultados]


@api.get("/inflacion/resumen")
@cachear
def obtener_inflacion_resumen(
    mes: Optional[str] = Query(None, pattern=PATRON_MES, description="AAAA-MM; por defecto, el ultimo"),
):
    """Variacion de mercado por categoria en un mes, para leer de un vistazo.

    La pagina antes obligaba a elegir una categoria y mostraba sus cadenas por
    separado. Eso parte las series en grupos chicos y, como la mayoria de los
    precios no se mueve de un dia al otro, casi siempre se veian ceros: habia
    que adivinar que categoria mirar. Este endpoint responde la pregunta al
    reves, que es la que trae al lector: QUE se movio.

    SE ENCADENA EL MERCADO, NO CADA SERIE (2026-10-27). Cada dia, el factor de
    una categoria es la media geometrica de los factores de sus series (cadena x
    unidad) que tienen dato ESE dia, y el del mes encadena esos factores
    diarios. Antes se encadenaba cada serie por separado y solo entraban las que
    tenian todos los dias: una cadena que faltaba un dia sacaba su serie entera,
    y una categoria sin 3 series completas desaparecia. Asi trabajan los indices
    de precios: el agregado elemental de cada periodo se calcula sobre la
    muestra que hay en ese periodo.

    Sin datos de volumen de ventas no hay con que ponderar, asi que cada serie
    pesa igual. Cada dia la categoria necesita 3 empresas: con menos, el numero
    no es el mercado sino un supermercado, y ese dia falta el eslabon.
    """
    tabla = f"{PROYECTO}.dbt_precios.historico_precios_cadena_categoria"
    query = f"""
        WITH RECURSIVE {_ctes_periodo_mensual(tabla)},
        {_ctes_mercado(tabla)}
        SELECT
            c.categoria,
            ROUND((c.factor_total - 1) * 100, 2) AS variacion_pct,
            c.series,
            c.cadenas,
            c.empresas,
            p.fecha_inicio,
            p.fecha_fin,
            p.mes,
            p.desde_inicio_de_mes
        FROM por_categoria AS c
        CROSS JOIN periodo AS p
        -- Un eslabon por cada fecha del periodo: una categoria a la que le
        -- falta un dia (menos de 3 empresas ese dia) no se puede encadenar.
        WHERE c.eslabones = p.eslabones_esperados
        ORDER BY variacion_pct DESC
    """
    job_config = bigquery.QueryJobConfig(query_parameters=[_parametro_mes(mes)])
    return [dict(fila) for fila in cliente_bq.query(query, job_config=job_config).result()]


@api.get("/inflacion/incidencia")
@cachear
def obtener_inflacion_incidencia(
    mes: Optional[str] = Query(None, pattern=PATRON_MES, description="AAAA-MM; por defecto, el ultimo"),
):
    """Cuanto subio la canasta basica en el mes y cuanto aporto cada categoria.

    El ranking de categorias dice que se movio, pero no cuanto pesa: Sal +4% y
    Carne +1% no se pueden sumar. La incidencia los pone en la misma escala,
    puntos de la canasta, ponderando cada categoria por lo que se gasta en ella
    con las cantidades del INDEC (seed composicion_canasta). Es la forma en que
    el INDEC explica el IPC.

    El precio que da el peso es el del cierre del mes anterior (fecha_inicio),
    mediana entre cadenas del nivel de la gama economica, que es la que usa la
    canasta. El indice de cada categoria es el mismo del resumen, con todas sus
    unidades. Lee el historico (unos MB).
    """
    tabla = f"{PROYECTO}.dbt_precios.historico_precios_cadena_categoria"
    canasta = f"{PROYECTO}.dbt_precios.composicion_canasta"
    query = f"""
        WITH RECURSIVE {_ctes_periodo_mensual(tabla)},
        {_ctes_mercado(tabla)},
        precio_base AS (
            SELECT
                h.categoria,
                h.unidad_normalizada,
                APPROX_QUANTILES(h.precio_mediano_unidad, 2)[OFFSET(1)] AS precio
            FROM `{tabla}` AS h, periodo AS p
            WHERE h.fecha_datos = p.fecha_inicio
                AND h.precio_mediano_unidad IS NOT NULL
            GROUP BY h.categoria, h.unidad_normalizada
        )
        SELECT
            s.categoria,
            s.cantidad * b.precio AS gasto,
            -- Solo con la cadena entera del mes; si no, la categoria no se mide.
            IF(m.eslabones = p.eslabones_esperados, m.factor_total, NULL) AS factor,
            m.cadenas,
            p.fecha_inicio,
            p.fecha_fin,
            p.mes,
            p.desde_inicio_de_mes
        FROM `{canasta}` AS s
        CROSS JOIN periodo AS p
        LEFT JOIN precio_base AS b
            ON b.categoria = s.categoria AND b.unidad_normalizada = s.unidad
        LEFT JOIN por_categoria AS m
            ON m.categoria = s.categoria
    """
    job_config = bigquery.QueryJobConfig(query_parameters=[_parametro_mes(mes)])
    filas = [dict(fila) for fila in cliente_bq.query(query, job_config=job_config).result()]
    if not filas:
        return None
    periodo = {k: filas[0][k] for k in ("fecha_inicio", "fecha_fin", "mes", "desde_inicio_de_mes")}
    return {**periodo, **armar_incidencia(filas)}


class DescripcionCanasta(BaseModel):
    descripcion: str


class CalcularCanastaRequest(BaseModel):
    items: list
    localidades: list


@api.post("/canasta-personalizada/interpretar")
def interpretar_canasta_personalizada(datos: DescripcionCanasta):
    from google.genai import errors as genai_errors  # tarda en importar: recien al usar Gemini

    # El plan gratuito de Gemini admite 15 pedidos por minuto. Pasado eso
    # responde 429, que sin esto llegaba al usuario como un error 500 generico.
    try:
        return interpretar_descripcion(datos.descripcion)
    except genai_errors.APIError as error:
        if error.code == 429:
            return JSONResponse(status_code=503, content={
                "detail": "Hay muchas canastas armándose al mismo tiempo. Probá de nuevo en un minuto, "
                          "o armá la tuya con la canasta básica o eligiendo las categorías a mano."})
        raise


@api.post("/canasta-personalizada/calcular")
def calcular_canasta_personalizada(datos: CalcularCanastaRequest):
    return calcular_costo_canasta(cliente_bq, datos.items, datos.localidades)


@api.get("/canasta-personalizada/categorias")
def obtener_categorias_canasta():
    """Categorias que se pueden agregar a mano a Tu canasta.

    Cada una con la unidad en la que se cotiza y una cantidad mensual sugerida.
    Sale del mismo diccionario que usa la IA, asi que lo que se agrega a mano y lo
    que propone el modelo siempre coinciden en la unidad. No consulta BigQuery.
    """
    return [
        {"categoria": nombre, "unidad": datos["unidad"], "cantidad_sugerida": datos["cantidad"]}
        for nombre, datos in sorted(CATEGORIAS.items())
    ]


# ---------------------------------------------------------------------------
# Optimizar la compra entre sucursales cercanas (Fase 4)
#
# Mismo patron que El mismo producto y que el mapa: la tabla se carga entera con
# leer_tabla (que no consume cuota) y la busqueda pasa en memoria. Optimizar en
# BigQuery seria una consulta por visitante y por cada cambio de radio.
# ---------------------------------------------------------------------------
_candado_sucursales = threading.Lock()

# Tope de items por pedido. La canasta mas grande que arma la IA ronda las 60
# categorias; el limite existe para que un pedido armado a mano no obligue a
# recorrer la zona entera con una lista interminable.
MAXIMO_ITEMS_OPTIMIZAR = 80


# Las tablas de las que sale cada indice que se guarda ya armado (openspec
# mismo-producto-rapido-en-frio). Si alguna cambia, el guardado no sirve.
TABLAS_DE_INDICE = {
    "mismo_producto": ("mart_mismo_producto", "mart_cambio_precio"),
    "sucursales": ("mart_precio_categoria_sucursal",),
}
# Con que fechas se cargo lo que esta en memoria.
_fechas_en_memoria: dict = {}


def _fechas_de_tablas(nombre: str) -> list[str] | None:
    """Cuando cambio cada tabla del indice (metadatos, sin consulta), o None si
    no hay donde guardar o no se pudo saber."""
    if not indices_guardados.activa():
        return None
    try:
        return [cliente_bq.get_table(f"{PROYECTO}.dbt_precios.{t}").modified.isoformat()
                for t in TABLAS_DE_INDICE[nombre]]
    except Exception as error:  # noqa: BLE001 - sin fechas se arma desde los marts
        print(f"No se pudo saber cuando cambiaron las tablas de {nombre} ({error!r})")
        return None


def _guardado_o_armado(nombre: str, armar):
    """El indice guardado si es de estas tablas; si no, lo arma y lo guarda.
    armar devuelve (indice, si esta completo como para guardarlo)."""
    # Las fechas se toman antes de leer: si el mart cambia en el medio, lo
    # guardado queda con la fecha vieja y la proxima instancia lo descarta.
    fechas = _fechas_de_tablas(nombre)
    _fechas_en_memoria[nombre] = fechas
    if fechas:
        with etapa(f"cargar_{nombre}"):
            indice = indices_guardados.leer(nombre, fechas)
        if indice is not None:
            return indice
    with etapa(f"indice_{nombre}"):
        indice, completo = armar()
    if fechas and completo:
        with etapa(f"guardar_{nombre}"):
            indices_guardados.guardar(nombre, fechas, indice)
    return indice


@cachear
def _cargar_indice_sucursales():
    return _guardado_o_armado("sucursales", lambda: (precios_por_sucursal.armar_indice(
        leer_tabla(f"{PROYECTO}.dbt_precios.mart_precio_categoria_sucursal")), True))


def _indice_sucursales():
    _esperar_turno("sucursales")
    with _candado_sucursales:
        return _cargar_indice_sucursales()


class OptimizarCompraRequest(BaseModel):
    items: list
    latitud: float
    longitud: float
    radio_km: float = 2.0
    max_sucursales: int = 3


@api.post("/canasta-personalizada/optimizar")
def optimizar_compra_canasta(datos: OptimizarCompraRequest):
    """En que sucursales cercanas conviene comprar la canasta, con 1, 2 o 3 paradas."""
    if not datos.items:
        return JSONResponse(status_code=422, content={"detail": "La canasta está vacía."})
    if len(datos.items) > MAXIMO_ITEMS_OPTIMIZAR:
        return JSONResponse(
            status_code=422,
            content={"detail": f"Son demasiadas categorías: el máximo es {MAXIMO_ITEMS_OPTIMIZAR}."},
        )
    return precios_por_sucursal.optimizar(
        _indice_sucursales(),
        datos.items,
        datos.latitud,
        datos.longitud,
        datos.radio_km,
        datos.max_sucursales,
    )


class CanastaPorCadenaRequest(BaseModel):
    items: list
    localidades: list = []


@api.post("/canasta-personalizada/por-cadena")
def canasta_por_cadena(datos: CanastaPorCadenaRequest):
    """Tu canasta en cada cadena: cuanto sale la compra entera en cada una.

    Sale del mismo indice en memoria que "Donde comprarla": no consulta BigQuery.
    Las cadenas se comparan por su nivel de precios en productos identicos, que
    sale del indice de El mismo producto (ver canasta_por_cadena).
    """
    if not datos.items:
        return JSONResponse(status_code=422, content={"detail": "La canasta está vacía."})
    if len(datos.items) > MAXIMO_ITEMS_OPTIMIZAR:
        return JSONResponse(
            status_code=422,
            content={"detail": f"Son demasiadas categorías: el máximo es {MAXIMO_ITEMS_OPTIMIZAR}."},
        )
    items = [i for i in datos.items if isinstance(i, dict)]
    localidades = [l for l in datos.localidades if isinstance(l, dict)][:3]
    return precios_por_sucursal.canasta_por_cadena(
        _indice_sucursales(), items, localidades, niveles=_niveles_por_cadena()
    )


# Una localidad se ofrece si tiene precio en al menos esta cantidad de
# categorias: con menos, casi cualquier canasta quedaria a medio cotizar.
CATEGORIAS_MINIMAS_LOCALIDAD = 15


@cachear
def _localidades_canasta():
    """Localidades donde se puede cotizar Tu canasta, leidas una vez.

    Hasta el 2026-09-24 cada texto del buscador era una consulta a BigQuery
    (10 MB facturados como minimo, y una clave de cache nueva por cada letra):
    la unica parte de Tu canasta que gastaba cuota por visitante. Ademas
    comparaba con LIKE en minusculas, asi que "cordoba" no encontraba
    "Cordoba" con tilde. Ahora el mart se lee con leer_tabla, que no consume
    cuota, y se busca en memoria con la misma normalizacion que los demas
    buscadores. Sale del mart de precios por categoria, contra el que cotiza
    la canasta, y no del de canasta basica, que solo tiene las localidades con
    la canasta INDEC completa.
    """
    tabla = cliente_bq.get_table(f"{PROYECTO}.dbt_precios.mart_precio_categoria_localidad")
    campos = [c for c in tabla.schema if c.name in ("localidad", "provincia", "categoria", "fecha_datos")]
    filas = list(leer_tabla(tabla, campos))
    with etapa("indice_localidades"):
        return armar_localidades(filas, CATEGORIAS_MINIMAS_LOCALIDAD)


def armar_localidades(filas, categorias_minimas: int) -> list[dict]:
    """Localidades del ultimo dia con precio en suficientes categorias, ordenadas."""
    if not filas:
        return []
    ultima = max(f["fecha_datos"] for f in filas)
    categorias: dict = {}
    for f in filas:
        # Sin provincia no se puede cotizar: calcular la pide para no mezclar
        # localidades homonimas de provincias distintas.
        if f["fecha_datos"] == ultima and f["localidad"] and f["provincia"]:
            categorias.setdefault((f["localidad"], f["provincia"]), set()).add(f["categoria"])
    return [
        {"localidad": loc, "provincia": prov, "_texto": mismo_producto.normalizar(loc)}
        for (loc, prov), cats in sorted(categorias.items())
        if len(cats) >= categorias_minimas
    ]


def filtrar_localidades(localidades: list[dict], busqueda: Optional[str], limite: int) -> list[dict]:
    buscado = mismo_producto.normalizar(busqueda or "").strip()
    elegidas = [l for l in localidades if buscado in l["_texto"]] if buscado else localidades
    return [{"localidad": l["localidad"], "provincia": l["provincia"]} for l in elegidas[:limite]]


@api.get("/canasta-personalizada/localidades")
def obtener_localidades_disponibles(
    busqueda: Optional[str] = Query(None, description="Buscar localidad por texto"),
    limite: int = Query(50, le=200, description="Cantidad maxima de resultados"),
):
    return filtrar_localidades(_localidades_canasta(), busqueda, limite)


# ---------------------------------------------------------------------------
# El mismo producto
#
# La tabla se carga entera y se busca en memoria (ver mismo_producto.py). Los
# tres endpoints comparten la misma carga cacheada, y ninguno consulta BigQuery:
# la tabla se lee con leer_tabla.
#
# Las rutas fijas (/buscar, /destacados) van antes que /{id_producto}: FastAPI
# resuelve en orden de declaracion y si no "buscar" se tomaria como un id.
# ---------------------------------------------------------------------------
_candado_mismo_producto = threading.Lock()


@cachear
def _cargar_indice_mismo_producto():
    # leer_tabla no es una consulta y no consume la cuota. El mart tiene solo el
    # ultimo dia, asi que no hace falta filtrar por fecha.
    def armar():
        cambios = _cargar_cambios_de_precio()
        indice = mismo_producto.armar_indice(leer_tabla(f"{PROYECTO}.dbt_precios.mart_mismo_producto"), cambios)
        # Sin cambios de precio puede haber fallado su lectura: no se guarda asi.
        return indice, bool(cambios)

    return _guardado_o_armado("mismo_producto", armar)


def _cargar_cambios_de_precio() -> dict:
    """Los cambios de precio recientes (mart_cambio_precio, historia-de-precio).

    Es un agregado de la pagina, no su base: si el mart todavia no existe (deploy
    antes de la corrida de dbt) o no se puede leer, Mismo producto sigue andando
    sin la linea de "subio/bajo" en vez de caerse entero."""
    try:
        return mismo_producto.armar_cambios(leer_tabla(f"{PROYECTO}.dbt_precios.mart_cambio_precio"))
    except Exception as error:  # noqa: BLE001
        print(f"Sin cambios de precio: no se pudo leer mart_cambio_precio ({error!r})")
        return {}


def _indice_mismo_producto():
    _esperar_turno("mismo_producto")
    # Sin el candado, dos pedidos a una instancia recien levantada cargarian la tabla dos veces.
    with _candado_mismo_producto:
        return _cargar_indice_mismo_producto()


# Los puntos toman la marca y el producto de este indice, en memoria (openspec puntos-changuito).
puntos.proveedor_indice = _indice_mismo_producto


@api.get("/mismo-producto/buscar")
def buscar_mismo_producto(
    q: str = Query(..., min_length=2, max_length=80, description="Palabras de la descripcion o la marca"),
    limite: int = Query(20, ge=1, le=150),
    parecidos: bool = Query(False, description="Con pocos resultados, sumar los que tienen casi todas las palabras"),
    cadenas: Optional[str] = Query(None, max_length=1500, description="Las de la zona, separadas por coma"),
):
    indice = _indice_mismo_producto()
    viejos, ausentes = _viejos_de((cadenas or "").split(","), indice) if cadenas else (precios_viejos.VACIO, frozenset())
    otros = precios_viejos.solo_de(viejos, indice, ausentes) if ausentes else None
    respuesta = mismo_producto.buscar(indice, q, limite, corregir=True, parecidos=parecidos, otros=otros)
    return precios_viejos.con_precios(respuesta, viejos, ausentes)


class ListaDeProductos(BaseModel):
    items: list
    # Las cadenas de la zona del usuario, con los nombres crudos de /zonas. Una
    # que no tiene precios ese dia se ignora, como en /quien-gana/zona.
    cadenas: list[str] | None = None
    # Los mayoristas cerca de la zona (de /zonas, openspec sumar-mayoristas): se
    # muestran aparte y no entran en ningun total.
    mayoristas: list[str] | None = None


@api.post("/mismo-producto/lista")
def cotizar_lista_de_productos(datos: ListaDeProductos):
    """Tu lista: cuanto sale una lista de productos exactos en cada cadena.

    Sale del mismo indice en memoria que el resto de la seccion, asi que no
    consulta BigQuery por mas listas que se armen.
    """
    if not datos.items:
        return JSONResponse(status_code=422, content={"detail": "La lista está vacía."})
    items = [i for i in datos.items if isinstance(i, dict)]
    indice = _indice_mismo_producto()
    respuesta = mismo_producto.cotizar_lista(indice, items, datos.cadenas, datos.mayoristas)
    if not datos.cadenas:
        return respuesta
    viejos, ausentes = _viejos_de(datos.cadenas, indice)
    return precios_viejos.sumar_a_la_lista(respuesta, items, viejos, indice, ausentes)


class PedidoDeParecidos(BaseModel):
    ids: list[str] = Field(..., min_length=1, max_length=50)
    cadenas: list[str] = Field(..., min_length=1, max_length=40)


@api.post("/mismo-producto/parecidos")
def buscar_parecidos(datos: PedidoDeParecidos):
    """"Baja el total" (openspec terminar-la-compra): hasta 3 productos parecidos
    y mas baratos por cada uno, con sus precios en las cadenas pedidas. Sale del
    indice en memoria: no consulta BigQuery."""
    return {"productos": parecidos.parecidos(_indice_mismo_producto(), datos.ids, datos.cadenas)}


class DondeComprarLista(BaseModel):
    items: list
    latitud: float
    longitud: float
    radio_km: float = 3.0


@api.post("/mismo-producto/lista/donde-comprar")
def donde_comprar_lista(datos: DondeComprarLista):
    """Mi compra: en 1, 2 o 3 cadenas con sucursal cerca, con el precio de cada
    cadena (openspec mi-compra). Sale de los indices en memoria del mapa y de
    Mismo producto: no consulta BigQuery."""
    items = [i for i in datos.items if isinstance(i, dict)]
    if not items:
        return JSONResponse(status_code=422, content={"detail": "La lista está vacía."})
    if len(items) > mismo_producto.MAXIMO_PRODUCTOS_LISTA:
        return JSONResponse(status_code=422, content={
            "detail": f"Son demasiados productos: el máximo es {mismo_producto.MAXIMO_PRODUCTOS_LISTA}."})
    mapa = _indice_mapa()
    return mismo_producto.donde_comprar_lista(
        _indice_mismo_producto(), mapa.sucursales, mapa.es_farmacia, items,
        datos.latitud, datos.longitud, datos.radio_km,
    )


# ---------------------------------------------------------------------------
# Precio y nutricion (openspec nutricion-por-peso). Las tablas estan en memoria
# (nutricion.py) y los precios son los del indice de Mismo producto: no consulta
# BigQuery.
# ---------------------------------------------------------------------------
@api.get("/nutricion/ranking")
def obtener_ranking_nutricional(
    nutriente: Literal["proteina", "proteina_liviana", "fibra"] = "proteina",
    categoria: Optional[str] = Query(None, max_length=80),
    cadenas: Optional[list[str]] = Query(None, description="Las cadenas de la zona del usuario"),
):
    return nutricion.ranking(_indice_mismo_producto(), nutriente, categoria, cadenas)


@api.get("/nutricion/producto/{id_producto}")
def obtener_nutricion_del_producto(id_producto: str, cadenas: Optional[list[str]] = Query(None)):
    respuesta = nutricion.del_producto(_indice_mismo_producto(), id_producto, cadenas)
    if respuesta is None:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return respuesta


MAXIMO_PRODUCTOS_POR_PEDIDO = 60


class ProductosDeTuTicket(BaseModel):
    ids: list[str] = Field(min_length=1, max_length=MAXIMO_PRODUCTOS_POR_PEDIDO)


@api.post("/nutricion/productos")
def obtener_nutricion_de_productos(datos: ProductosDeTuTicket):
    """Tabla y tamaño de los productos de un ticket (openspec del-ticket-al-plato),
    del indice en memoria: no consulta BigQuery."""
    return nutricion.de_productos(_indice_mismo_producto(), datos.ids)


# ---------------------------------------------------------------------------
# Señales anonimas de uso (openspec senales-anonimas)
#
# Apagadas salvo SENALES_ACTIVAS=1. Cada tanda se valida contra los indices en
# memoria (rubros del mapa, productos de Mismo producto, zonas) y se junta en
# un buffer que se sube con load jobs: ningun evento consulta BigQuery. La IP
# se usa solo para el tope en memoria y no se guarda.
# ---------------------------------------------------------------------------
_topes_senales = senales.Topes()
_buffer_senales = senales.Buffer(PROYECTO, lambda: cliente_bq)
_rubros_senales: dict = {}


def _rubros_para_senales() -> dict:
    """slug -> nombre de los rubros del mapa, armado una vez por indice."""
    indice = _indice_mapa()
    if _rubros_senales.get("indice") is not indice:
        rubros = {r or mapa_promos.SIN_RUBRO for r in set(indice.rubro)}
        _rubros_senales.update(indice=indice, rubros={mapa_promos.slug_rubro(r): r for r in rubros})
    return _rubros_senales["rubros"]


def _categoria_de_busqueda(texto: str) -> str | None:
    resultados = mismo_producto.buscar(_indice_mismo_producto(), texto, 1)
    return resultados[0].get("categoria") if resultados else None


@api.get("/senales/estado")
def estado_senales():
    return {"activas": senales.activas()}


@api.post("/senales", status_code=204)
async def recibir_senales(request: Request):
    if not senales.activas():
        return JSONResponse(status_code=503, content={"detail": "Las señales anónimas no están activas."})
    # sendBeacon manda el cuerpo como texto: se lee a mano y con tope de tamaño.
    crudo = await request.body()
    if len(crudo) > 8_000:
        return JSONResponse(status_code=413, content={"detail": "Tanda demasiado grande."})
    try:
        cuerpo = json.loads(crudo)
    except ValueError:
        return JSONResponse(status_code=422, content={"detail": "No es JSON."})
    filas = senales.validar_tanda(
        cuerpo,
        rubros=_rubros_para_senales(),
        productos=_indice_mismo_producto(),
        zonas={(z["provincia"], z["nombre"]) for z in obtener_zonas()},
        categoria_de=_categoria_de_busqueda,
        hoy=senales.hoy_en_argentina(),
    )
    if filas:
        aceptados = _topes_senales.cuantos(filas[0]["id_dia"], _ip_del_pedido(request), len(filas))
        if aceptados:
            _buffer_senales.agregar(filas[:aceptados])
    return None


# ---------------------------------------------------------------------------
# Mis gastos: leer la foto de un ticket (openspec mis-gastos-y-barra-nueva)
#
# La foto llega en base64 dentro de un JSON, se manda a Gemini en memoria y se
# descarta: no se escribe en disco ni en los registros (Cloud Run registra la
# URL del pedido, no el cuerpo). El cruce con SEPA usa el indice de Mismo
# producto que ya esta en memoria y la tabla de CUIT de stg_comercio, leida con
# leer_tabla: ningun pedido consulta BigQuery.
# ---------------------------------------------------------------------------
_topes_tickets = tickets.Topes()


@cachear
def _tabla_cuit():
    return tickets.armar_tabla_cuit(leer_tabla(f"{PROYECTO}.dbt_precios.stg_comercio"))


def _cliente_gemini_tickets():
    from interpretar_canasta import _cliente_gemini

    return _cliente_gemini()


def _ip_del_pedido(request: Request) -> str:
    # Cloud Run pone la IP del visitante primera en X-Forwarded-For.
    reenviada = request.headers.get("x-forwarded-for", "")
    return reenviada.split(",")[0].strip() or (request.client.host if request.client else "")


# Lectura falsa para la suite de recorridos (openspec recorrido-completo-probado):
# con TICKETS_FALSOS=1 devuelve una lectura fija sin llamar a Gemini. En Cloud
# Run (K_SERVICE) no vale, asi que no se puede prender en produccion.
_FIXTURES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fixtures")
_TICKET_FALSO = os.path.join(_FIXTURES, "ticket_leido.json")


def tickets_falsos() -> bool:
    return os.getenv("TICKETS_FALSOS") == "1" and not os.getenv("K_SERVICE")


if os.getenv("TICKETS_FALSOS") == "1" and os.getenv("K_SERVICE"):
    logging.getLogger("tickets").error(
        "TICKETS_FALSOS esta presente en Cloud Run: se ignora. Sacar la variable del servicio.")


def _leer_ticket_falso() -> dict:
    # TICKET_FALSO=carniceria sirve fixtures/tickets/carniceria.json (otros comercios).
    nombre = os.path.basename(os.getenv("TICKET_FALSO", ""))
    ruta = os.path.join(_FIXTURES, "tickets", f"{nombre}.json") if nombre else _TICKET_FALSO
    with open(ruta, encoding="utf-8") as archivo:
        lectura = json.load(archivo)
    # La fecha es la de hoy: asi el gasto cae en el mes que Mis gastos muestra.
    lectura["fecha"] = datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).date().isoformat()
    return lectura


class FotosDeTicket(BaseModel):
    fotos: list[str]


# La lectura de fotos queda apagada hasta activar Gemini pago (2026-11-23): con
# la API gratis Google puede usar lo que se le manda para mejorar sus modelos, y
# el aviso de Mis gastos promete que la foto no se guarda. Se prende con
# FOTOS_DE_TICKETS=1 en el servicio, sin volver a compilar el frontend: la pagina
# pregunta a /gastos/estado.
def fotos_de_tickets_activas() -> bool:
    return os.getenv("FOTOS_DE_TICKETS") == "1"


# El mapa categoria -> rubro de Mis gastos se arma una vez por indice (app-para-el-usuario).
_rubros_armados: dict = {}


def _rubros_de_gastos(indice) -> dict[str, str]:
    if _rubros_armados.get("indice") is not indice:
        _rubros_armados.update(
            indice=indice,
            rubros=mismo_producto.rubros_por_categoria(
                indice, lambda r: compartir.nombre_de_rubro(mapa_promos.slug_rubro(r))
            ),
        )
    return _rubros_armados["rubros"]


@api.get("/gastos/estado")
def estado_gastos(esperar: bool = False):
    """Si se leen fotos y como agrupar por rubro. Sale de memoria: no consulta BigQuery.

    Por defecto no espera la carga del indice de Mismo producto, que en un
    arranque en frio tarda unos 20 s: si no esta, rubros va vacio con
    rubros_pendientes y la pagina vuelve a preguntar con esperar=1. Ese segundo
    pedido queda abierto hasta que este: sin un pedido abierto Cloud Run recorta
    la CPU y la carga en segundo plano casi no avanza."""
    fotos = fotos_de_tickets_activas()
    indice = None if esperar else _indice_si_esta_cargado()
    if indice is None and not esperar:
        return {"fotos": fotos, "rubros": {}, "rubros_pendientes": True}
    try:
        rubros = _rubros_de_gastos(indice if indice is not None else _indice_mismo_producto())
    except Exception:
        rubros = {}
    return {"fotos": fotos, "rubros": rubros}


@api.post("/gastos/leer-ticket")
def leer_ticket(datos: FotosDeTicket, request: Request):
    import base64
    import binascii

    if not fotos_de_tickets_activas():
        return JSONResponse(status_code=503, content={
            "detail": "Por ahora la lectura de fotos de tickets no está disponible. Podés anotar el monto a mano."})

    if not 1 <= len(datos.fotos) <= tickets.MAXIMO_FOTOS:
        return JSONResponse(status_code=422, content={
            "detail": f"Mandá entre 1 y {tickets.MAXIMO_FOTOS} fotos del mismo ticket."})
    fotos = []
    for foto in datos.fotos:
        if len(foto) * 3 // 4 > tickets.MAXIMO_BYTES_POR_FOTO:
            return JSONResponse(status_code=413, content={"detail": "La foto es demasiado grande."})
        try:
            fotos.append(base64.b64decode(foto, validate=True))
        except (binascii.Error, ValueError):
            return JSONResponse(status_code=422, content={"detail": "La foto no llegó bien. Probá de nuevo."})

    tope = _topes_tickets.permitir(_ip_del_pedido(request))
    if tope == "ip":
        return JSONResponse(status_code=429, content={
            "detail": "Cargaste muchos tickets en la última hora. Probá de nuevo más tarde, "
                      "o anotá el monto a mano."})
    if tope == "dia":
        return JSONResponse(status_code=503, content={
            "detail": "Hoy se leyeron muchos tickets y llegamos al tope del día. Probá mañana, "
                      "o anotá el monto a mano."})

    from google.genai import errors as genai_errors  # tarda en importar: recien al usar Gemini

    falso = tickets_falsos()
    cliente = None if falso else _cliente_gemini_tickets()

    def elegir(pendientes, categorias):
        return {} if falso else tickets.elegir_con_gemini(cliente, pendientes, categorias)

    try:
        crudo = _leer_ticket_falso() if falso else tickets.leer_con_gemini(cliente, fotos)
        lectura = tickets.limpiar_lectura(crudo, _tabla_cuit())
        if not lectura["legible"]:
            return {"legible": False}
        if lectura["tipo"] == "comercio":
            # Sin lineas que vincular: ni el indice ni un segundo pedido a Gemini.
            return lectura
        ticket = tickets.vincular(lectura, _indice_mismo_producto(), _tabla_cuit(), elegir)
    except genai_errors.APIError as error:
        if error.code == 429:
            return JSONResponse(status_code=503, content={
                "detail": "Hay muchos tickets leyéndose al mismo tiempo. Probá de nuevo en un minuto."})
        raise
    except json.JSONDecodeError:
        return {"legible": False}
    return {"legible": True, "tipo": "super", "ticket": ticket, "constantes": tickets.CONSTANTES_PARA_LA_PAGINA}


class FotoDeTabla(BaseModel):
    foto: str


def _leer_tabla_falsa() -> dict:
    # TABLA_FALSA=porcion|100g|kj|ilegible sirve fixtures/tablas/<nombre>.json. No vale en Cloud Run.
    nombre = os.path.basename(os.getenv("TABLA_FALSA", ""))
    with open(os.path.join(_FIXTURES, "tablas", f"{nombre}.json"), encoding="utf-8") as archivo:
        return json.load(archivo)


def _recibir_foto(foto_base64: str, request: Request, a_mano: str):
    """La foto en memoria de un pedido de lectura (tabla del envase, plato).
    Comparte interruptor, limites y topes con los tickets. Devuelve (foto, None)
    o (None, respuesta de error); a_mano dice que puede hacer la persona sin foto."""
    import base64
    import binascii

    if not fotos_de_tickets_activas():
        return None, JSONResponse(status_code=503, content={
            "detail": f"Por ahora la lectura de fotos no está disponible. Podés {a_mano}."})
    if len(foto_base64) * 3 // 4 > tickets.MAXIMO_BYTES_POR_FOTO:
        return None, JSONResponse(status_code=413, content={"detail": "La foto es demasiado grande."})
    try:
        foto = base64.b64decode(foto_base64, validate=True)
    except (binascii.Error, ValueError):
        return None, JSONResponse(status_code=422, content={"detail": "La foto no llegó bien. Probá de nuevo."})

    tope = _topes_tickets.permitir(_ip_del_pedido(request))
    if tope == "ip":
        return None, JSONResponse(status_code=429, content={
            "detail": f"Leíste muchas fotos en la última hora. Probá de nuevo más tarde, o podés {a_mano}."})
    if tope == "dia":
        return None, JSONResponse(status_code=503, content={
            "detail": f"Hoy se leyeron muchas fotos y llegamos al tope del día. Podés {a_mano}."})
    return foto, None


def _leer_foto_con_gemini(leer, falsa: dict | None):
    """Corre la lectura (o la lectura falsa de pruebas). Devuelve (crudo, None)
    o (None, respuesta de error)."""
    from google.genai import errors as genai_errors

    try:
        return (falsa if falsa is not None else leer(_cliente_gemini_tickets())), None
    except genai_errors.APIError as error:
        if error.code == 429:
            return None, JSONResponse(status_code=503, content={
                "detail": "Hay muchas fotos leyéndose al mismo tiempo. Probá de nuevo en un minuto."})
        raise
    except json.JSONDecodeError:
        return {}, None


@api.post("/nutricion/leer-tabla")
def leer_tabla_del_envase(datos: FotoDeTabla, request: Request):
    """La tabla nutricional de un envase leida de una foto (openspec
    foto-de-la-tabla-nutricional). Misma foto en memoria, mismo interruptor y
    mismos topes que los tickets. No valida que cierre: lo hace el formulario."""
    foto, error = _recibir_foto(datos.foto, request, "completar la tabla a mano")
    if error:
        return error
    falsa = _leer_tabla_falsa() if os.getenv("TABLA_FALSA") and not os.getenv("K_SERVICE") else None
    crudo, error = _leer_foto_con_gemini(lambda cliente: tabla_del_envase.leer_con_gemini(cliente, foto), falsa)
    if error:
        return error
    return tabla_del_envase.limpiar_tabla(crudo) if crudo else {"legible": False}


class TextoDePlato(BaseModel):
    # Lo que no es texto (una foto, una imagen) da 422: ya no hay foto del plato.
    model_config = ConfigDict(extra="forbid")

    texto: str


class CorreccionDePlato(BaseModel):
    partes: list
    frase: str


def _leer_plato_falso() -> dict:
    # PLATO_FALSO=milanesa|desconocido|vacio sirve fixtures/platos/<nombre>.json. No vale en Cloud Run.
    nombre = os.path.basename(os.getenv("PLATO_FALSO", ""))
    with open(os.path.join(_FIXTURES, "platos", f"{nombre}.json"), encoding="utf-8") as archivo:
        return json.load(archivo)


@api.post("/nutricion/leer-plato")
def leer_plato(datos: TextoDePlato, request: Request):
    """Las partes de un plato contado con palabras (openspec del-ticket-al-plato):
    que alimento de nuestras bases es cada una, crudo o cocido, y los gramos de la
    porcion. Los valores nutricionales NO salen de aca: la pagina los toma de sus
    bases. Interruptor y topes compartidos con los tickets."""
    texto = foto_del_plato.limpiar_texto(datos.texto)
    if not texto:
        return JSONResponse(status_code=422, content={"detail": "Contá qué comiste."})
    error = _permitir_texto(request)
    if error:
        return error
    falsa = _leer_plato_falso() if os.getenv("PLATO_FALSO") and not os.getenv("K_SERVICE") else None
    items = foto_del_plato.catalogo()
    crudo, error = _leer_foto_con_gemini(lambda cliente: foto_del_plato.leer_con_gemini(cliente, items, texto), falsa)
    if error:
        return error
    return foto_del_plato.limpiar_lectura(crudo, items)


def _permitir_texto(request: Request):
    """Contar o corregir un plato comparte interruptor y topes con las fotos.
    Devuelve None si pasa, o la respuesta de error."""
    if not fotos_de_tickets_activas():
        return JSONResponse(status_code=503, content={
            "detail": "Por ahora la lectura con IA no está disponible. Podés buscar el plato a mano."})
    tope = _topes_tickets.permitir(_ip_del_pedido(request))
    if tope == "ip":
        return JSONResponse(status_code=429, content={
            "detail": "Hiciste muchos pedidos en la última hora. Probá de nuevo más tarde, o podés buscar el plato a mano."})
    if tope == "dia":
        return JSONResponse(status_code=503, content={
            "detail": "Hoy se hicieron muchos pedidos y llegamos al tope del día. Podés buscar el plato a mano."})
    return None


@api.post("/nutricion/corregir-plato")
def corregir_plato(datos: CorreccionDePlato, request: Request):
    """Recalcula un plato con una frase (openspec foto-del-plato-precisa): las
    partes ya leidas y lo que cambia la persona.
    Mismo interruptor y topes que las fotos, con la misma limpieza."""
    frase = foto_del_plato.limpiar_texto(datos.frase)
    partes = foto_del_plato.limpiar_partes_enviadas(datos.partes)
    if not frase or not partes:
        return JSONResponse(status_code=422, content={"detail": "Contá qué cambiar."})
    error = _permitir_texto(request)
    if error:
        return error
    falsa = _corregir_plato_falso() if os.getenv("PLATO_FALSO") and not os.getenv("K_SERVICE") else None
    items = foto_del_plato.catalogo()
    crudo, error = _leer_foto_con_gemini(lambda cliente: foto_del_plato.corregir_con_gemini(cliente, partes, frase, items), falsa)
    if error:
        return error
    return foto_del_plato.limpiar_plato(crudo, items)


def _corregir_plato_falso() -> dict:
    # Con PLATO_FALSO=<nombre> sirve fixtures/platos/<nombre>-corregido.json si existe. No vale en Cloud Run.
    nombre = os.path.basename(os.getenv("PLATO_FALSO", ""))
    ruta = os.path.join(_FIXTURES, "platos", f"{nombre}-corregido.json")
    with open(ruta if os.path.exists(ruta) else os.path.join(_FIXTURES, "platos", f"{nombre}.json"), encoding="utf-8") as archivo:
        return json.load(archivo)


class CategoriasDeTuCanasta(BaseModel):
    categorias: list
    limite: int = 4


@api.post("/mismo-producto/sugeridos")
def sugerir_productos_por_categoria(datos: CategoriasDeTuCanasta):
    """De tu canasta a tu lista: las marcas mas comunes de cada categoria.

    Un solo pedido para toda la canasta, sobre el indice en memoria.
    """
    return mismo_producto.sugeridos_por_categoria(_indice_mismo_producto(), datos.categorias, datos.limite)


@api.get("/mismo-producto/destacados")
def obtener_productos_destacados(limite: int = Query(12, ge=1, le=30)):
    return mismo_producto.destacados(_indice_mismo_producto(), limite)


@cachear
def _basicos() -> list:
    # Una pasada por BASICOS con el buscador en memoria; cambia con el indice.
    return mismo_producto.basicos(_indice_mismo_producto())


class TextoPegado(BaseModel):
    # El tope real lo aplica mismo_producto (MAXIMO_CARACTERES_PEGADOS); este
    # corta antes un cuerpo enorme.
    texto: str = Field(..., max_length=10000)
    # Texto dictado (openspec dictar-la-lista): sin renglones, se parte por "y",
    # comas y donde el buscador deja de encontrar.
    dictado: bool = False


@api.post("/mismo-producto/interpretar")
def interpretar_lista_pegada(datos: TextoPegado):
    """Una lista escrita (la de un chat) convertida en productos, un renglon por
    producto, con el buscador en memoria y sin IA (openspec
    compartir-y-pegar-la-lista). Antes de /{id_producto}."""
    return mismo_producto.interpretar(_indice_mismo_producto(), datos.texto, _basicos(), dictado=datos.dictado)


@api.get("/mismo-producto/basicos")
def obtener_basicos():
    """Los basicos del armado rapido de Tu lista (openspec lista-en-el-centro):
    unos 40 productos comunes, agrupados, resueltos con el buscador del sitio.
    Antes de /{id_producto}: si no, "basicos" se tomaria como un id."""
    return _basicos()


@cachear
def _niveles_por_cadena() -> dict:
    # Una pasada por el indice de El mismo producto; se calcula una vez por refresco.
    return mismo_producto.niveles_por_cadena(_indice_mismo_producto())


@cachear
def _empresa_de_cada_cadena() -> dict:
    """Cadena -> empresa, de la seed mapeo_cadenas (las banderas de una misma
    empresa comparten id_comercio). list_rows no consume la cuota."""
    return {
        f["nombre_comercial"]: f["id_comercio"]
        for f in cliente_bq.list_rows(MAPEO_CADENAS)
    }


@cachear
def _ahorro_por_categoria():
    # Recorre el indice entero (medio segundo con 45 mil productos): se calcula
    # una vez por refresco y no en cada visita.
    return mismo_producto.ahorro_por_categoria(_indice_mismo_producto(), _empresa_de_cada_cadena())


@api.get("/mismo-producto/ahorro")
def obtener_ahorro_por_categoria():
    """Cuanto conviene comparar en cada categoria, quien tiene el precio mas bajo
    y las reglas de precio que lo explican. Ver ahorro_por_categoria."""
    return _ahorro_por_categoria()


# El producto de cada categoria para la vidriera de Mas barato (diseno-v2), una vez por indice.
_ejemplos_armados: dict = {}


@api.get("/mismo-producto/ejemplos-por-categoria")
def obtener_ejemplos_por_categoria():
    """{categoria: id_producto} para la foto de cada tarjeta de Mas barato. Sale del
    indice en memoria: no consulta BigQuery."""
    indice = _indice_mismo_producto()
    if _ejemplos_armados.get("indice") is not indice:
        _ejemplos_armados.update(indice=indice, ejemplos=mismo_producto.ejemplos_por_categoria(indice))
    return _ejemplos_armados["ejemplos"]


# ---------------------------------------------------------------------------
# Marcas de Comunidad (openspec comunidad-con-marcas-reales). Todo sale de los
# indices en memoria: no consulta BigQuery. Lo que lleva zona, marcas seguidas o
# compras va por POST: Cloud Run registra la direccion y no el cuerpo.
# ---------------------------------------------------------------------------
def _marcas() -> tuple[dict, bytes, str]:
    return marcas.del_indice(_indice_mismo_producto(), fotos.sin_foto)


@api.get("/marcas")
def obtener_marcas(request: Request):
    _, cuerpo, etag = _marcas()
    encabezados = {"ETag": etag, "Cache-Control": "no-cache"}
    if etag in request.headers.get("if-none-match", ""):
        return Response(status_code=304, headers=encabezados)
    return Response(content=cuerpo, media_type="application/json", headers=encabezados)


@api.get("/marcas/{id_marca}")
def obtener_marca(id_marca: str):
    if not marcas.ID_VALIDO.match(id_marca):
        return JSONResponse(status_code=422, content={"detail": "Marca inválida."})
    resultado = marcas.pagina(_marcas()[0], id_marca)
    if resultado is None:
        return JSONResponse(status_code=404, content={"detail": "Esa marca no está en los precios de hoy."})
    return resultado


class OfertasDeMarcas(BaseModel):
    latitud: float = Field(..., ge=-90, le=90)
    longitud: float = Field(..., ge=-180, le=180)
    marcas: list[str] | None = Field(None, max_length=marcas.MAXIMO_MARCAS_SEGUIDAS)


@api.post("/marcas/ofertas")
def obtener_ofertas_de_marcas(req: OfertasDeMarcas):
    ids = None if req.marcas is None else [i for i in req.marcas if marcas.ID_VALIDO.match(i)]
    return JSONResponse(marcas.ofertas(_marcas()[0], _indice_mapa(), req.latitud, req.longitud, _hoy_en_argentina(), ids))


class MarcasDeProductos(BaseModel):
    codigos: list[str] = Field(..., min_length=1, max_length=30)


@api.post("/marcas/de-productos")
def obtener_marcas_de_productos(req: MarcasDeProductos):
    return {"marcas": marcas.de_productos(_indice_mismo_producto(), _marcas()[0], [c[:40] for c in req.codigos])}


class PedidoDeMarca(BaseModel):
    marca: str = Field(..., max_length=60)
    numero: str = Field(..., max_length=36)
    sacar: bool = False


@api.post("/marcas/pedido")
def pedir_desafio(req: PedidoDeMarca, request: Request):
    if not marcas.pedidos_activos():
        return JSONResponse(status_code=503, content={"detail": "Los pedidos todavía no están activos."})
    if not marcas.NUMERO_VALIDO.match(req.numero):
        return JSONResponse(status_code=422, content={"detail": "No se entendió el pedido."})
    # Arrepentirse se puede siempre, aunque la marca ya no este en la lista.
    if not req.sacar:
        marca = _marcas()[0].get(req.marca)
        if marca is None:
            return JSONResponse(status_code=404, content={"detail": "Esa marca no está en los precios de hoy."})
        if not marca["pedible"]:
            return JSONResponse(status_code=422, content={"detail": "A esta marca no se le puede pedir un desafío."})
    elif not marcas.ID_VALIDO.match(req.marca):
        return JSONResponse(status_code=422, content={"detail": "Marca inválida."})
    # El ultimo de x-forwarded-for es el que agrega Google; los de antes los escribe quien llama.
    reenviada = request.headers.get("x-forwarded-for", "")
    ip = reenviada.split(",")[-1].strip() or (request.client.host if request.client else "")
    if not marcas.topes.aceptar(ip):
        return JSONResponse(status_code=429, content={"detail": "Hay muchos pedidos ahora. Se manda más tarde."})
    try:
        marcas.anotar_pedido(cuenta.obtener_almacen(), req.marca, req.numero, req.sacar)
    except Exception as error:  # noqa: BLE001 - sin Firestore, el telefono reintenta en otra visita
        print(f"No se pudo anotar un pedido de marca ({type(error).__name__})")
        return JSONResponse(status_code=503, content={"detail": "No se pudo anotar ahora."})
    return {"anotado": not req.sacar}


@api.get("/mismo-producto/{id_producto}")
def obtener_mismo_producto(id_producto: str):
    indice = _indice_mismo_producto()
    resultado = mismo_producto.detalle(indice, id_producto)
    viejos, ausentes = _precios_viejos(indice)
    if resultado is not None:
        suyos = precios_viejos.precios_de(viejos, ausentes, id_producto)
        if suyos:
            resultado["precios_viejos"] = suyos
    else:
        resultado = precios_viejos.detalle(viejos, ausentes, id_producto)
    if resultado is None:
        return JSONResponse(
            status_code=404,
            content={"detail": "Ese producto no tiene precio en dos o más cadenas en el último día."},
        )
    return resultado


# ---------------------------------------------------------------------------
# Arranque y app exterior: se precargan los indices y se monta la API bajo /api,
# junto con el frontend (paginas.py). En Cloud Run esto lo levanta entrada.py.
# ---------------------------------------------------------------------------
def _arrancar_precalentado() -> threading.Thread:
    """Carga en un solo hilo lo que pide la portada, en el orden en que se ve:
    primero lo de las promos del dia y despues los dos indices de los precios."""
    pasos = (
        ("mapa", _indice_mapa),
        ("zonas", obtener_zonas),
        ("vidriera", _calcular_vidriera_nacional),
        ("mismo_producto", _indice_mismo_producto),
        ("sucursales", _indice_sucursales),
    )
    # Antes de que arranque el hilo: el primer pedido ya tiene que ver los turnos.
    for carga, _ in pasos:
        _turnos[carga] = threading.Event()
    hilo = threading.Thread(target=_precalentar, args=(pasos,), daemon=True)
    hilo.start()
    return hilo


def _precalentar(pasos) -> None:
    _hilo.precalienta = True
    for carga, cargar in pasos:
        try:
            cargar()
        except Exception as error:  # noqa: BLE001 - la hace el primer pedido que la necesite
            print(f"No se pudo precargar {carga} ({error!r})")
        finally:
            _turnos.pop(carga).set()


def al_arrancar() -> None:
    """Lo que hay que hacer una vez importado el modulo. Lo llama el ciclo de
    vida de abajo, o entrada.py, que importa este modulo en un hilo."""
    # Los indices se cargan en un hilo, sin demorar el arranque: la instancia
    # atiende enseguida.
    anotar_etapa("ciclo_de_vida", 0.0)
    _arrancar_precalentado()


def al_apagar() -> None:
    # Se suben las señales que quedaron en memoria.
    _buffer_senales.vaciar()


@asynccontextmanager
async def _ciclo_de_vida(_app):
    al_arrancar()
    yield
    al_apagar()


app = FastAPI(title="precios_sepa", lifespan=_ciclo_de_vida)
app.mount("/api", api)

# Comprimir las respuestas (2026-09-23). Sin esto, cada movida del mapa bajaba
# 1,5 MB de JSON con 2000 promos: casi todo son los numeros de sucursal de cada
# una, que se repiten y comprimen 8 a 1 (179 KB). Va en la app exterior para
# que cubra tambien el bundle del frontend, que pasa los 500 KB.
app.add_middleware(GZipMiddleware, minimum_size=1000)


def _indice_si_esta_cargado():
    """El indice de Mismo producto si ya esta en memoria, o None.

    Para quien no puede esperar la carga: la tarjeta de un link (el crawler de
    WhatsApp corta antes; sin indice va la tarjeta general) y /gastos/estado.
    Si no esta, se carga en segundo plano para el proximo pedido."""
    guardado = _cache.get(("_cargar_indice_mismo_producto", (), ()))
    if guardado:
        return guardado[1]
    if "mismo_producto" not in _turnos and not _candado_mismo_producto.locked():
        threading.Thread(target=_precargar_mismo_producto, daemon=True).start()
    return None


def _precargar_mismo_producto():
    try:
        _indice_mismo_producto()
    except Exception as error:  # noqa: BLE001
        print(f"No se pudo precargar Mismo producto para las tarjetas ({error!r})")


def _producto_de_la_tarjeta(id_producto: str):
    indice = _indice_si_esta_cargado()
    return indice.get(str(id_producto)) if indice else None


# Antes que el frontend: sin esto /__/auth/ devolvia la pagina de la app.
app.include_router(reenvio_firebase.router)


# async: asi la pagina y sus archivos no hacen cola detras de los pedidos que
# esperan un indice, que ocupan los hilos (arranque-en-frio-rapido).
@app.get("/{ruta:path}")
async def servir_frontend(ruta: str, request: Request):
    """El frontend compilado, ver paginas.py."""
    return paginas.responder(ruta, request, _producto_de_la_tarjeta)
