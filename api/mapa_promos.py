"""Promos del mapa resueltas en memoria: mover el mapa no consulta BigQuery."""

import heapq
from bisect import bisect_left, bisect_right
import math
import re
import statistics
import sys
import unicodedata
from array import array
from collections import Counter
from functools import lru_cache
from itertools import groupby, islice, repeat

from mismo_producto import con_todas, corregidas, nombre_para_mostrar, normalizar, palabras_de_producto, variantes_buscadas

CAMPOS_SUCURSAL = (
    "cadena",
    "nombre_sucursal",
    "calle",
    "numero",
    "barrio",
    "localidad",
    "provincia",
    "latitud",
    "longitud",
)
# nivel_evidencia entra aca y no como columna aparte: son tres valores
# repetidos en las 92 mil promos, y el diccionario "unicos" de armar_indice los
# deja en tres strings internados. Cuesta una referencia por fila.
# id_producto entra para las promos de Tu lista y del detalle (openspec
# promos-de-tu-lista); como texto repetido, tambien lo deduplica "unicos".
CAMPOS_TEXTO = ("id_producto", "descripcion", "marca", "categoria", "rubro", "leyenda", "nivel_evidencia")
CAMPOS_NUMERO = ("precio_lista", "precio_promo", "descuento_pct")


class IndiceMapa:
    # Columnas paralelas ordenadas de mayor a menor descuento: la posicion de una
    # promo es su orden en el resultado. 1,5 M filas como dicts no entran en 512 MiB.
    __slots__ = (
        "sucursales",
        "claves_sucursal",
        "es_farmacia",
        "es_mayorista",
        "cadenas_tienda_online",
        "unidades_bulto",
        *CAMPOS_TEXTO,
        *CAMPOS_NUMERO,
        "vocabulario",
        "inicio",
        "miembros",
        "por_sucursal",
        "multiple",
        "vigente_hasta",
        "por_producto",
        "promos_por_sucursal",
    )


def armar_indice(sucursales, promos) -> IndiceMapa:
    """sucursales: filas de mart_mapa_sucursales. promos: filas de mart_mapa_promos."""
    indice = IndiceMapa()
    indice.sucursales = []
    # El codigo del mart de cada sucursal, aparte para no copiarlo en cada promo:
    # la posicion cambia con cada corrida y no sirve para recordar una eleccion
    # (openspec ofertas-en-una-pantalla).
    indice.claves_sucursal = []
    indice.es_farmacia = bytearray()
    indice.es_mayorista = bytearray()
    # Cadenas cuyo precio sale de su tienda online y no de SEPA (openspec
    # sumar-monarca). Lo dice el seed (columna origen), no el nombre. .get: el mart
    # trae origen desde la corrida siguiente al deploy. Se junta dentro del mismo
    # recorrido: leer_tabla entrega un generador, que se puede recorrer una vez.
    tienda_online = set()
    posicion = {}
    for fila in sucursales:
        if fila.get("origen") == "tienda_online" and fila.get("cadena"):
            tienda_online.add(fila["cadena"])
        posicion[fila["sucursal"]] = len(indice.sucursales)
        sucursal = {campo: fila[campo] for campo in CAMPOS_SUCURSAL}
        # Un mayorista tampoco arma zonas ni cuenta como cadena cerca: va en
        # "mayoristas" (openspec sumar-mayoristas). A diferencia de la farmacia,
        # la marca viaja en la sucursal, porque la pagina la necesita en cada
        # promo y en el mapa; son ~90 sucursales, no agranda las respuestas.
        if fila.get("formato") == "mayorista":
            sucursal["mayorista"] = True
        indice.sucursales.append(sucursal)
        indice.claves_sucursal.append(fila["sucursal"])
        # Una farmacia no arma zonas ni cuenta como cadena cerca: va en
        # "farmacias" (openspec comercios-regionales-y-farmacity). Aparte y no
        # en la sucursal, que se copia entera en cada fila de promo. .get: el
        # mart trae formato desde la corrida siguiente al deploy.
        indice.es_farmacia.append(1 if fila.get("formato") == "farmacia" else 0)
        indice.es_mayorista.append(1 if fila.get("formato") == "mayorista" else 0)

    indice.cadenas_tienda_online = sorted(tienda_online)

    # La misma leyenda o descripcion llega como un string nuevo en cada fila.
    unicos: dict = {}
    textos = {campo: [] for campo in CAMPOS_TEXTO}
    # Como describen el producto las otras cadenas: solo para buscar, no queda en
    # el indice. .get: el mart lo trae desde la corrida siguiente al deploy.
    de_otras_cadenas: list = []
    numeros = {campo: array("d") for campo in CAMPOS_NUMERO}
    inicio, miembros = array("I", [0]), array("I")
    multiple = bytearray()
    bultos = array("I")
    for fila in promos:
        claves = sorted(posicion[c] for c in fila["sucursales"] if c in posicion)
        if not claves:
            continue
        for campo, valores in textos.items():
            valor = fila.get(campo)
            valores.append(unicos.setdefault(valor, valor) if valor is not None else None)
        for campo, valores in numeros.items():
            valores.append(fila[campo])
        otras = fila.get("textos_busqueda")
        de_otras_cadenas.append(unicos.setdefault(otras, otras) if otras is not None else None)
        multiple.append(1 if fila.get("requiere_compra_multiple") else 0)
        # Mayoristas: la promo es por unidad comprando el bulto (0 = no aplica).
        bultos.append(int(fila.get("unidades_bulto") or 0))
        miembros.extend(claves)
        inicio.append(len(miembros))

    descuento, promo, descripcion = numeros["descuento_pct"], numeros["precio_promo"], textos["descripcion"]
    orden = sorted(range(len(descuento)), key=lambda i: (-descuento[i], promo[i], descripcion[i] or ""))

    for campo, valores in textos.items():
        setattr(indice, campo, [valores[i] for i in orden])
    for campo, valores in numeros.items():
        setattr(indice, campo, array("d", (valores[i] for i in orden)))
    indice.inicio, indice.miembros = array("I", [0]), array("I")
    for i in orden:
        indice.miembros.extend(miembros[inicio[i] : inicio[i + 1]])
        indice.inicio.append(len(indice.miembros))

    indice.multiple = bytearray(multiple[i] for i in orden)
    indice.unidades_bulto = array("I", (bultos[i] for i in orden))
    hasta = {l: vigencia_de(l) for l in set(indice.leyenda) if l is not None}
    indice.vigente_hasta = [hasta.get(l) for l in indice.leyenda]
    indice.por_producto = {}
    for pos, id_producto in enumerate(indice.id_producto):
        if id_producto is not None:
            indice.por_producto.setdefault(str(id_producto), array("I")).append(pos)

    indice.vocabulario = _armar_vocabulario(indice, [de_otras_cadenas[i] for i in orden])

    # Por sucursal, las posiciones quedan ascendentes (de mayor a menor descuento),
    # asi que el recuadro se resuelve fusionando listas ya ordenadas.
    indice.por_sucursal = [array("I") for _ in indice.sucursales]
    for pos in range(len(orden)):
        for suc in indice.miembros[indice.inicio[pos] : indice.inicio[pos + 1]]:
            indice.por_sucursal[suc].append(pos)

    # Cuantas promos informa cada cadena por sucursal (total-con-promos-cerca):
    # para decir cuales casi no informan. Ver POCAS_PROMOS_POR_SUCURSAL.
    sucursales_por_cadena: Counter = Counter()
    promos_por_cadena: Counter = Counter()
    for suc, s in enumerate(indice.sucursales):
        sucursales_por_cadena[s["cadena"]] += 1
        promos_por_cadena[s["cadena"]] += len(indice.por_sucursal[suc])
    indice.promos_por_sucursal = {c: promos_por_cadena[c] / n for c, n in sucursales_por_cadena.items() if n}
    return indice


def _armar_vocabulario(indice: IndiceMapa, de_otras_cadenas: list) -> tuple[list[str], dict[str, array]]:
    """Las palabras de todas las promos, ordenadas, y en que posiciones esta cada
    una (openspec abreviaturas-de-sepa). Las palabras se sacan una vez por texto
    distinto: la misma descripcion se repite en muchas promos."""
    por_texto: dict[tuple, array] = {}
    for pos, clave in enumerate(zip(indice.descripcion, indice.marca, de_otras_cadenas)):
        por_texto.setdefault(clave, array("I")).append(pos)
    por_palabra: dict[str, array] = {}
    for textos, posiciones in por_texto.items():
        for palabra in palabras_de_producto(" ".join(t for t in textos if t)):
            por_palabra.setdefault(sys.intern(palabra), array("I")).extend(posiciones)
    return sorted(por_palabra), por_palabra


def _posiciones_de(indice: IndiceMapa, busqueda: str) -> list[int]:
    """Las promos que tienen todas las palabras buscadas, de mayor a menor
    descuento. Mismas reglas que Mismo producto: palabras y no pedazos."""
    buscadas = variantes_buscadas(busqueda)
    if not buscadas:
        return []
    encontradas = con_todas(indice.vocabulario, buscadas)
    if not encontradas:
        arregladas = corregidas(indice.vocabulario, buscadas)
        encontradas = con_todas(indice.vocabulario, arregladas) if arregladas else set()
    return sorted(encontradas)


def _fila(indice: IndiceMapa, pos: int, sucs: list[int]) -> dict:
    """Una promo con TODAS las sucursales de la zona donde vale.

    Antes era una fila por promo x sucursal y el listado repetia la misma promo
    una vez por local: el repelente de Dia ocupaba pantallas enteras porque esta
    en cientos de sucursales. La promo es una sola; donde encontrarla es un
    detalle que se pide cuando se quiere.

    Los campos de la primera sucursal se siguen mandando sueltos para que la
    fila pueda mostrar una direccion sin abrir nada. Se elige la primera de la
    zona, no una cualquiera: la lista viene ordenada por sucursal, asi que es
    estable entre pedidos iguales.

    Las sucursales van como NUMEROS, no como diccionarios, y todas, sin tope. Una
    primera version mandaba hasta 40 sucursales completas por promo: 3,5 MB por
    respuesta, 134 promos recortadas en CABA, y el mapa -que ubicaba cada promo
    en su primera sucursal- pasaba de 517 marcadores a 250. Con numeros y una
    tabla aparte (ver tabla_de_sucursales), cada sucursal viaja una sola vez.
    """
    primera = indice.sucursales[sucs[0]]
    return {
        # Para "Avisame cuando este de oferta" (openspec promos-navegables-y-mes-en-gastos).
        "id_producto": indice.id_producto[pos],
        "descripcion": indice.descripcion[pos],
        "nombre": nombre_para_mostrar(indice.descripcion[pos], indice.categoria[pos], indice.marca[pos]),
        "marca": indice.marca[pos],
        "categoria": indice.categoria[pos],
        "rubro": indice.rubro[pos],
        **primera,
        "precio_lista": indice.precio_lista[pos],
        "precio_promo": indice.precio_promo[pos],
        "descuento_pct": indice.descuento_pct[pos],
        "leyenda": indice.leyenda[pos],
        "nivel_evidencia": indice.nivel_evidencia[pos],
        "sucursales": sucs,
        "total_sucursales": len(sucs),
        # Mayoristas (la sucursal ya trae "mayorista": True): el bulto de la promo.
        **({"unidades_bulto": indice.unidades_bulto[pos]} if indice.unidades_bulto[pos] else {}),
    }


def tabla_de_sucursales(indice: IndiceMapa, filas: list[dict]) -> dict:
    """Las sucursales que nombran las filas, cada una una sola vez, por numero.

    Las claves van como texto porque JSON no tiene claves numericas; la pagina
    busca con el mismo numero que viene en la fila.
    """
    usadas = {s for fila in filas for s in fila["sucursales"]}
    return {str(s): indice.sucursales[s] for s in sorted(usadas)}


def buscar(
    indice: IndiceMapa,
    busqueda: str | None = None,
    provincia: str | None = None,
    lat_min: float | None = None,
    lat_max: float | None = None,
    lng_min: float | None = None,
    lng_max: float | None = None,
    limite: int = 500,
    rubro: str | None = None,
    cerca_de: tuple[float, float] | None = None,
    hoy: str | None = None,
) -> tuple[list[dict], bool]:
    """Una fila por PROMO, de mayor a menor descuento, y si quedaron mas afuera.

    El recuadro se aplica solo con los dos limites de cada eje. La busqueda es por
    palabras, con abreviaturas y con lo que dicen las otras cadenas.
    """
    en_zona = [
        i
        for i, s in enumerate(indice.sucursales)
        if (not provincia or s["provincia"] == provincia)
        and (lat_min is None or lat_max is None or lat_min <= s["latitud"] <= lat_max)
        and (lng_min is None or lng_max is None or lng_min <= s["longitud"] <= lng_max)
        # "Cerca de" la zona es el mismo circulo que la vidriera (RADIO_CERCA_KM):
        # la pagina de una categoria tiene que contar lo mismo que su fila.
        and (cerca_de is None or _km(cerca_de[0], cerca_de[1], s["latitud"], s["longitud"]) <= RADIO_CERCA_KM)
    ]

    if busqueda:
        marcadas = bytearray(len(indice.sucursales))
        for suc in en_zona:
            marcadas[suc] = 1
        pares = (
            (pos, suc)
            for pos in _posiciones_de(indice, busqueda)
            for suc in indice.miembros[indice.inicio[pos] : indice.inicio[pos + 1]]
            if marcadas[suc]
        )
    else:
        pares = heapq.merge(*(zip(indice.por_sucursal[suc], repeat(suc)) for suc in en_zona))

    # heapq.merge entrega los pares ordenados por posicion, asi que los de una
    # misma promo llegan seguidos y alcanza con agrupar consecutivos: no hace
    # falta juntar todo en memoria para saber cuantas sucursales tiene cada una.
    # El rubro de la pagina de una categoria (promos-navegables-y-mes-en-gastos)
    # llega como slug ("verduleria-y-frutas") o como nombre; sin rubro es "Otros".
    if hoy:
        pares = (par for par in pares if _vigente(indice, par[0], hoy))
    if rubro:
        buscado = slug_rubro(rubro)
        slugs = {r: slug_rubro(r or SIN_RUBRO) for r in set(indice.rubro)}
        # Como la fila del rubro en la vidriera: los mayoristas no entran.
        pares = (par for par in pares
                 if slugs[indice.rubro[par[0]]] == buscado and not indice.es_mayorista[par[1]])

    grupos = groupby(pares, key=lambda par: par[0])
    seleccion = [(pos, [suc for _, suc in grupo]) for pos, grupo in islice(grupos, limite + 1)]
    return [_fila(indice, pos, sucs) for pos, sucs in seleccion[:limite]], len(seleccion) > limite


SIN_RUBRO = "Otros"


def slug_rubro(rubro: str) -> str:
    """La clave del rubro en la direccion de su pagina: "Verduleria y frutas" ->
    "verduleria-y-frutas". La misma cuenta que slugRubro en el frontend."""
    sin_tildes = "".join(c for c in unicodedata.normalize("NFD", rubro or "") if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", sin_tildes.lower()).strip("-")


# ---------------------------------------------------------------------------
# Promos de unos productos cerca de la zona (openspec promos-de-tu-lista)
# ---------------------------------------------------------------------------

# "Cerca" de la zona: medido el 2026-11-18, 3 km del centro dan 12 sucursales
# con promos en Lomas de Zamora, 194 en Palermo y 2 en Rafaela. Las sucursales
# del lugar no sirven: en un barrio chico son una o dos, y la de cuatro cuadras
# pero del barrio vecino quedaria afuera.
#
# Es tambien el radio de "las cadenas de tu zona" (cadenas-cerca-de-tu-zona,
# 2026-11-18): una sola definicion de "cerca" para todo el sitio.
RADIO_CERCA_KM = 3
RADIO_PROMOS_KM = RADIO_CERCA_KM  # nombre anterior, lo usa /promos/productos
PROMOS_POR_PRODUCTO = 3
MAXIMO_PRODUCTOS = 100

# El 98% de las promos del 2026-11-17 dice hasta cuando vale: "valida desde el
# 12/11/2026 hasta 17/11/2026" (Carrefour), "Vigencia desde el 10/11/2026 al
# 18/11/2026" (Dia, Coop. Obrera) o "Vigente hasta el 2026-11-20". El resto son
# promos de Dia "hasta agotar stock", sin fecha.
_VIGENCIA = re.compile(r"\b(?:hasta(?: el)?|al)\s+(?:(\d{1,2})/(\d{1,2})/(\d{4})|(\d{4})-(\d{2})-(\d{2}))", re.I)


def vigencia_de(leyenda: str | None) -> str | None:
    """La fecha de fin de la promo como AAAA-MM-DD, o None si la leyenda no la dice."""
    m = _VIGENCIA.search(leyenda or "")
    if not m:
        return None
    if m.group(1):
        dia, mes, anio = int(m.group(1)), int(m.group(2)), int(m.group(3))
    else:
        anio, mes, dia = int(m.group(4)), int(m.group(5)), int(m.group(6))
    if not (1 <= mes <= 12 and 1 <= dia <= 31):
        return None
    return f"{anio:04d}-{mes:02d}-{dia:02d}"


def promos_de_productos(
    indice: IndiceMapa,
    ids: list[str],
    latitud: float,
    longitud: float,
    hoy: str,
    radio_km: float = RADIO_PROMOS_KM,
) -> dict[str, list[dict]]:
    """Por producto, sus promos vigentes en sucursales a menos de radio_km.

    Una por cadena (la mas barata de esa cadena), ordenadas por precio y hasta
    PROMOS_POR_PRODUCTO. Cada una con la sucursal mas cercana al punto, para
    la direccion, y cuantas otras sucursales cercanas la tienen. Decidir si
    la promo conviene frente al precio de la zona lo hace el navegador, que
    ya tiene ese precio (frontend/src/utils/promosCerca.ts).

    hoy es AAAA-MM-DD en la Argentina: los datos son del dia anterior, y una
    promo "hasta 17/11" leida el 18/11 ya termino.
    """
    distancia = sucursales_a(indice, latitud, longitud, radio_km)
    resultado: dict[str, list[dict]] = {}
    if not distancia:
        return resultado
    for id_producto in dict.fromkeys(str(i) for i in ids):
        mejores = mejor_de_cada_cadena(indice, id_producto, distancia, hoy)
        if mejores:
            filas = sorted((fila_de_promo(indice, id_producto, m, distancia) for m in mejores.values()), key=lambda f: (f["precio_promo"], f["distancia_km"]))
            resultado[id_producto] = filas[:PROMOS_POR_PRODUCTO]
    return resultado


# El recorrido, en partes: lo comparten las promos de un producto y las ofertas
# de cada marca (openspec comunidad-con-marcas-reales).
def sucursales_a(indice: IndiceMapa, latitud: float, longitud: float, radio_km: float = RADIO_PROMOS_KM) -> dict[int, float]:
    """{posicion de la sucursal: km} de las que estan a menos de radio_km."""
    distancia = {}
    for i, s in enumerate(indice.sucursales):
        d = _km(latitud, longitud, s["latitud"], s["longitud"])
        if d <= radio_km:
            distancia[i] = d
    return distancia


def mejor_de_cada_cadena(indice: IndiceMapa, id_producto: str, distancia: dict, hoy: str) -> dict[str, tuple]:
    """{cadena: (precio, km, promo, sucursal mas cercana, otras cercanas)} con la
    promo vigente mas barata de cada cadena."""
    mejor: dict[str, tuple] = {}
    for pos in indice.por_producto.get(id_producto, ()):
        hasta = indice.vigente_hasta[pos]
        if hasta is not None and hasta < hoy:
            continue
        cercanas = [s for s in indice.miembros[indice.inicio[pos] : indice.inicio[pos + 1]] if s in distancia]
        if not cercanas:
            continue
        cercana = min(cercanas, key=distancia.__getitem__)
        clave = indice.sucursales[cercana]["cadena"] or ""
        fila = (indice.precio_promo[pos], round(distancia[cercana], 1), pos, cercana, len(cercanas) - 1)
        actual = mejor.get(clave)
        if actual is None or fila[:2] < actual[:2]:
            mejor[clave] = fila
    return mejor


def fila_de_promo(indice: IndiceMapa, id_producto: str, mejor: tuple, distancia: dict) -> dict:
    _, km, pos, cercana, otras = mejor
    return {
        "id_producto": id_producto,
        "descripcion": indice.descripcion[pos],
        "nombre": nombre_para_mostrar(indice.descripcion[pos], indice.categoria[pos], indice.marca[pos]),
        **indice.sucursales[cercana],
        "distancia_km": km,
        "otras_sucursales_cerca": otras,
        "precio_lista": indice.precio_lista[pos],
        "precio_promo": indice.precio_promo[pos],
        "descuento_pct": indice.descuento_pct[pos],
        "leyenda": indice.leyenda[pos],
        "nivel_evidencia": indice.nivel_evidencia[pos],
        "vigente_hasta": indice.vigente_hasta[pos],
        "requiere_compra_multiple": bool(indice.multiple[pos]),
    }


# ---------------------------------------------------------------------------
# Lugares para el buscador del mapa
# ---------------------------------------------------------------------------

# Un lugar cuyas sucursales estan, en la mediana, a mas de esto de su centro no
# es una localidad: es una provincia cargada en el campo de localidad. Medido el
# 2026-09-23: "BUENOS AIRES" agrupaba 423 sucursales en 796 km, y lo mismo
# pasaba con CORRIENTES, ENTRE RIOS y SANTA FE. Llevar el mapa a su "centro"
# dejaria al usuario en medio del campo.
DISPERSION_MAXIMA_KM = 15

# Dos lugares con el mismo nombre a menos de esto son el mismo lugar cargado
# distinto. Ver lugares().
DISTANCIA_MISMO_LUGAR_KM = 20

PALABRAS_EN_MINUSCULA = {"de", "del", "la", "las", "los", "el", "y"}


def _nombre_legible(nombre: str) -> str:
    """Las cadenas escriben la misma localidad en mayusculas o no ("AGRONOMIA",
    "Ciudad de Salta"). Se pasa a titulo, con los articulos en minuscula."""
    if not nombre.isupper():
        return nombre
    palabras = nombre.lower().split()
    return " ".join(
        p if i > 0 and p in PALABRAS_EN_MINUSCULA else p.capitalize() for i, p in enumerate(palabras)
    )


# Una cadena que informa menos promos que esto por sucursal "casi no informa
# promos" (total-con-promos-cerca, 2026-11-19). Medido ese dia: Dia 960,
# Carrefour 956, Cooperativa Obrera 707, Market 224, La Anonima 214, Express 69;
# Coto 33, Maxi 26, y cero los tres Changomas, Vea, Disco y Jumbo.
POCAS_PROMOS_POR_SUCURSAL = 50
MAXIMO_PRODUCTOS_LISTA = 50


def poco_informan(indice: IndiceMapa, cadenas) -> list[str]:
    """Las cadenas pedidas que casi no informan promos en SEPA."""
    return sorted(c for c in set(cadenas) if indice.promos_por_sucursal.get(c, 0) < POCAS_PROMOS_POR_SUCURSAL)


# ---------------------------------------------------------------------------
# Vidriera de Promos (openspec promos-navegables-y-mes-en-gastos)
#
# La portada deja de abrir con el mapa y sus 5.000 promos: abre con unas pocas
# promos fuertes y filas por rubro y por cadena. Se arma aca y no en el
# navegador para no bajar 400 KB al celular para mostrar 40 promos.
# ---------------------------------------------------------------------------

# Una promo fuerte se puede aprovechar: tiene respaldo, no pide llevar varias,
# y con zona esta en mas de una sucursal cerca. Una crema al 70% en un solo
# local no es la promo del dia aunque tenga el mayor descuento.
EVIDENCIA_FUERTE = ("leyenda", "mercado")
SUCURSALES_FUERTE = 2
PROMOS_FUERTES = 8
MAXIMO_POR_CADENA_FUERTES = 3
PROMOS_POR_FILA = 4

# Las de Inicio del celular, por super (openspec estilo-nuevo-e-inicio): lo que
# se compra todas las semanas, con el mejor descuento y variado. En mas
# sucursales no alcanza para abrir la app: el 22-12, en Palermo, Dia abria con
# cuatro facturas al 25% y Carrefour con una valija y una impresora.
PROMOS_DESTACADAS = 6
DESTACADAS_POR_RUBRO = 2

# Sin zona, la vidriera muestra solo la compra semanal (openspec
# arreglos-del-consejo): un panel de mica o un aire acondicionado del otro lado
# del pais no le sirve a nadie que todavia no dijo donde compra.
RUBROS_FUERA_SIN_ZONA = frozenset({"No alimentario", SIN_RUBRO})
# SEPA corta las descripciones ("LECHE CHOCO"). Con tamaño ("X 500 GRS",
# "1,5 L") el nombre se entiende; sin zona, esas van primero entre las fuertes.
_TAMANO = re.compile(r"(\bX\s*\d)|(\d+([.,]\d+)?\s*(GRS?|G|KGS?|ML|CC|LTS?|L|UN|UNID|U)\b)", re.IGNORECASE)


def nombre_completo(descripcion: str | None) -> bool:
    """Si la descripcion de SEPA trae el tamaño, señal de que no esta cortada."""
    return bool(descripcion and _TAMANO.search(descripcion))


# "25% PANIF X TARDE" (Dia): el precio no vale todo el dia. Es la unica condicion
# de horario que trae SEPA (medido el 2026-12-22 en seis cadenas).
_POR_LA_TARDE = re.compile(r"\b(?:x|por la|a la)\s+tarde\b", re.IGNORECASE)


@lru_cache(maxsize=4096)
def condicion_de(leyenda: str | None) -> str | None:
    """Lo que la leyenda de la cadena pide ademas de comprar el producto."""
    return "solo por la tarde" if leyenda and _POR_LA_TARDE.search(leyenda) else None


def _vigente(indice: IndiceMapa, pos: int, hoy: str) -> bool:
    hasta = indice.vigente_hasta[pos]
    return hasta is None or not hoy or hasta >= hoy


def _vigentes_cerca(
    indice: IndiceMapa, latitud: float | None, longitud: float | None, hoy: str, radio_km: float
) -> tuple[bool, dict[int, float], list[tuple[int, list[int]]]]:
    """Las promos vigentes de la vidriera, de mayor a menor descuento, con sus
    sucursales cerca (de la mas cercana a la mas lejana) o todas sin zona.

    La usan la vidriera y la pagina de cada super (promos-de-un-super): las dos
    tienen que contar lo mismo.
    """
    con_zona = latitud is not None and longitud is not None
    distancia: dict[int, float] = {}
    if con_zona:
        for i, s in enumerate(indice.sucursales):
            d = _km(latitud, longitud, s["latitud"], s["longitud"])
            if d <= radio_km:
                distancia[i] = d
        por_pos: dict[int, list[int]] = {}
        for suc in distancia:
            for pos in indice.por_sucursal[suc]:
                por_pos.setdefault(pos, []).append(suc)
        posiciones = sorted(por_pos)
    else:
        posiciones = range(len(indice.descripcion))

    def sucursales_de(pos: int) -> list[int]:
        if con_zona:
            return sorted(por_pos[pos], key=lambda s: distancia[s])
        return list(indice.miembros[indice.inicio[pos] : indice.inicio[pos + 1]])

    vigentes = [(pos, sucursales_de(pos)) for pos in posiciones if _vigente(indice, pos, hoy)]
    if not con_zona:
        vigentes = [(pos, s) for pos, s in vigentes if (indice.rubro[pos] or SIN_RUBRO) not in RUBROS_FUERA_SIN_ZONA]
    return con_zona, distancia, vigentes


def _cadena_de_la_promo(indice: IndiceMapa, sucs: list[int]) -> tuple[str, list[int], bool] | None:
    """A que fila de super va una promo: (cadena, sucursales sin farmacias,
    si es mayorista). None si solo esta en farmacias.

    mart_mapa_promos agrupa por comercio y no por bandera, asi que una promo
    puede estar en sucursales de dos cadenas del mismo comercio: va a la de su
    primera sucursal (la mas cercana, con zona).
    """
    propias = [s for s in sucs if not indice.es_farmacia[s]]
    if not propias:
        return None
    return indice.sucursales[propias[0]]["cadena"] or "", propias, bool(indice.es_mayorista[propias[0]])


def vidriera(
    indice: IndiceMapa,
    latitud: float | None = None,
    longitud: float | None = None,
    hoy: str = "",
    radio_km: float = RADIO_CERCA_KM,
) -> dict:
    """Promos fuertes, filas por rubro y por cadena, cerca de la zona o en todo
    el pais. Cada fila de promo trae solo su sucursal mas cercana: la vidriera
    dice en cuantas sucursales esta, no las lista (eso queda para el mapa)."""
    con_zona, distancia, vigentes = _vigentes_cerca(indice, latitud, longitud, hoy, radio_km)
    # Las promos de mayoristas (openspec sumar-mayoristas) no compiten en las
    # promos fuertes ni en las filas por rubro: son por unidad comprando el
    # bulto. Tienen su fila por cadena, despues de las de super.
    de_super = [(pos, sucs) for pos, sucs in vigentes if not indice.es_mayorista[sucs[0]]]

    def fila(pos: int, sucs: list[int]) -> dict:
        f = _fila(indice, pos, sucs)
        f["sucursales"] = sucs[:1]
        f["requiere_compra_multiple"] = bool(indice.multiple[pos])
        f["vigente_hasta"] = indice.vigente_hasta[pos]
        condicion = condicion_de(indice.leyenda[pos])
        if condicion:
            f["condicion"] = condicion
        return f

    def cadena_de(sucs: list[int]) -> str:
        return indice.sucursales[sucs[0]]["cadena"] or ""

    # Promos fuertes: primero las que estan en varias sucursales cerca; si no
    # alcanzan, completan las de una. Sin zona, "varias" es en todo el pais.
    candidatas = [
        (pos, sucs)
        for pos, sucs in de_super
        if not indice.multiple[pos] and indice.nivel_evidencia[pos] in EVIDENCIA_FUERTE
    ]
    fuertes: list[dict] = []
    vistos: set = set()
    por_cadena: Counter = Counter()
    tandas = [
        [c for c in candidatas if len(c[1]) >= SUCURSALES_FUERTE],
        [c for c in candidatas if len(c[1]) < SUCURSALES_FUERTE],
    ]
    if not con_zona:
        # Nombre completo primero; las cortadas solo completan (sort estable: el descuento sigue mandando).
        tandas = [sorted(t, key=lambda c: not nombre_completo(indice.descripcion[c[0]])) for t in tandas]
    for tanda in tandas:
        for pos, sucs in tanda:
            if len(fuertes) >= PROMOS_FUERTES:
                break
            producto = indice.id_producto[pos] or indice.descripcion[pos]
            cadena = cadena_de(sucs)
            if producto in vistos or por_cadena[cadena] >= MAXIMO_POR_CADENA_FUERTES:
                continue
            vistos.add(producto)
            por_cadena[cadena] += 1
            fuertes.append(fila(pos, sucs))

    # Filas: el mismo orden que la pagina (en mas sucursales, y el descuento
    # como desempate), para que "Ver todas" arranque por las mismas.
    def mejores(grupo: list) -> list[dict]:
        grupo = sorted(grupo, key=lambda c: (-len(c[1]), c[0]))
        return [fila(pos, sucs) for pos, sucs in grupo[:PROMOS_POR_FILA]]

    # Las de Inicio: primero las que se aprovechan sin vueltas (compra semanal, de
    # a una, sin horario, con respaldo, en varias sucursales) y, entre esas, el
    # descuento. Una por categoria y dos por rubro; si no llenan, sin ese limite.
    def destacadas(grupo: list) -> list[dict]:
        def clave(c) -> tuple:
            pos, sucs = c
            return (
                (indice.rubro[pos] or SIN_RUBRO) in RUBROS_FUERA_SIN_ZONA,
                bool(indice.multiple[pos]),
                condicion_de(indice.leyenda[pos]) is not None,
                indice.nivel_evidencia[pos] not in EVIDENCIA_FUERTE,
                len(sucs) < SUCURSALES_FUERTE,
                -indice.descuento_pct[pos],
                pos,
            )

        # Un producto una sola vez: con su mejor promo.
        unicas: dict = {}
        for c in sorted(grupo, key=clave):
            unicas.setdefault(indice.id_producto[c[0]] or indice.descripcion[c[0]], c)
        variadas, resto = [], []
        por_rubro: Counter = Counter()
        categorias_vistas: set = set()
        for c in unicas.values():
            rubro, categoria = indice.rubro[c[0]], indice.categoria[c[0]]
            fuera = rubro is None or rubro in RUBROS_FUERA_SIN_ZONA
            if fuera or por_rubro[rubro] >= DESTACADAS_POR_RUBRO or (rubro, categoria) in categorias_vistas:
                resto.append(c)
                continue
            por_rubro[rubro] += 1
            categorias_vistas.add((rubro, categoria))
            variadas.append(c)
        elegidas = sorted((variadas + resto)[:PROMOS_DESTACADAS], key=clave)
        return [fila(pos, sucs) for pos, sucs in elegidas]

    rubros: dict[str, list] = {}
    for pos, sucs in de_super:
        rubros.setdefault(indice.rubro[pos] or SIN_RUBRO, []).append((pos, sucs))
    categorias = [
        {"rubro": r, "slug": slug_rubro(r), "cantidad": len(g), "promos": mejores(g)}
        for r, g in sorted(rubros.items(), key=lambda kv: (-len(kv[1]), kv[0]))
    ]

    # Una fila por cadena cerca con promos; las farmacias no tienen fila y las
    # que casi no informan se nombran aparte (mismo umbral que Tu lista).
    cerca = distancia if con_zona else range(len(indice.sucursales))
    cadenas_cerca = {indice.sucursales[s]["cadena"] for s in cerca
                     if not indice.es_farmacia[s] and not indice.es_mayorista[s]}
    flojas = poco_informan(indice, cadenas_cerca)
    por_cadena_fila: dict[str, list] = {}
    por_mayorista: dict[str, list] = {}
    for pos, sucs in vigentes:
        destino = _cadena_de_la_promo(indice, sucs)
        if destino is None:
            continue
        cadena, propias, mayorista = destino
        if mayorista:
            por_mayorista.setdefault(cadena, []).append((pos, propias))
            continue
        if cadena in flojas:
            continue
        por_cadena_fila.setdefault(cadena, []).append((pos, propias))
    cadenas = [
        {"cadena": c, "cantidad": len(g), "promos": mejores(g), "destacadas": destacadas(g)}
        for c, g in sorted(por_cadena_fila.items(), key=lambda kv: (-len(kv[1]), kv[0]))
    ] + [
        {"cadena": c, "cantidad": len(g), "promos": mejores(g), "destacadas": destacadas(g), "mayorista": True}
        for c, g in sorted(por_mayorista.items(), key=lambda kv: (-len(kv[1]), kv[0]))
    ]

    todas = fuertes + [p for c in categorias for p in c["promos"]] + [p for c in cadenas for p in c["promos"] + c["destacadas"]]
    return {
        "con_zona": con_zona,
        "radio_km": radio_km,
        "total": len(vigentes),
        "fuertes": fuertes,
        "categorias": categorias,
        "cadenas": cadenas,
        "poco_informan": flojas,
        "sucursales": tabla_de_sucursales(indice, todas),
    }


# ---------------------------------------------------------------------------
# Ofertas de una sucursal (openspec ofertas-en-una-pantalla)
#
# La pantalla Ofertas del celular muestra lo de UN local: la sucursal mas cercana
# de cada super. Se arma con por_sucursal y no filtrando las promos de la cadena,
# porque _cadena_de_la_promo pone cada promo en una sola bandera: una de Market
# que tambien esta en un Express mas cercano no viene en Market.
# ---------------------------------------------------------------------------

# Las gondolas, en el orden en que se ven: (clave, nombre, rubros de la API). La
# clave es la de /promos/:rubro. "Otros" va al final para que el total sea la
# suma de las gondolas.
GONDOLAS = (
    ("almacen", "Almacén", ("Almacen", "Condimentos", "Aceites y grasas")),
    ("lacteos", "Lácteos", ("Lacteos",)),
    ("carnes", "Carnes", ("Carnes",)),
    ("verduleria-y-frutas", "Verdulería", ("Verduleria y frutas",)),
    ("bebidas", "Bebidas", ("Bebidas",)),
    ("panaderia", "Panadería", ("Panaderia",)),
    ("infusiones-y-azucares", "Desayuno", ("Infusiones y azucares",)),
    ("limpieza", "Limpieza", ("Limpieza",)),
    ("higiene", "Perfumería", ("Higiene",)),
    ("bebes", "Bebés", ("Bebes",)),
    ("mascotas", "Mascotas", ("Mascotas",)),
    ("no-alimentario", "Hogar", ("No alimentario",)),
    ("otros", "Otros", (SIN_RUBRO,)),
)
_GONDOLA_DE_RUBRO = {slug_rubro(r): clave for clave, _, rubros in GONDOLAS for r in rubros}
OFERTAS_POR_GONDOLA = 4
MAXIMO_SUCURSALES_ELEGIDAS = 20


def gondola_de(rubro: str | None) -> str:
    """La gondola de un rubro o de su direccion ("Condimentos" -> "almacen")."""
    return _GONDOLA_DE_RUBRO.get(slug_rubro(rubro or SIN_RUBRO), "otros")


def _clave_de_producto(indice: IndiceMapa, pos: int):
    return indice.id_producto[pos] or indice.descripcion[pos]


def _sin_repetidos(indice: IndiceMapa, sucursales: list[int], distancia: dict, hoy: str) -> list[tuple[int, int]]:
    """Las ofertas vigentes de esas sucursales como (promo, sucursal), cada
    producto una sola vez al menor precio (a igual precio, la mas cercana), de
    mayor a menor descuento."""
    mejor: dict = {}
    for suc in sorted(sucursales, key=distancia.__getitem__):
        for pos in indice.por_sucursal[suc]:
            if not _vigente(indice, pos, hoy):
                continue
            clave = _clave_de_producto(indice, pos)
            actual = mejor.get(clave)
            if actual is None or indice.precio_promo[pos] < indice.precio_promo[actual[0]]:
                mejor[clave] = (pos, suc)
    return sorted(mejor.values())


def _oferta(indice: IndiceMapa, pos: int, suc: int) -> dict:
    fila = {
        "id_producto": indice.id_producto[pos],
        "descripcion": indice.descripcion[pos],
        "nombre": nombre_para_mostrar(indice.descripcion[pos], indice.categoria[pos], indice.marca[pos]),
        "marca": indice.marca[pos],
        "categoria": indice.categoria[pos],
        "rubro": indice.rubro[pos],
        "cadena": indice.sucursales[suc]["cadena"],
        "sucursal": indice.claves_sucursal[suc],
        "precio_lista": indice.precio_lista[pos],
        "precio_promo": indice.precio_promo[pos],
        "descuento_pct": indice.descuento_pct[pos],
        "leyenda": indice.leyenda[pos],
        "nivel_evidencia": indice.nivel_evidencia[pos],
        "vigente_hasta": indice.vigente_hasta[pos],
        "requiere_compra_multiple": bool(indice.multiple[pos]),
    }
    condicion = condicion_de(indice.leyenda[pos])
    if condicion:
        fila["condicion"] = condicion
    if indice.unidades_bulto[pos]:
        fila["unidades_bulto"] = indice.unidades_bulto[pos]
    return fila


def ofertas_de_sucursales(
    indice: IndiceMapa,
    latitud: float,
    longitud: float,
    hoy: str = "",
    cadena: str | None = None,
    elegidas: list[str] | None = None,
    gondola: str | None = None,
    busqueda: str | None = None,
    productos: list[str] | None = None,
    radio_km: float = RADIO_CERCA_KM,
) -> dict:
    """Las sucursales cerca con su cantidad de ofertas y, de las elegidas, cada
    gondola con su cantidad y sus primeras ofertas.

    cadena es el super que se mira (nombre o slug); sin ella, "Todos": la
    sucursal mas cercana de cada super, sin mayoristas (venden por bulto, como
    en la vidriera). elegidas son los codigos de las sucursales que la persona
    eligio en el mapa: reemplazan a la mas cercana de su super. Con gondola, esa
    viene entera; con busqueda, todo lo que coincide.
    """
    distancia = sucursales_a(indice, latitud, longitud, radio_km)
    propias = [s for s in distancia if not indice.es_farmacia[s] and indice.sucursales[s]["cadena"]]
    flojas = poco_informan(
        indice, {indice.sucursales[s]["cadena"] for s in propias if not indice.es_mayorista[s]}
    )
    propias = sorted((s for s in propias if indice.sucursales[s]["cadena"] not in flojas), key=distancia.__getitem__)

    cantidades = {
        s: len({_clave_de_producto(indice, p) for p in indice.por_sucursal[s] if _vigente(indice, p, hoy)})
        for s in propias
    }
    # La mas cercana de cada super con algo para mostrar en el radio.
    cercana: dict[str, int] = {}
    for s in propias:
        cercana.setdefault(indice.sucursales[s]["cadena"], s)
    con_ofertas = {indice.sucursales[s]["cadena"] for s in propias if cantidades[s]}
    cercana = {c: s for c, s in cercana.items() if c in con_ofertas}

    buscado = slug_rubro(cadena) if cadena else None
    actual = next((c for c in cercana if slug_rubro(c) == buscado), None) if buscado else None
    # Con solo mayoristas cerca, "Todos" no tendria nada: se mira el primero.
    if actual is None and cercana and all(indice.es_mayorista[s] for s in cercana.values()):
        actual = next(iter(cercana))
    if actual:
        pedidas = set(elegidas or ())
        suyas = [s for s in propias if indice.sucursales[s]["cadena"] == actual and indice.claves_sucursal[s] in pedidas]
        usadas = suyas[:1] or [cercana[actual]]
    else:
        usadas = [s for s in cercana.values() if not indice.es_mayorista[s]]

    ofertas = _sin_repetidos(indice, usadas, distancia, hoy)
    respuesta = {
        "radio_km": radio_km,
        "cadena": actual,
        "elegidas": [indice.claves_sucursal[s] for s in usadas],
        "total": len(ofertas),
        # Mayoristas al final; adentro, por cantidad en su sucursal mas cercana.
        "supers": [
            {"cadena": c, "sucursal": indice.claves_sucursal[s], **({"mayorista": True} if indice.es_mayorista[s] else {})}
            for c, s in sorted(cercana.items(), key=lambda kv: (indice.es_mayorista[kv[1]], -cantidades[kv[1]], kv[0]))
        ],
        "sucursales": [
            {
                "sucursal": indice.claves_sucursal[s],
                **indice.sucursales[s],
                "distancia_km": round(distancia[s], 2),
                "cantidad": cantidades[s],
            }
            for s in propias
            if cantidades[s] or s in usadas
        ],
        "poco_informan": flojas,
    }

    if busqueda and busqueda.strip():
        hallados = set(_posiciones_de(indice, busqueda))
        respuesta["resultados"] = [_oferta(indice, p, s) for p, s in ofertas if p in hallados]
        return respuesta

    por_gondola: dict[str, list] = {}
    for p, s in ofertas:
        por_gondola.setdefault(gondola_de(indice.rubro[p]), []).append((p, s))
    entera = gondola_de(gondola) if gondola else None
    # En que gondola cayo la pedida ("condimentos" es "almacen"): asi la app no repite el mapeo.
    respuesta["gondola"] = entera
    respuesta["gondolas"] = [
        {
            "gondola": clave,
            "nombre": nombre,
            "cantidad": len(por_gondola[clave]),
            "ofertas": [
                _oferta(indice, p, s)
                for p, s in (por_gondola[clave] if clave == entera else por_gondola[clave][:OFERTAS_POR_GONDOLA])
            ],
        }
        for clave, nombre, _ in GONDOLAS
        if clave in por_gondola
    ]
    suyos = set(productos or ())
    respuesta["habituales"] = [_oferta(indice, p, s) for p, s in ofertas if indice.id_producto[p] in suyos]
    return respuesta


# ---------------------------------------------------------------------------
# Pagina de cada super (openspec promos-de-un-super)
#
# "Ver todas" en la fila de un super abre todas sus promos. Cuenta igual que la
# vidriera (_vigentes_cerca y _cadena_de_la_promo): si la fila dice "Dia · 312
# promos", la pagina tiene esas 312.
# ---------------------------------------------------------------------------


def nombre_de_cadena(indice: IndiceMapa, cadena: str) -> str | None:
    """La cadena tal como la nombra el indice, a partir de su nombre o su slug
    ("dia" -> "Dia"). None si ninguna sucursal es de esa cadena."""
    buscado = slug_rubro(cadena)
    for s in indice.sucursales:
        if s["cadena"] and slug_rubro(s["cadena"]) == buscado:
            return s["cadena"]
    return None


def cadenas_del_pais(indice: IndiceMapa, hoy: str) -> dict[str, list[int]]:
    """Sin zona: las posiciones de las promos de la vidriera de cada cadena.

    Guarda solo posiciones, no listas de sucursales: la API lo arma una vez por
    dia y por indice, y las sucursales de todo el pais por promo no entran en
    memoria para tenerlas todo el dia.
    """
    _, _, vigentes = _vigentes_cerca(indice, None, None, hoy, RADIO_CERCA_KM)
    por_cadena: dict[str, list[int]] = {}
    for pos, sucs in vigentes:
        destino = _cadena_de_la_promo(indice, sucs)
        if destino is not None:
            por_cadena.setdefault(destino[0], []).append(pos)
    return por_cadena


def promos_de_cadena(
    indice: IndiceMapa,
    cadena: str,
    latitud: float | None = None,
    longitud: float | None = None,
    hoy: str = "",
    busqueda: str | None = None,
    limite: int = 500,
    del_pais: dict[str, list[int]] | None = None,
    radio_km: float = RADIO_CERCA_KM,
) -> tuple[list[dict], bool]:
    """Las promos de una cadena que cuenta su fila de la vidriera, de mayor a
    menor descuento, cada una con sus sucursales de esa cadena (cerca, de la
    mas cercana a la mas lejana, o todas sin zona), y si quedaron mas afuera.

    cadena es el nombre exacto (ver nombre_de_cadena). Sin zona se puede pasar
    del_pais (cadenas_del_pais) para no recorrer todo el indice en cada pedido.
    """
    if latitud is not None and longitud is not None:
        _, _, vigentes = _vigentes_cerca(indice, latitud, longitud, hoy, radio_km)
        grupo = (
            (pos, destino[1])
            for pos, sucs in vigentes
            if (destino := _cadena_de_la_promo(indice, sucs)) is not None and destino[0] == cadena
        )
    else:
        if del_pais is None:
            del_pais = cadenas_del_pais(indice, hoy)
        grupo = (
            (pos, [s for s in indice.miembros[indice.inicio[pos] : indice.inicio[pos + 1]] if not indice.es_farmacia[s]])
            for pos in del_pais.get(cadena, [])
        )

    if busqueda:
        hallados = set(_posiciones_de(indice, busqueda))
        grupo = ((pos, sucs) for pos, sucs in grupo if pos in hallados)

    seleccion = list(islice(grupo, limite + 1))
    filas = []
    for pos, sucs in seleccion[:limite]:
        # Una promo del comercio puede estar tambien en otra bandera: la pagina
        # de Dia dice en cuantas sucursales de Dia esta.
        propias = [s for s in sucs if indice.sucursales[s]["cadena"] == cadena] or sucs
        fila = _fila(indice, pos, propias)
        fila["requiere_compra_multiple"] = bool(indice.multiple[pos])
        fila["vigente_hasta"] = indice.vigente_hasta[pos]
        condicion = condicion_de(indice.leyenda[pos])
        if condicion:
            fila["condicion"] = condicion
        filas.append(fila)
    return filas, len(seleccion) > limite


def promos_de_lista(
    indice: IndiceMapa,
    items: list[dict],
    precios: dict,
    cadenas,
    latitud: float,
    longitud: float,
    hoy: str,
    radio_km: float = RADIO_CERCA_KM,
) -> list[dict]:
    """Cuanto sale una lista en cada cadena cerca si se aprovechan sus promos
    (total-con-promos-cerca, 2026-11-19).

    Una sola sucursal por cadena, a menos de radio_km: la que deja la lista mas
    barata. Cada producto cuenta al menor entre su precio de lista en la cadena
    (precios[id][cadena], el mismo de Tu lista) y la promo vigente de esa
    sucursal; las de compra multiple no cuentan. Una cadena que no tiene precio
    de lista para todos los productos no compite, como en el total de siempre.

    items: [{"id_producto", "cantidad"}]. Devuelve una fila por cadena, de la
    mas barata a la mas cara con promos.
    """
    pedidos: dict[str, int] = {}
    for item in items[:MAXIMO_PRODUCTOS_LISTA]:
        cantidad = item.get("cantidad", 1)
        if isinstance(cantidad, bool) or not isinstance(cantidad, int):
            cantidad = 1
        pedidos[str(item.get("id_producto", ""))] = max(1, min(cantidad, 99))
    cadenas = set(cadenas)
    completas = [c for c in cadenas if pedidos and all(c in precios.get(i, {}) for i in pedidos)]
    if not completas:
        return []
    distancia = {}
    for s, suc in enumerate(indice.sucursales):
        if suc["cadena"] in completas:
            d = _km(latitud, longitud, suc["latitud"], suc["longitud"])
            if d <= radio_km:
                distancia[s] = d
    # La promo mas barata de cada producto en cada sucursal cercana: (precio, pos).
    promo: dict = {}
    for id_producto in pedidos:
        for pos in indice.por_producto.get(id_producto, ()):
            hasta = indice.vigente_hasta[pos]
            if (hasta is not None and hasta < hoy) or indice.multiple[pos]:
                continue
            for s in indice.miembros[indice.inicio[pos] : indice.inicio[pos + 1]]:
                if s in distancia:
                    actual = promo.get((s, id_producto))
                    if actual is None or indice.precio_promo[pos] < actual[0]:
                        promo[(s, id_producto)] = (indice.precio_promo[pos], pos)
    resultado = []
    for cadena in completas:
        total_lista = sum(precios[i][cadena] * n for i, n in pedidos.items())
        mejor = None
        for s in (s for s in distancia if indice.sucursales[s]["cadena"] == cadena):
            total, en_promo, vigencias = 0.0, 0, []
            for i, n in pedidos.items():
                lista = precios[i][cadena]
                p = promo.get((s, i))
                if p and p[0] < lista:
                    total += p[0] * n
                    en_promo += 1
                    if indice.vigente_hasta[p[1]]:
                        vigencias.append(indice.vigente_hasta[p[1]])
                else:
                    total += lista * n
            clave = (round(total, 2), distancia[s])
            if mejor is None or clave < mejor[0]:
                mejor = (clave, s, total, en_promo, min(vigencias) if vigencias else None)
        if mejor is None:
            continue
        _, s, total, en_promo, vigencia = mejor
        resultado.append({
            **indice.sucursales[s],
            "distancia_km": round(distancia[s], 2),
            "total_con_promos": round(total, 2),
            "total_lista": round(total_lista, 2),
            "productos_en_promo": en_promo,
            "vigente_hasta": vigencia,
        })
    resultado.sort(key=lambda f: (f["total_con_promos"], f["cadena"]))
    return resultado


def _km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Distancia aproximada, sobrada para decidir si un lugar es compacto."""
    return math.hypot((lat2 - lat1) * 111.0, (lng2 - lng1) * 111.0 * math.cos(math.radians((lat1 + lat2) / 2)))


# Dos zonas con nombres parecidos a menos de esto son el mismo lugar
# (arreglos-segundo-explore, 2026-11-19). Ver _juntar_nombres_parecidos.
DISTANCIA_ALIAS_KM = 2


def _palabras_del_lugar(nombre: str) -> frozenset:
    return frozenset(w for w in re.findall(r"[a-z0-9]+", normalizar(nombre)) if w not in PALABRAS_EN_MINUSCULA)


def _juntar_nombres_parecidos(indice: IndiceMapa, lugares_: list, centro) -> list:
    """Un mismo lugar cargado con nombres parecidos es una sola zona.

    El selector ofrecia "Laferrere", "Gregorio de Laferrere" y "Gregorio
    Laferrere", a menos de 1,5 km entre si: la fusion por nombre solo juntaba
    nombres identicos. Se juntan los de la misma provincia con centros a menos
    de DISTANCIA_ALIAS_KM cuando las palabras de un nombre (sin "de", "la",
    etc.) estan contenidas en las del otro. Medido el 2026-11-19: 30 pares, casi
    todos duplicados reales (Villa Lugano y Lugano, Jose C. Paz con y sin punto,
    Paternal y La Paternal); algunos son un barrio y su ciudad (Nueva Cordoba y
    Cordoba), que con las cadenas a 3 km dicen casi lo mismo.

    Queda el nombre del que tiene mas sucursales; los demas van a "alias", que
    el buscador de zonas y los links viejos siguen encontrando.
    """
    orden = sorted(lugares_, key=lambda l: (-l["sucursales"], l["nombre"]))
    juntos: list = []
    for lugar in orden:
        palabras = _palabras_del_lugar(lugar["nombre"])
        destino = next(
            (
                j for j in juntos
                if j["provincia"] == lugar["provincia"]
                and palabras and j["_palabras"]
                and (palabras <= j["_palabras"] or j["_palabras"] <= palabras)
                and _km(j["latitud"], j["longitud"], lugar["latitud"], lugar["longitud"]) < DISTANCIA_ALIAS_KM
            ),
            None,
        )
        if destino is None:
            juntos.append({**lugar, "_palabras": palabras, "alias": []})
            continue
        destino["alias"].append(lugar["nombre"])
        destino["_sucursales"] = destino["_sucursales"] | lugar["_sucursales"]
        destino["sucursales"] = len(destino["_sucursales"])
        destino["latitud"], destino["longitud"] = centro(destino["_sucursales"])
        destino["cadenas"] = sorted(set(destino["cadenas"]) | set(lugar["cadenas"]))
    for j in juntos:
        del j["_palabras"], j["_sucursales"]
        if not j["alias"]:
            del j["alias"]
    return juntos


# Una franja de latitud un poco mas ancha que el radio: 1 grado son ~111 km.
_FRANJA_GRADOS = RADIO_CERCA_KM / 111.0 * 1.05


def _sumar_cadenas_cerca(indice: IndiceMapa, lugares_: list) -> None:
    """Las cadenas de cada lugar pasan a ser las que estan CERCA: las del lugar
    mas las que tienen una sucursal a menos de RADIO_CERCA_KM de su centro
    (cadenas-cerca-de-tu-zona, 2026-11-18).

    Hasta ese dia eran solo las del barrio o la localidad: 331 de 559 zonas
    tenian "una sola cadena", y en 147 habia otra empresa a menos de 3 km. En
    Villa Soldati la portada decia "Tu unica cadena cerca: Dia" con cuatro
    empresas o mas a unas cuadras. El barrio es un limite administrativo; la
    gente compra cerca, cruce o no el limite.

    Si un lugar queda con una sola cadena, se agrega otra_cadena_cerca: la
    sucursal mas cercana de otra cadena, para decir cuanto hay que viajar.
    Se compara solo contra las sucursales de una franja de latitud: 559 lugares
    por 2.500 sucursales en cada armado sobraba."""
    def tipo(i: int) -> str:
        return "farmacia" if indice.es_farmacia[i] else "mayorista" if indice.es_mayorista[i] else "super"

    def ordenados(cual: str):
        return sorted(
            (s["latitud"], s["longitud"], s["cadena"]) for i, s in enumerate(indice.sucursales)
            if s.get("cadena") and tipo(i) == cual
            and s.get("latitud") is not None and s.get("longitud") is not None
        )

    # Las farmacias van aparte (openspec comercios-regionales-y-farmacity), y los
    # mayoristas tambien (openspec sumar-mayoristas): no cuentan como cadena
    # cerca, ni sacan a una zona de "una sola cadena".
    puntos, farmacias, mayoristas = ordenados("super"), ordenados("farmacia"), ordenados("mayorista")
    latitudes = [p[0] for p in puntos]
    latitudes_farmacias = [p[0] for p in farmacias]
    latitudes_mayoristas = [p[0] for p in mayoristas]
    for lugar in lugares_:
        lat, lng = lugar["latitud"], lugar["longitud"]
        desde, hasta = bisect_left(latitudes, lat - _FRANJA_GRADOS), bisect_right(latitudes, lat + _FRANJA_GRADOS)
        cerca = set(lugar["cadenas"]) | {
            c for la, ln, c in puntos[desde:hasta] if _km(lat, lng, la, ln) <= RADIO_CERCA_KM
        }
        lugar["cadenas"] = sorted(cerca)
        desde, hasta = bisect_left(latitudes_farmacias, lat - _FRANJA_GRADOS), bisect_right(latitudes_farmacias, lat + _FRANJA_GRADOS)
        farmacias_cerca = {c for la, ln, c in farmacias[desde:hasta] if _km(lat, lng, la, ln) <= RADIO_CERCA_KM}
        if farmacias_cerca:
            lugar["farmacias"] = sorted(farmacias_cerca)
        desde, hasta = bisect_left(latitudes_mayoristas, lat - _FRANJA_GRADOS), bisect_right(latitudes_mayoristas, lat + _FRANJA_GRADOS)
        mayoristas_cerca = {c for la, ln, c in mayoristas[desde:hasta] if _km(lat, lng, la, ln) <= RADIO_CERCA_KM}
        if mayoristas_cerca:
            lugar["mayoristas"] = sorted(mayoristas_cerca)
        if len(cerca) == 1:
            otra = min(((_km(lat, lng, la, ln), c) for la, ln, c in puntos if c not in cerca), default=None)
            if otra:
                lugar["otra_cadena_cerca"] = {"cadena": otra[1], "km": round(otra[0])}


# Nombres que en CABA no son un lugar sino la ciudad entera. Sirven para mover
# el mapa, pero no como zona: "Capital Federal" juntaba las sucursales de Dia
# que escriben eso en el barrio, y como zona decia que en toda CABA hay una sola
# cadena (2026-11).
GENERICOS_CABA = {"capital federal", "caba", "ciudad autonoma de buenos aires", "ciudad autonoma buenos aires", "buenos aires"}


def lugares(indice: IndiceMapa, con_cadenas: bool = False) -> list[dict]:
    """Localidades y barrios con sucursales, para que el mapa pueda ir a uno.

    Con `con_cadenas`, cada lugar trae tambien las cadenas cerca: las que
    tienen sucursal en el o a menos de RADIO_CERCA_KM de su centro, sin repetir
    (ver _sumar_cadenas_cerca), y quedan afuera los nombres genericos de CABA: es la lista de
    zonas del sitio (ver /zonas). Va aparte para no agrandar /promos/lugares,
    que el mapa pide igual que antes.

    Se buscan los dos campos porque dicen cosas distintas: en CABA la localidad
    es "Capital Federal" para todo el distrito y el barrio es lo que la gente
    escribe ("Palermo"); en el resto del pais el barrio suele traer el partido.

    El centro es la MEDIANA de las sucursales y no el promedio ni el rectangulo
    que las contiene. Hay sucursales con coordenadas rotas -las 8 de Moreno se
    repartian en 10.745 km- y una sola alcanza para correr un promedio o
    estirar un rectangulo hasta otro continente; la mediana ni se entera.
    """
    grupos: dict = {}
    for i, s in enumerate(indice.sucursales):
        # Una zona es un lugar con supermercados: un pueblo con solo un
        # Farmacity, o solo un mayorista, no es una zona donde comparar la compra.
        if indice.es_farmacia[i] or indice.es_mayorista[i]:
            continue
        for campo in ("barrio", "localidad"):
            nombre = (s.get(campo) or "").strip()
            if len(nombre) < 3 or not any(c.isalpha() for c in nombre):
                continue
            clave = (normalizar(nombre), s["provincia"])
            grupo = grupos.setdefault(clave, {"nombres": Counter(), "sucursales": set(), "provincias": Counter()})
            grupo["nombres"][nombre] += 1
            grupo["sucursales"].add(i)
            grupo["provincias"][s["provincia"]] += 1

    def centro(sucursales: set) -> tuple[float, float]:
        puntos = [indice.sucursales[i] for i in sucursales]
        return (statistics.median(p["latitud"] for p in puntos), statistics.median(p["longitud"] for p in puntos))

    # Mismo nombre y centros a menos de DISTANCIA_MISMO_LUGAR_KM: es el mismo
    # lugar cargado distinto. Pasa con sucursales sin provincia ("Salta" sin
    # codigo junto a "Salta" en AR-A) y con provincias mal cargadas (23 de
    # Cordoba marcadas como CABA). Sin fusionar, el buscador ofrecia "Salta" dos
    # veces y "Cordoba, CABA". Se procesa de mayor a menor, asi la provincia que
    # queda es la de la mayoria.
    por_nombre: dict = {}
    for (norma, _), grupo in grupos.items():
        por_nombre.setdefault(norma, []).append(grupo)
    fusionados = []
    for candidatos in por_nombre.values():
        candidatos.sort(key=lambda g: -len(g["sucursales"]))
        propios: list = []
        for g in candidatos:
            c = centro(g["sucursales"])
            destino = next((f for f in propios if _km(*c, *f["centro"]) < DISTANCIA_MISMO_LUGAR_KM), None)
            if destino is None:
                propios.append({**g, "centro": c})
            else:
                destino["sucursales"] = destino["sucursales"] | g["sucursales"]
                destino["nombres"] = destino["nombres"] + g["nombres"]
                destino["provincias"] = destino["provincias"] + g["provincias"]
        fusionados.extend(propios)

    resultado = []
    for grupo in fusionados:
        puntos = [indice.sucursales[i] for i in grupo["sucursales"]]
        lat, lng = centro(grupo["sucursales"])
        dispersion = statistics.median(_km(lat, lng, p["latitud"], p["longitud"]) for p in puntos)
        if dispersion > DISPERSION_MAXIMA_KM:
            continue
        provincias = [(n, prov) for prov, n in grupo["provincias"].items() if prov]
        resultado.append(
            {
                "nombre": _nombre_legible(grupo["nombres"].most_common(1)[0][0]),
                "provincia": max(provincias)[1] if provincias else None,
                "latitud": lat,
                "longitud": lng,
                "sucursales": len(puntos),
                **({"cadenas": sorted({p["cadena"] for p in puntos if p["cadena"]})} if con_cadenas else {}),
                **({"_sucursales": grupo["sucursales"]} if con_cadenas else {}),
            }
        )
    if con_cadenas:
        resultado = [l for l in resultado if not (l["provincia"] == "AR-C" and normalizar(l["nombre"]) in GENERICOS_CABA)]
        resultado = _juntar_nombres_parecidos(indice, resultado, centro)
        _sumar_cadenas_cerca(indice, resultado)
    resultado.sort(key=lambda l: (-l["sucursales"], l["nombre"]))
    return resultado

