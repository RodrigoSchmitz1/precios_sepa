"""
Catalogo diario de Supermercados Monarca (Tandil), que no informa a SEPA
(openspec sumar-monarca).

Su tienda online (web.monarcadigital.com.ar, desde julio de 2026) busca
productos con una API JSON que responde sin cuenta. Se baja el catalogo entero
(~7.600 productos en 8 paginas de 1.000), se valida y se pasa a las 13 columnas
de sepa.productos: una fila por producto con EAN de fabricante y por sucursal del
seed (el precio online es uno solo para las 4 sucursales de Tandil).

    python descargar_monarca.py            # baja, valida y escribe el CSV
    python descargar_monarca.py --fecha 2026-12-04

Salida en tiendas_online/monarca/ (gitignored):
    AAAA-MM-DD/pagina_N.json   respuesta cruda, para depurar (se borra a los 7 dias)
    productos.csv              filas listas para cargar_datos.py --tiendas-online
    ultima_buena.json          cuantos productos con EAN trajo la ultima descarga buena
    huella.txt                 huella de precios y promos de productos.csv
    motivo.txt                 por que no se pudo cargar (solo si fallo)

Codigos de salida: 0 ok, 1 error de red, 3 catalogo incompleto o API cambiada.
Con 1 o 3 no se escribe productos.csv: queda el ultimo dia cargado en BigQuery.
"""

import argparse
import csv
import hashlib
import json
import re
import shutil
import sys
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import requests

AQUI = Path(__file__).resolve().parent
SEED_SUCURSALES = AQUI.parent.parent / "seeds" / "sucursales_tiendas_online.csv"
CARPETA = AQUI / "tiendas_online" / "monarca"

URL_BUSQUEDA = "https://web.monarcadigital.com.ar/api/products/search"
TAMANO_PAGINA = 1000
PAUSA_ENTRE_PAGINAS = 2
REINTENTOS = 3
TIMEOUT = 60
# User-Agent generico de navegador, como en descargar_sepa.py.
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "application/json",
}

ID_COMERCIO = "9001"
CADENA_ONLINE = "monarca"
DIAS_RESPALDO_CRUDO = 7

# Una descarga con menos del 80% de los productos con EAN de la ultima buena no
# se carga (la API devolvio a medias o cambio el filtro). Medido el 03-12-2026:
# 7.022 con EAN de 7.565.
PISO_COMPLETITUD = 0.8
CAMPOS_OBLIGATORIOS = ("barcode", "price", "description")

# Hora de la Argentina (sin horario de verano desde 2009): las promos de la
# tienda vienen en hora local ("02/12/2026 22:15:00").
HORA_ARGENTINA = timezone(timedelta(hours=-3))

COLUMNAS = [
    "id_comercio",
    "id_bandera",
    "id_sucursal",
    "id_producto",
    "productos_descripcion",
    "productos_cantidad_presentacion",
    "productos_unidad_medida_presentacion",
    "productos_marca",
    "productos_precio_lista",
    "productos_precio_unitario_promo1",
    "productos_leyenda_promo1",
    "productos_precio_unitario_promo2",
    "productos_leyenda_promo2",
    "cadena_online",
    "descargado_en",
]

SALIDA_OK, SALIDA_RED, SALIDA_INVALIDA = 0, 1, 3

# Lo que, si cambia, obliga a cargar de nuevo (openspec monarca-en-tandil).
# Afuera descargado_en, que cambia siempre.
CAMPOS_HUELLA = (
    "id_bandera",
    "id_sucursal",
    "id_producto",
    "productos_precio_lista",
    "productos_precio_unitario_promo1",
    "productos_leyenda_promo1",
    "productos_precio_unitario_promo2",
    "productos_leyenda_promo2",
)


class CatalogoInvalido(Exception):
    """La descarga no se puede cargar: incompleta o con otra forma."""


# --- Conversion (funciones puras) ---

EAN_VALIDO = re.compile(r"^\d{8}$|^\d{13}$")


def es_ean_de_fabricante(codigo):
    """8 o 13 digitos que no empiezan con 0 (codigos internos rellenados, como
    0000000917799) ni con 2 (productos pesables y de uso interno)."""
    codigo = (codigo or "").strip()
    return bool(EAN_VALIDO.match(codigo)) and codigo[0] not in "02"


PRESENTACION = re.compile(r"^\s*([\d.,]+)\s*(grs?|kg|ml|cc|lts?|uds?|mts?)\s*$", re.IGNORECASE)
UNIDADES = {"gr": "GR", "grs": "GR", "kg": "KG", "ml": "ML", "cc": "ML", "lt": "LT", "lts": "LT"}


def _numero(texto):
    """'1,5' o '1.5' -> '1.5'; '500' -> '500'."""
    valor = float(texto.replace(",", "."))
    return str(int(valor)) if valor == int(valor) else f"{valor:g}"


def presentacion_sepa(texto):
    """
    La presentacion de la tienda ('500grs', ' 1,5lts', '1kg') como cantidad y
    unidad de SEPA. Unidades, metros o lo que no se reconoce queda '1 UNI':
    stg_productos lee entonces el tamano de la descripcion (la regla de Carrefour).
    """
    m = PRESENTACION.match(texto or "")
    if not m:
        return "1", "UNI"
    unidad = UNIDADES.get(m.group(2).lower())
    if unidad is None:
        return "1", "UNI"
    try:
        cantidad = _numero(m.group(1))
    except ValueError:
        return "1", "UNI"
    if float(cantidad) <= 0:
        return "1", "UNI"
    return cantidad, unidad


def _fecha_promo(texto):
    return datetime.strptime(texto.strip(), "%d/%m/%Y %H:%M:%S").replace(tzinfo=HORA_ARGENTINA)


def promos_vigentes(producto, ahora):
    """
    Hasta dos (precio, leyenda) de las promos vigentes en `ahora`, en el orden de
    la API. El precio es el que paga por unidad quien cumple la condicion, la
    convencion de SEPA: la API ya lo da en unitPrice (en un 3x2, 1.932,67 sobre
    2.899), salvo en PXQ ("precio especial"), donde unitPrice es el de lista y el
    de promo es totalPrice. Una promo que no baja el precio de lista no cuenta.
    """
    lista = float(producto["price"])
    salida = []
    for promo in producto.get("promotions") or []:
        try:
            if not (_fecha_promo(promo["fromDate"]) <= ahora <= _fecha_promo(promo["dateTo"])):
                continue
            campo = "totalPrice" if promo.get("type") == "PXQ" else "unitPrice"
            precio = round(float(promo[campo]), 2)
        except (KeyError, TypeError, ValueError):
            continue
        if not 0 < precio < lista:
            continue
        leyenda = " ".join((promo.get("content") or promo.get("description") or "").split())
        salida.append((precio, leyenda))
        if len(salida) == 2:
            break
    return salida


def _precio(valor):
    return f"{float(valor):.2f}".rstrip("0").rstrip(".")


def filas_de_producto(producto, sucursales, ahora, descargado_en):
    """Las filas de un producto, una por sucursal; [] si no es comparable."""
    codigo = (producto.get("barcode") or "").strip()
    descripcion = " ".join((producto.get("description") or "").split())
    if not es_ean_de_fabricante(codigo) or not descripcion:
        return []
    try:
        lista = float(producto["price"])
    except (TypeError, ValueError):
        return []
    if lista <= 0:
        return []
    cantidad, unidad = presentacion_sepa(producto.get("presentation"))
    promos = promos_vigentes(producto, ahora) + [(None, "")] * 2
    base = {
        "id_comercio": ID_COMERCIO,
        "id_producto": codigo,
        "productos_descripcion": descripcion,
        "productos_cantidad_presentacion": cantidad,
        "productos_unidad_medida_presentacion": unidad,
        "productos_marca": " ".join((producto.get("brand") or "").split()),
        "productos_precio_lista": _precio(lista),
        "productos_precio_unitario_promo1": _precio(promos[0][0]) if promos[0][0] else "",
        "productos_leyenda_promo1": promos[0][1],
        "productos_precio_unitario_promo2": _precio(promos[1][0]) if promos[1][0] else "",
        "productos_leyenda_promo2": promos[1][1],
        "cadena_online": CADENA_ONLINE,
        "descargado_en": descargado_en,
    }
    return [{c: ({"id_bandera": b, "id_sucursal": s} | base)[c] for c in COLUMNAS} for b, s in sucursales]


def convertir(productos, sucursales, ahora):
    """Todas las filas del catalogo. Un codigo repetido entra una sola vez (el primero)."""
    descargado_en = ahora.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    filas, vistos = [], set()
    for p in productos:
        codigo = (p.get("barcode") or "").strip()
        if codigo in vistos:
            continue
        nuevas = filas_de_producto(p, sucursales, ahora, descargado_en)
        if nuevas:
            vistos.add(codigo)
            filas.extend(nuevas)
    return filas


def huella(filas):
    """SHA-256 de precios y promos, sin importar el orden en que los dio la API."""
    claves = sorted([f[c] for c in CAMPOS_HUELLA] for f in filas)
    return hashlib.sha256(json.dumps(claves, ensure_ascii=False).encode("utf-8")).hexdigest()


# --- Validacion ---

def validar(productos, total_declarado, ultima_buena):
    """
    Devuelve cuantos productos con EAN de fabricante trae la descarga, o levanta
    CatalogoInvalido con el motivo. ultima_buena es ese numero de la ultima
    descarga cargada (None la primera vez).
    """
    if not productos:
        raise CatalogoInvalido("la API no devolvio productos")
    for campo in CAMPOS_OBLIGATORIOS:
        sin_campo = sum(1 for p in productos if campo not in p)
        if sin_campo:
            raise CatalogoInvalido(f"a {sin_campo} productos les falta el campo '{campo}': la API cambio de forma")
    if total_declarado is not None and len(productos) != total_declarado:
        raise CatalogoInvalido(f"la API declara {total_declarado} productos y se bajaron {len(productos)}")
    con_ean = len({p["barcode"].strip() for p in productos if es_ean_de_fabricante(p.get("barcode"))})
    if ultima_buena and con_ean < PISO_COMPLETITUD * ultima_buena:
        raise CatalogoInvalido(
            f"trae {con_ean} productos con EAN y la ultima descarga buena trajo {ultima_buena} "
            f"(piso {PISO_COMPLETITUD:.0%})"
        )
    return con_ean


# --- Entrada y salida ---

def leer_sucursales(seed=SEED_SUCURSALES, id_comercio=ID_COMERCIO):
    """(id_bandera, id_sucursal) de la cadena en el seed: una sola lista para dbt y la ingesta."""
    with open(seed, encoding="utf-8", newline="") as f:
        sucursales = [(r["id_bandera"], r["id_sucursal"]) for r in csv.DictReader(f) if r["id_comercio"] == id_comercio]
    if not sucursales:
        raise CatalogoInvalido(f"el seed {seed.name} no tiene sucursales del comercio {id_comercio}")
    return sucursales


def pedir_pagina(sesion, pagina):
    ultimo = None
    for intento in range(REINTENTOS):
        try:
            r = sesion.get(URL_BUSQUEDA, params={"page": pagina, "query": "", "size": TAMANO_PAGINA},
                           headers=HEADERS, timeout=TIMEOUT)
            r.raise_for_status()
            return r.json()
        except (requests.RequestException, ValueError) as e:
            ultimo = e
            time.sleep(5 * (intento + 1))
    raise ConnectionError(f"pagina {pagina}: {ultimo}")


def bajar_catalogo(carpeta_dia, sesion=None, pausa=PAUSA_ENTRE_PAGINAS):
    """Todas las paginas. Devuelve (productos, total declarado). Guarda cada pagina cruda."""
    sesion = sesion or requests.Session()
    carpeta_dia.mkdir(parents=True, exist_ok=True)
    productos, pagina, total, paginas = [], 0, None, 1
    while pagina < paginas:
        datos = pedir_pagina(sesion, pagina)
        (carpeta_dia / f"pagina_{pagina}.json").write_text(json.dumps(datos, ensure_ascii=False), encoding="utf-8")
        try:
            bloque = datos["products"]
            productos.extend(bloque["content"])
            total, paginas = bloque["totalElements"], bloque["totalPages"]
        except (KeyError, TypeError) as e:
            raise CatalogoInvalido(f"la respuesta no trae products.content/totalElements/totalPages ({e})")
        pagina += 1
        if pagina < paginas:
            time.sleep(pausa)
    return productos, total


def borrar_crudos_viejos(carpeta=CARPETA, hoy=None, dias=DIAS_RESPALDO_CRUDO):
    hoy = hoy or date.today()
    for d in carpeta.glob("????-??-??"):
        try:
            if (hoy - date.fromisoformat(d.name)).days > dias:
                shutil.rmtree(d, ignore_errors=True)
        except ValueError:
            continue


def leer_ultima_buena(carpeta=CARPETA):
    try:
        return json.loads((carpeta / "ultima_buena.json").read_text(encoding="utf-8"))["con_ean"]
    except (OSError, ValueError, KeyError):
        return None


def escribir_csv(filas, ruta):
    ruta.parent.mkdir(parents=True, exist_ok=True)
    temporal = ruta.with_suffix(".tmp")
    with open(temporal, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=COLUMNAS)
        w.writeheader()
        w.writerows(filas)
    temporal.replace(ruta)


def correr(fecha, carpeta=CARPETA, sesion=None, ahora=None, pausa=PAUSA_ENTRE_PAGINAS):
    """Baja, valida y escribe productos.csv. Devuelve el codigo de salida."""
    ahora = ahora or datetime.now(HORA_ARGENTINA)
    salida_csv = carpeta / "productos.csv"
    # Sin descarga buena hoy no queda un CSV viejo que la carga pueda tomar por nuevo.
    salida_csv.unlink(missing_ok=True)
    for viejo in ("huella.txt", "motivo.txt"):
        (carpeta / viejo).unlink(missing_ok=True)

    def anotar_motivo(motivo):
        carpeta.mkdir(parents=True, exist_ok=True)
        (carpeta / "motivo.txt").write_text(motivo, encoding="utf-8")

    try:
        sucursales = leer_sucursales()
        productos, total = bajar_catalogo(carpeta / fecha.isoformat(), sesion=sesion, pausa=pausa)
        con_ean = validar(productos, total, leer_ultima_buena(carpeta))
        filas = convertir(productos, sucursales, ahora)
    except CatalogoInvalido as e:
        print(f"  MONARCA NO SE CARGA: {e}")
        anotar_motivo(str(e))
        return SALIDA_INVALIDA
    except ConnectionError as e:
        print(f"  MONARCA NO SE CARGA (red): {e}")
        anotar_motivo(f"red: {e}")
        return SALIDA_RED
    escribir_csv(filas, salida_csv)
    (carpeta / "huella.txt").write_text(huella(filas), encoding="utf-8")
    (carpeta / "ultima_buena.json").write_text(
        json.dumps({"con_ean": con_ean, "productos": len(productos), "fecha": fecha.isoformat()}), encoding="utf-8")
    reconocidas = sum(1 for f in filas[::len(sucursales)] if f["productos_unidad_medida_presentacion"] != "UNI")
    con_promo = sum(1 for f in filas[::len(sucursales)] if f["productos_precio_unitario_promo1"])
    n = len(filas) // len(sucursales)
    print(f"  Monarca: {len(productos)} productos, {n} con EAN de fabricante x {len(sucursales)} sucursales = "
          f"{len(filas)} filas; presentacion reconocida {reconocidas} ({reconocidas / max(n, 1):.0%}), "
          f"con promo {con_promo}")
    borrar_crudos_viejos(carpeta, hoy=fecha)
    return SALIDA_OK


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--fecha", type=date.fromisoformat, default=date.today(),
                   help="carpeta de la respuesta cruda (por defecto, hoy)")
    args = p.parse_args(argv)
    return correr(args.fecha)


if __name__ == "__main__":
    sys.exit(main())
