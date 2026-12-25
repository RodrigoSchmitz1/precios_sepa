"""
Las marcas de Comunidad (openspec comunidad-con-marcas-reales): la regla para
reconocer una marca, la lista limpia y la pagina de cada una.

Todo sale del indice de Mismo producto que la API ya tiene en memoria: no
consulta BigQuery. Lo que la regla no puede saber (que no es una marca, que dos
formas son la misma, las lineas de una cadena, los nombres con tildes) esta a
mano en datos/marcas.json. La regla la usan tambien los puntos (puntos.py).

A proposito no se unen marcas por parecido de texto: junta marcas distintas y
nadie lo nota.
"""

from __future__ import annotations

import gzip
import hashlib
import json
import os
import re
import threading
import time
import unicodedata
from collections import Counter, OrderedDict
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import mapa_promos
import mismo_producto

RUTA = Path(__file__).parent / "datos" / "marcas.json"
DATOS = json.loads(RUTA.read_text(encoding="utf-8"))

# Para aparecer: al menos estos productos y alguno en estas cadenas.
PRODUCTOS_MINIMOS = 2
CADENAS_MINIMAS = 3
# Con esta parte de sus productos en categorias sin pedido, la marca no se puede pedir.
PARTE_SIN_PEDIDO = 0.25
ID_VALIDO = re.compile(r"^[a-z0-9]{2,60}$")

# El rubro de SEPA -> el de Comunidad. Lo "No alimentario" y "Otros" no tienen
# rubro: esas marcas se encuentran solo al buscar. Congelados no es un rubro ni
# una categoria de SEPA: va a mano en datos/marcas.json.
RUBROS_DE_SEPA = {
    "Lacteos": "Lácteos",
    "Almacen": "Almacén", "Condimentos": "Almacén", "Panaderia": "Almacén", "Aceites y grasas": "Almacén",
    "Carnes": "Almacén", "Verduleria y frutas": "Almacén",
    "Infusiones y azucares": "Desayuno",
    "Bebidas": "Bebidas",
    "Limpieza": "Limpieza",
    "Higiene": "Perfumería",
    "Bebes": "Bebés",
    "Mascotas": "Mascotas",
}
RUBROS = ["Almacén", "Desayuno", "Lácteos", "Bebidas", "Limpieza", "Perfumería", "Congelados", "Bebés", "Mascotas"]

# ---------------------------------------------------------------------------
# La regla
# ---------------------------------------------------------------------------
_GENERICAS = {"SIN MARCA", "S/M", "S/D", "SM", "GENERICO", "GENERICA", "NULL", "NONE", "MARCA PROPIA", "OTROS", "OTRAS", "VARIOS", "VARIAS"}
# La razon social (S.A., S.R.L., S.A.C.I.F.I.A., LTDA...) no es parte de la marca, vaya donde vaya:
# "MOLINO CAÑUELAS S.A.C.I.F.I.A. ACEITES" y "MOLINO CAÑUELAS S.A.C.I.F.I.A." son MOLINO CAÑUELAS.
# Se corta desde la primera sociedad en adelante (nunca antes de la primera palabra).
_SOCIEDAD = re.compile(
    r" (?:S A S|S A U|S A I C|S A C I|S R L|S A|SRL|SAS|SAU|SCA|SA|SAIC|SACI|SACIF|SACIFI|SACIFIA|SACIFA|SAAI|SAI|IYCSA|LTDA|INC)(?: |$).*"
)
_SIGLA_CON_PUNTOS = re.compile(r"\b([A-Z])\.(?=[A-Z]\b)")
_NO_ES_MARCA = frozenset(DATOS["no_es_marca"])
_DE_CADENA = {clave: cadena for cadena, claves in DATOS["lineas_de_cadena"].items() for clave in claves}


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
    if len(texto) < 2 or texto in _GENERICAS or _sin_espacios(texto) in _NO_ES_MARCA:
        return None
    return texto[:60]


def _sin_espacios(texto: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", texto.lower())


def id_de_marca(marca, codigo: str | None = None) -> str | None:
    """El identificador de una marca escrita como venga: la clave sin espacios
    ("LAY S" y "LAYS" son "lays"), con las uniones y las lineas de cadena. No
    depende del orden de los datos. Cuando el mismo nombre es de dos empresas
    (una harina y un vino), el codigo de barras las separa. None si no es una marca."""
    normalizada = normalizar_marca(marca)
    if normalizada is None:
        return None
    if normalizada in DATOS["excepciones"]:
        return DATOS["excepciones"][normalizada]
    clave = _sin_espacios(normalizada)
    clave = DATOS["uniones"].get(clave, clave)
    clave = _DE_CADENA.get(clave, clave)
    for prefijo, aparte in DATOS["separar"].get(clave, {}).items():
        if codigo and codigo.startswith(prefijo):
            return aparte
    return clave if ID_VALIDO.match(clave) else None


_MINUSCULAS = {"de", "del", "la", "las", "el", "los", "y", "e", "o"}


def nombre_de_marca(id_marca: str, escrita: str) -> str:
    """Como se muestra: el del archivo y, si no, la forma escrita con mayuscula inicial."""
    propio = DATOS["nombres"].get(id_marca)
    if propio:
        return propio
    texto = " ".join(str(escrita).split())
    normalizada = normalizar_marca(escrita)
    # Con razon social o una aclaracion entre parentesis, va la forma limpia.
    if normalizada and _sin_espacios(normalizada) != _sin_espacios(unicodedata.normalize("NFD", texto)):
        if _SOCIEDAD.search(" " + re.sub(r"[^A-Z0-9]+", " ", texto.upper().replace(".", "")) + " "):
            texto = normalizada
    palabras = texto.lower().split()
    return " ".join(p if i and p in _MINUSCULAS else p[:1].upper() + p[1:] for i, p in enumerate(palabras))


# ---------------------------------------------------------------------------
# La lista
# ---------------------------------------------------------------------------
def _principal(id_marca: str, productos: list, sin_foto) -> str:
    """El producto en mas cadenas entre los que pueden tener foto; si ninguno, el de mas cadenas."""
    fijado = DATOS["productos"].get(id_marca)
    if fijado and any(p["id_producto"] == fijado for p in productos):
        return fijado
    return next((p["id_producto"] for p in productos if not sin_foto(p["id_producto"])), productos[0]["id_producto"])


def armar(indice: dict, sin_foto=lambda codigo: False) -> dict:
    """{id: marca} de las que se muestran, de la mas vista a la menos. Cada marca
    guarda solo referencias a los productos del indice, para no sumar memoria."""
    grupos: dict[str, list] = {}
    escritas: dict[str, Counter] = {}
    cache: dict = {}
    for producto in indice.values():
        cruda = producto["marca"]
        if cruda not in cache:
            cache[cruda] = id_de_marca(cruda)
        id_marca = cache[cruda]
        if id_marca in DATOS["separar"]:
            id_marca = id_de_marca(cruda, producto["id_producto"])
        if id_marca is None or id_marca in DATOS["ocultas"]:
            continue
        grupos.setdefault(id_marca, []).append(producto)
        escritas.setdefault(id_marca, Counter())[cruda] += 1
    visibles = [
        (id_marca, productos)
        for id_marca, productos in grupos.items()
        if len(productos) >= PRODUCTOS_MINIMOS and max(p["cadenas"] for p in productos) >= CADENAS_MINIMAS
    ]
    visibles.sort(key=lambda g: (-sum(p["cadenas"] for p in g[1]), g[0]))
    sin_pedido = set(DATOS["categorias_sin_pedido"])
    marcas = {}
    for id_marca, productos in visibles:
        productos.sort(key=lambda p: (-p["cadenas"], p["id_producto"]))
        rubro = Counter(p.get("rubro") for p in productos).most_common(1)[0][0]
        de_sin_pedido = sum(p["categoria"] in sin_pedido for p in productos) / len(productos)
        marcas[id_marca] = {
            "id": id_marca,
            "nombre": nombre_de_marca(id_marca, escritas[id_marca].most_common(1)[0][0]),
            "rubro": DATOS["rubros"].get(id_marca, RUBROS_DE_SEPA.get(rubro)),
            "producto": _principal(id_marca, productos, sin_foto),
            "pedible": de_sin_pedido < PARTE_SIN_PEDIDO and id_marca not in DATOS["sin_pedido"],
            "productos": productos,
        }
    return marcas


# ---------------------------------------------------------------------------
# El listado y la pagina de una marca
# ---------------------------------------------------------------------------
PRODUCTOS_POR_PAGINA = 30
# El ultimo indice armado. Se compara el objeto (como en grupos.py): cambia una vez por dia.
_ULTIMO: tuple | None = None
_candado = threading.Lock()


def del_indice(indice: dict, sin_foto=lambda codigo: False) -> tuple[dict, bytes, str]:
    """(marcas, cuerpo de GET /marcas, ETag), una vez por indice."""
    global _ULTIMO
    with _candado:
        if _ULTIMO is None or _ULTIMO[0] is not indice:
            marcas = armar(indice, sin_foto)
            cuerpo = listado(marcas)
            _ULTIMO = (indice, marcas, cuerpo, f'"{hashlib.sha1(cuerpo).hexdigest()[:20]}"')
        return _ULTIMO[1], _ULTIMO[2], _ULTIMO[3]


def listado(marcas: dict) -> bytes:
    """Cada marca es [id, nombre, rubro (posicion en "rubros" o null), producto
    principal, 1 si se le puede pedir]: como objetos pesaria el doble."""
    numero = {r: i for i, r in enumerate(RUBROS)}
    datos = {
        "rubros": RUBROS,
        "marcas": [[m["id"], m["nombre"], numero.get(m["rubro"]), m["producto"], int(m["pedible"])] for m in marcas.values()],
        "pared": [i for i in DATOS["pared"] if i in marcas],
    }
    return json.dumps(datos, ensure_ascii=False, separators=(",", ":")).encode()


def pagina(marcas: dict, id_marca: str) -> dict | None:
    marca = marcas.get(id_marca)
    if marca is None:
        return None
    productos = [
        {
            "id_producto": p["id_producto"],
            "nombre": mismo_producto.nombre_para_mostrar(p["descripcion"], p["categoria"], p["marca"]),
            # [cadena, precio], del mas barato al mas caro; los que contradicen al mercado no van.
            "precios": [[x["cadena"], x["precio_mediano"]] for x in p["precios"] if x["precio_creible"] and not x.get("farmacia")],
        }
        for p in marca["productos"][:PRODUCTOS_POR_PAGINA]
    ]
    return {
        **{c: marca[c] for c in ("id", "nombre", "rubro", "producto", "pedible")},
        "total": len(marca["productos"]),
        "productos": productos,
    }


def de_productos(indice: dict, marcas: dict, codigos: list[str]) -> dict[str, str]:
    """{codigo: id de su marca}, solo para los que tienen una marca de la lista."""
    resultado = {}
    for codigo in codigos:
        producto = indice.get(codigo)
        id_marca = id_de_marca(producto["marca"], codigo) if producto else None
        if id_marca in marcas:
            resultado[codigo] = id_marca
    return resultado


# ---------------------------------------------------------------------------
# Las ofertas cerca
# ---------------------------------------------------------------------------
MAXIMO_MARCAS_SEGUIDAS = 50
MAXIMO_OFERTAS_DE_UNA = 30
MAXIMO_ZONAS = 64
# (marcas, mapa, dia, {producto con promo: marca}) y el resumen de cada zona.
_cruce: tuple | None = None
_zonas: OrderedDict = OrderedDict()


def _orden_de_oferta(indice, mejor: tuple) -> tuple:
    """La de mayor descuento; a igual descuento, la mas cercana; las que exigen llevar mas de uno, despues."""
    _, km, pos = mejor[:3]
    return (indice.multiple[pos], -(indice.descuento_pct[pos] or 0), km)


def _ofertas_de(mapa, productos, distancia: dict, hoy: str) -> list[tuple]:
    """[(orden, producto, mejor)] de los productos con promo vigente cerca, una por producto."""
    ofertas = []
    for id_producto in productos:
        mejores = mapa_promos.mejor_de_cada_cadena(mapa, id_producto, distancia, hoy)
        if mejores:
            mejor = min(mejores.values(), key=lambda m: _orden_de_oferta(mapa, m))
            ofertas.append((_orden_de_oferta(mapa, mejor), id_producto, mejor))
    ofertas.sort(key=lambda o: o[:2])
    return ofertas


def _resumen_de_zona(marcas: dict, mapa, latitud: float, longitud: float, hoy: str) -> dict:
    """{marca: (cuantas, orden, producto, mejor)} en la zona, memorizado."""
    global _cruce
    with _candado:
        if _cruce is None or _cruce[0] is not marcas or _cruce[1] is not mapa or _cruce[2] != hoy:
            de_producto = {p["id_producto"]: i for i, m in marcas.items() for p in m["productos"] if p["id_producto"] in mapa.por_producto}
            _cruce = (marcas, mapa, hoy, de_producto)
            _zonas.clear()
        de_producto = _cruce[3]
        zona = (round(latitud, 4), round(longitud, 4))
        if zona in _zonas:
            _zonas.move_to_end(zona)
            return _zonas[zona]
    distancia = mapa_promos.sucursales_a(mapa, latitud, longitud)
    resumen: dict = {}
    for orden, id_producto, mejor in _ofertas_de(mapa, de_producto, distancia, hoy) if distancia else []:
        id_marca = de_producto[id_producto]
        previo = resumen.get(id_marca)
        resumen[id_marca] = (1, orden, id_producto, mejor) if previo is None else (previo[0] + 1, *previo[1:])
    with _candado:
        if _cruce[0] is marcas and _cruce[1] is mapa and _cruce[2] == hoy:
            _zonas[zona] = resumen
            while len(_zonas) > MAXIMO_ZONAS:
                _zonas.popitem(last=False)
    return resumen


def ofertas(marcas: dict, mapa, latitud: float, longitud: float, hoy: str, ids: list[str] | None = None) -> dict:
    """Sin marcas pedidas, cuantas tiene cada una ({"cuantas"}). Con marcas, cuantas
    y la mejor de cada una; con una sola, ademas hasta 30."""
    resumen = _resumen_de_zona(marcas, mapa, latitud, longitud, hoy)
    respuesta: dict = {"radio_km": mapa_promos.RADIO_PROMOS_KM}
    if ids is None:
        respuesta["cuantas"] = {i: r[0] for i, r in resumen.items()}
        return respuesta
    distancia = mapa_promos.sucursales_a(mapa, latitud, longitud)
    respuesta["marcas"] = {}
    for id_marca in dict.fromkeys(ids):
        if id_marca not in resumen:
            continue
        cuantas, _, id_producto, mejor = resumen[id_marca]
        respuesta["marcas"][id_marca] = {"ofertas": cuantas, "mejor": mapa_promos.fila_de_promo(mapa, id_producto, mejor, distancia)}
    if len(ids) == 1:
        productos = [p["id_producto"] for p in marcas[ids[0]]["productos"]] if ids[0] in marcas else []
        respuesta["lista"] = [
            mapa_promos.fila_de_promo(mapa, i, m, distancia)
            for _, i, m in _ofertas_de(mapa, productos, distancia, hoy)[:MAXIMO_OFERTAS_DE_UNA]
        ]
    return respuesta


# ---------------------------------------------------------------------------
# Pedirle un desafio a una marca
# ---------------------------------------------------------------------------
COLECCION_PEDIDOS = "pedidos_de_marcas"
PEDIDOS_POR_IP_POR_HORA = 30
PEDIDOS_POR_DIA = 5_000
NUMERO_VALIDO = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$", re.I)


def pedidos_activos() -> bool:
    return os.getenv("PEDIDOS_ACTIVOS") == "1"


class TopesDePedidos:
    """En memoria, por instancia; la IP solo esta aca y no se guarda."""

    def __init__(self):
        self._candado = threading.Lock()
        self.reiniciar()

    def reiniciar(self):
        self._hora = self._dia = None
        self._por_ip: dict[str, int] = {}
        self._del_dia = 0

    def aceptar(self, ip: str, ahora: float | None = None) -> bool:
        ahora = time.time() if ahora is None else ahora
        hora, dia = int(ahora // 3600), _fecha(ahora)
        with self._candado:
            if hora != self._hora:
                self._hora, self._por_ip = hora, {}
            if dia != self._dia:
                self._dia, self._del_dia = dia, 0
            if self._del_dia >= PEDIDOS_POR_DIA or self._por_ip.get(ip, 0) >= PEDIDOS_POR_IP_POR_HORA:
                return False
            self._por_ip[ip] = self._por_ip.get(ip, 0) + 1
            self._del_dia += 1
            return True


topes = TopesDePedidos()


def _fecha(ahora: float) -> str:
    """El dia en la Argentina, sin hora."""
    return datetime.fromtimestamp(ahora, ZoneInfo("America/Argentina/Buenos_Aires")).date().isoformat()


def anotar_pedido(almacen, id_marca: str, numero: str, sacar: bool = False, ahora: float | None = None) -> None:
    """Un documento por marca y numero al azar (distinto para cada marca): repetir
    no suma, y sacarlo pide el mismo numero. Solo guarda la marca y la fecha."""
    id_doc = f"{id_marca}_{hashlib.sha256(numero.lower().encode()).hexdigest()[:32]}"
    if sacar:
        almacen.delete(COLECCION_PEDIDOS, id_doc)
    elif almacen.get(COLECCION_PEDIDOS, id_doc) is None:
        almacen.set(COLECCION_PEDIDOS, id_doc, {"marca": id_marca, "fecha": _fecha(time.time() if ahora is None else ahora)})
