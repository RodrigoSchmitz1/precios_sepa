"""
Precio y nutricion (openspec nutricion-por-peso).

Las tablas salen de datos/nutricion.json (Open Food Facts, lo baja
orquestacion/scripts/bajar_nutricion.py) y se cruzan por codigo de barras con el
indice de Mismo producto, que ya esta en memoria: nada de esto consulta
BigQuery. Las reglas y sus umbrales viven solo aca; la API los devuelve para que
la pagina no los repita.
"""

import json
import statistics
from pathlib import Path

import compartir
import mismo_producto

RUTA_DATOS = Path(__file__).parent / "datos" / "nutricion.json"

# --- Que tabla se acepta ---
MAXIMO_GRAMOS = 100
MAXIMO_SUMA_MACROS = 105
# Las calorias tienen que estar a menos de este porcentaje, o de estas kcal, de
# 4 x proteinas + 4 x hidratos + 9 x grasas, mas la fibra a entre 0 y 2 kcal por
# gramo: segun el pais y la tabla se cuenta a 0 (EE.UU.), a 2 (Codex) o va adentro
# de los hidratos. Cierra si cae entre las dos cuentas, o cerca de la mas cercana.
KCAL_POR_GRAMO_DE_FIBRA = 2  # el maximo del rango
TOLERANCIA_KCAL_PCT = 0.20
TOLERANCIA_KCAL = 15
NUTRIENTES_EN_GRAMOS = ("proteinas", "hidratos", "azucares", "grasas", "saturadas", "fibra")
# Fibra de mas de esto, o que con proteinas, hidratos y grasas pasa el maximo, es
# un error de carga: se saca ese dato y el resto de la tabla queda.
MAXIMO_FIBRA = 50
# Tablas que cierran pero son imposibles, vistas al revisar los rankings. No se
# corrigen: se descartan. Ninguna regla general las saca sin llevarse atunes,
# mani o quesos rallados, que tienen mucha mas proteina que su categoria.
TABLAS_DESCARTADAS = {
    "7790503199099": "arroz parboil con 37 g de proteina",
    "7793323004260": "azucar organica con 43 g de proteina",
}

# --- Que precio se usa ---
# Un precio por kilo o litro por debajo de esta parte de la mediana de su
# categoria es un tamano o un precio mal informado (6 kg de fideos a $1.070).
PISO_PRECIO_POR_KILO = 0.1

# --- El ranking ---
# nutriente pedido -> (campo de la tabla, cuanto se cotiza, minimo cada 100 para
# entrar, parte minima de las calorias que debe aportar o None). Una harina trae
# 10 g de proteina cada 100 g pero el 88% de sus calorias no lo son (15-12): el
# ranking de proteina pide que al menos el 20% de las calorias (4 kcal por gramo)
# sean proteina. Quedan huevo, lentejas, quesos y leche en polvo.
# "proteina_liviana" (openspec seccion-fitness) pide lo mismo que "proteina" pero
# ordena por gramos de proteina cada 100 kcal, de mayor a menor: no tiene precio
# por nutriente (porcion None). Ya no hay ranking de "las calorias mas baratas".
RANKINGS = {
    "proteina": ("proteinas", 10, 5, 0.20),
    "proteina_liviana": ("proteinas", None, 5, 0.20),
    "fibra": ("fibra", 10, 3, None),
}
# Lo que cuesta cada nutriente en el detalle de un producto (no es un ranking).
PRECIOS_DEL_NUTRIENTE = {
    "proteina": ("proteinas", 10),
    "kcal": ("kcal", 100),
    "fibra": ("fibra", 10),
}
KCAL_POR_GRAMO_DE_PROTEINA = 4
MAXIMO_FILAS = 20

# --- La alternativa ---
# Al menos este porcentaje y estos gramos cada 100 de mas (proteina) o de menos (azucar).
ALTERNATIVA_PCT = 0.25
ALTERNATIVA_GRAMOS_PROTEINA = 2
ALTERNATIVA_GRAMOS_AZUCAR = 3

# Sin peso ni volumen no hay precio por nutriente.
UNIDADES_CON_PESO = ("g", "cc")


def tabla_valida(tabla: dict) -> bool:
    if "kcal" not in tabla or "proteinas" not in tabla or tabla["kcal"] < 0:
        return False
    gramos = [tabla[n] for n in NUTRIENTES_EN_GRAMOS if n in tabla]
    if "sodio" in tabla:  # viene en miligramos
        gramos.append(tabla["sodio"] / 1000)
    if any(g < 0 or g > MAXIMO_GRAMOS for g in gramos):
        return False
    if sum(tabla.get(n, 0) for n in ("proteinas", "hidratos", "grasas")) > MAXIMO_SUMA_MACROS:
        return False
    if "hidratos" in tabla and "grasas" in tabla:
        sin_fibra = 4 * tabla["proteinas"] + 4 * tabla["hidratos"] + 9 * tabla["grasas"]
        con_fibra = sin_fibra + KCAL_POR_GRAMO_DE_FIBRA * max(tabla.get("fibra", 0), 0)
        # Entre las dos cuentas esta bien; afuera se mide contra la mas cercana.
        esperadas = min(max(tabla["kcal"], sin_fibra), con_fibra)
        diferencia = abs(tabla["kcal"] - esperadas)
        if diferencia > TOLERANCIA_KCAL and diferencia > TOLERANCIA_KCAL_PCT * esperadas:
            return False
    return True


def _sin_fibra_imposible(tabla: dict) -> dict:
    fibra = tabla.get("fibra")
    if fibra is None:
        return tabla
    total = fibra + sum(tabla.get(n, 0) for n in ("proteinas", "hidratos", "grasas"))
    if fibra <= MAXIMO_FIBRA and total <= MAXIMO_SUMA_MACROS:
        return tabla
    return {n: v for n, v in tabla.items() if n != "fibra"}


def leer_datos(datos: dict) -> dict:
    """datos: el contenido de nutricion.json. Deja solo las tablas que cierran."""
    tablas = {}
    for codigo, tabla in datos.get("productos", {}).items():
        codigo = codigo.lstrip("0")
        if codigo in TABLAS_DESCARTADAS:
            continue
        tabla = _sin_fibra_imposible(tabla)
        if tabla_valida(tabla):
            tablas[codigo] = tabla
    return {"fecha": datos.get("fecha"), "tablas": tablas}


def _cargar_datos() -> dict:
    """Sin el archivo el sitio anda igual: ningun producto tiene tabla."""
    if not RUTA_DATOS.exists():
        return leer_datos({})
    return leer_datos(json.loads(RUTA_DATOS.read_text(encoding="utf-8")))


DATOS = _cargar_datos()

_ULTIMO_CRUCE = None


def _cruce(indice: dict, datos: dict) -> tuple[list[tuple[dict, dict]], dict]:
    """(producto, tabla) de los productos de SEPA con tabla, y el precio por kilo
    o litro mediano de cada categoria. Se arma una vez por indice: recorrerlo
    entero en cada pedido no hace falta."""
    global _ULTIMO_CRUCE
    if _ULTIMO_CRUCE is None or _ULTIMO_CRUCE[0] is not indice or _ULTIMO_CRUCE[1] is not datos:
        tablas = datos["tablas"]
        pares = [(p, tablas[c]) for clave, p in indice.items() if (c := clave.lstrip("0")) in tablas]
        _ULTIMO_CRUCE = (indice, datos, (pares, _medianas(indice)))
    return _ULTIMO_CRUCE[2]


def _medianas(indice: dict) -> dict:
    por_kilo: dict = {}
    for producto in indice.values():
        cantidad = _tamano(producto)
        base = precio_base(producto, None) if cantidad else None
        if base:
            clave = (producto["categoria"], producto["unidad_normalizada"])
            por_kilo.setdefault(clave, []).append(base[0] / cantidad * 1000)
    return {clave: statistics.median(valores) for clave, valores in por_kilo.items()}


def _precio_y_tamano(producto: dict, cadenas: set | None, medianas: dict) -> tuple[float, str, float] | None:
    """(precio, cadena, gramos o cc) con que se cotizan los nutrientes, o None."""
    cantidad = _tamano(producto)
    base = precio_base(producto, cadenas) if cantidad else None
    if base is None:
        return None
    mediana = medianas.get((producto["categoria"], producto["unidad_normalizada"]))
    if mediana and base[0] / cantidad * 1000 < PISO_PRECIO_POR_KILO * mediana:
        return None
    return base[0], base[1], cantidad


def precio_base(producto: dict, cadenas: set | None) -> tuple[float, str] | None:
    """El precio creible mas bajo entre las cadenas de super (las de la zona si
    hay zona). Los mayoristas ya estan aparte en el indice; las farmacias no
    cuentan."""
    precios = [
        (p["precio_mediano"], p["cadena"])
        for p in producto["precios"]
        if p["precio_creible"] and p["precio_mediano"] and not p.get("farmacia")
        and (not cadenas or p["cadena"] in cadenas)
    ]
    return min(precios) if precios else None


def _tamano(producto: dict) -> float | None:
    cantidad = producto.get("cantidad_normalizada")
    if producto.get("unidad_normalizada") not in UNIDADES_CON_PESO or not cantidad or cantidad <= 0:
        return None
    return float(cantidad)


def precio_del_nutriente(precio: float, cantidad: float, tabla: dict, nutriente: str) -> float | None:
    """Cuanto cuestan 10 g de proteina, 100 kcal o 10 g de fibra, o None."""
    campo, porcion = PRECIOS_DEL_NUTRIENTE[nutriente]
    valor = tabla.get(campo)
    if not valor or valor <= 0:
        return None
    return precio / (cantidad / 100 * valor) * porcion


def _ficha(producto: dict) -> dict:
    return {
        "id_producto": producto["id_producto"],
        "descripcion": producto["descripcion"],
        "nombre": mismo_producto.nombre_para_mostrar(producto["descripcion"], producto["categoria"], producto["marca"]),
        "marca": producto["marca"],
        "categoria": producto["categoria"],
        "cantidad_normalizada": producto.get("cantidad_normalizada"),
        "unidad_normalizada": producto.get("unidad_normalizada"),
    }


def _motivo_sin_precios(indice: dict, cadenas: set | None) -> str | None:
    if cadenas and not cadenas & mismo_producto.cadenas_con_precio(indice):
        return "Ninguna de esas cadenas tiene precios hoy"
    return None


# Los rubros que se comen (la taxonomia es de categorizar.py): un producto sin
# tabla solo vuelve si es comida, asi la lavandina no aparece en "Lo que compraste".
RUBROS_DE_COMIDA = frozenset({
    "Lacteos", "Carnes", "Almacen", "Panaderia", "Verduleria y frutas",
    "Aceites y grasas", "Infusiones y azucares", "Condimentos", "Bebidas",
})
CATEGORIAS_DE_COMIDA = frozenset({"Alimentos para bebe"})


def de_productos(indice: dict, ids: list[str], datos: dict | None = None) -> dict:
    """Tabla, tamaño y nombre de varios productos a la vez (openspec del-ticket-al-plato),
    sin precios ni alternativas. Un id desconocido, o algo que no se come, no vuelve."""
    datos = DATOS if datos is None else datos
    productos = {}
    for id_producto in ids:
        producto = indice.get(id_producto)
        if producto is None:
            continue
        tabla = datos["tablas"].get(producto["id_producto"].lstrip("0"))
        if not tabla and producto.get("rubro") not in RUBROS_DE_COMIDA and producto.get("categoria") not in CATEGORIAS_DE_COMIDA:
            continue
        tamano = _tamano(producto)
        productos[id_producto] = {
            "tabla": tabla,
            "tamano": tamano,
            "unidad_normalizada": producto.get("unidad_normalizada") if tamano else None,
            # El mismo nombre legible que muestra el resto del sitio.
            "nombre": compartir.nombre_legible(
                mismo_producto.nombre_para_mostrar(producto["descripcion"], producto["categoria"], producto["marca"]), producto["marca"]),
        }
    return {"fecha": datos["fecha"], "productos": productos}


def ranking(indice: dict, nutriente: str, categoria: str | None = None,
            cadenas: list[str] | None = None, datos: dict | None = None) -> dict:
    """Los productos donde el nutriente sale mas barato."""
    datos = DATOS if datos is None else datos
    zona = set(cadenas) if cadenas else None
    campo, porcion, minimo, proporcion = RANKINGS[nutriente]
    liviana = porcion is None
    candidatos, categorias = [], set()
    pares, medianas = _cruce(indice, datos)
    for producto, tabla in pares:
        if tabla.get(campo, 0) < minimo:
            continue
        if proporcion and (tabla["kcal"] <= 0
                           or KCAL_POR_GRAMO_DE_PROTEINA * tabla[campo] / tabla["kcal"] < proporcion):
            continue
        base = _precio_y_tamano(producto, zona, medianas)
        if base is None:
            continue
        if liviana:
            # Gramos de proteina cada 100 kcal: el mas alto primero (se ordena con el signo cambiado).
            precio_nutriente = None
            orden = -100 * tabla[campo] / tabla["kcal"]
        else:
            precio_nutriente = precio_del_nutriente(base[0], base[2], tabla, nutriente)
            if precio_nutriente is None:
                continue
            orden = precio_nutriente
        if producto["categoria"]:
            categorias.add(producto["categoria"])
        if categoria and producto["categoria"] != categoria:
            continue
        candidatos.append((orden, base[0], producto["id_producto"], base[1], producto, tabla, precio_nutriente))
    candidatos.sort(key=lambda c: c[:3])
    return {
        "nutriente": nutriente,
        "porcion": porcion,
        "filas": [
            {
                **_ficha(producto),
                "cadena": cadena,
                "precio": precio,
                "precio_nutriente": precio_nutriente,
                "por_100": round(100 * tabla[campo] / tabla["kcal"], 1) if liviana else tabla[campo],
            }
            for _, precio, _, cadena, producto, tabla, precio_nutriente in candidatos[:MAXIMO_FILAS]
        ],
        "comparados": len(candidatos),
        "categorias": sorted(categorias),
        "fecha": datos["fecha"],
        "umbrales": {"minimo_por_100": minimo, "minimo_de_calorias": proporcion, "maximo_filas": MAXIMO_FILAS},
        "motivo": _motivo_sin_precios(indice, zona),
    }


def _alternativas(indice: dict, producto: dict, tabla: dict, cadenas: set | None, datos: dict) -> list[dict]:
    """Como mucho una con mas proteina y una con menos azucar, de la misma
    categoria y sin costar mas por kilo o litro."""
    pares, medianas = _cruce(indice, datos)
    base = _precio_y_tamano(producto, cadenas, medianas)
    if base is None or not producto["categoria"]:
        return []
    por_kilo = base[0] / base[2]
    baratos = []
    for otro, otra_tabla in pares:
        if otro is producto or otro["categoria"] != producto["categoria"]:
            continue
        if otro.get("unidad_normalizada") != producto["unidad_normalizada"]:
            continue
        su_base = _precio_y_tamano(otro, cadenas, medianas)
        if su_base is None or su_base[0] / su_base[2] > por_kilo:
            continue
        baratos.append((su_base[0] / su_base[2], su_base, otro, otra_tabla))

    def mejor(campo: str, gana) -> dict | None:
        actual = tabla.get(campo)
        if actual is None:
            return None
        cumplen = [
            (abs(t[campo] - actual), por_kilo_suyo, otro["id_producto"], su_base, otro, t[campo])
            for por_kilo_suyo, su_base, otro, t in baratos
            if campo in t and gana(t[campo], actual)
        ]
        if not cumplen:
            return None
        _, _, _, su_base, otro, valor = min(cumplen, key=lambda c: (-c[0], c[1], c[2]))
        return {**_ficha(otro), "cadena": su_base[1], "precio": su_base[0],
                "precio_por_kilo": su_base[0] / su_base[2] * 1000, "valor": valor, "valor_actual": actual}

    mas_proteina = mejor("proteinas", lambda v, actual: v >= actual * (1 + ALTERNATIVA_PCT)
                         and v - actual >= ALTERNATIVA_GRAMOS_PROTEINA)
    menos_azucar = mejor("azucares", lambda v, actual: v <= actual * (1 - ALTERNATIVA_PCT)
                         and actual - v >= ALTERNATIVA_GRAMOS_AZUCAR)
    return [{"tipo": tipo, **otro} for tipo, otro in (("proteina", mas_proteina), ("azucar", menos_azucar)) if otro]


def del_producto(indice: dict, id_producto: str, cadenas: list[str] | None = None,
                 datos: dict | None = None) -> dict | None:
    """El bloque Nutricion del detalle. None si el producto no existe."""
    datos = DATOS if datos is None else datos
    producto = indice.get(str(id_producto))
    if producto is None:
        return None
    zona = set(cadenas) if cadenas else None
    tabla = datos["tablas"].get(producto["id_producto"].lstrip("0"))
    base = _precio_y_tamano(producto, zona, _cruce(indice, datos)[1])
    por_nutriente = None
    if tabla and base:
        por_nutriente = {n: precio_del_nutriente(base[0], base[2], tabla, n) for n in PRECIOS_DEL_NUTRIENTE}
    return {
        "id_producto": producto["id_producto"],
        "unidad_normalizada": producto.get("unidad_normalizada"),
        "tabla": tabla,
        # Cuanto cuestan 10 g de proteina, 100 kcal y 10 g de fibra, y en que cadena.
        "por_nutriente": por_nutriente,
        "cadena": base[1] if por_nutriente else None,
        "precio_por_kilo": base[0] / base[2] * 1000 if por_nutriente else None,
        "alternativas": _alternativas(indice, producto, tabla, zona, datos) if tabla else [],
        "fecha": datos["fecha"],
    }
