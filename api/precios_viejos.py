"""
Los ultimos precios de un super que dejo de publicar (openspec
ultimo-precio-de-un-super-ausente).

Salen de ultimos_precios_de_ausentes y ultimas_promos_de_ausentes y viven
APARTE del indice de Mismo producto: todo lo que compara lee ese indice, asi
que un precio viejo no puede ganar nada ni por error. Solo los piden las
pantallas que los muestran con su fecha.

Un super cuenta mientras esta entre los ausentes de cadenas_de_otro_dia y su
archivo es el de su ultimo precio: cuando vuelve a publicar deja de estar y sus
precios viejos se van solos.
"""

from mismo_producto import (
    BASICOS,
    _resumen,
    armar_indice,
    armar_vocabulario,
    buscar,
    cadenas_de_otro_dia,
    con_todas,
    nombre_para_mostrar,
    pedidos_de,
    variantes_buscadas,
)

# Cuantos productos a precio de lista lleva la pantalla del super, despues de
# sus ofertas: primero los basicos y despues los que mas cadenas venden.
PRODUCTOS_COMUNES = 48
MAXIMO_RESULTADOS = 60
# Lo que se ve primero, tambien en Inicio, que muestra pocos. El resto de
# BASICOS sigue en su orden.
PRIMEROS_BASICOS = ("Leche", "Yerba", "Aceite", "Fideos", "Arroz", "Azúcar", "Pan lactal")
# Cuantos resultados de cada basico se miran hasta dar con uno que el super vendia.
CANDIDATOS_POR_BASICO = 20


class Viejos:
    def __init__(self, productos: dict, promos: dict, fechas: dict):
        # {id_producto: producto como en el indice, con "precios" vacio y sus
        # precios en "precios_viejos"}
        self.productos = productos
        # {cadena: [fila de ultimas_promos_de_ausentes]}
        self.promos = promos
        # {cadena: fecha de su ultimo archivo}
        self.fechas = fechas
        self.vocabulario = armar_vocabulario(productos)
        self._vigentes = None
        self._solo = None
        # {cadena: (indice, [id de sus basicos])}
        self._basicos: dict = {}


def armar(filas_precios, filas_promos) -> Viejos:
    filas = [dict(f) for f in filas_precios]
    # Una cadena que falto antes deja filas de esa vez: vale el ultimo archivo.
    fechas: dict = {}
    for f in filas:
        fechas[f["cadena"]] = max(str(f["fecha_precio"]), fechas.get(f["cadena"], ""))
    productos = armar_indice(
        {
            **f,
            "cadenas": 0,
            "empresas": 0,
            "precio_mas_bajo": None,
            "precio_mas_alto": None,
            "diferencia_pct": 0,
            "fecha_datos": str(f["fecha_precio"]),
        }
        for f in filas
        if str(f["fecha_precio"]) == fechas[f["cadena"]]
    )
    for producto in productos.values():
        producto["precios_viejos"] = [
            {k: p[k] for k in ("cadena", "precio_mediano", "precio_minimo", "precio_maximo", "sucursales",
                               "fecha_precio")}
            for p in producto["precios"]
        ]
        producto["precios"] = []

    promos: dict = {}
    for fila in filas_promos:
        cadena = fila["cadena"]
        if str(fila["fecha_precio"]) != fechas.get(cadena):
            continue
        promos.setdefault(cadena, []).append({
            **dict(fila),
            "id_producto": str(fila["id_producto"]),
            "vigente_hasta": str(fila["vigente_hasta"]) if fila["vigente_hasta"] else None,
            "sucursales": frozenset(fila["sucursales"]),
        })
    return Viejos(productos, promos, fechas)


VACIO = Viejos({}, {}, {})


def vigentes(viejos: Viejos, indice: dict, ausentes: list) -> frozenset:
    """Las cadenas cuyos precios viejos hoy se pueden mostrar. Recorre el indice
    entero (cadenas_de_otro_dia): se guarda hasta que cambie el indice o la
    lista de ausentes."""
    guardado = viejos._vigentes
    if guardado and guardado[0] is indice and guardado[1] == ausentes:
        return guardado[2]
    cadenas = frozenset(
        a["cadena"]
        for a in cadenas_de_otro_dia(indice, ausentes)["ausentes"]
        if viejos.fechas.get(a["cadena"]) == a["ultimo_precio"]
    )
    viejos._vigentes = (indice, list(ausentes), cadenas)
    return cadenas


def precios_de(viejos: Viejos, cadenas, id_producto: str) -> list[dict]:
    """Los precios viejos de un producto en esas cadenas (ya filtradas a las
    vigentes), del mas barato al mas caro."""
    producto = viejos.productos.get(str(id_producto))
    if not producto:
        return []
    return [p for p in producto["precios_viejos"] if p["cadena"] in cadenas]


def con_precios(respuesta: list[dict], viejos: Viejos, cadenas) -> list[dict]:
    """Los resultados de una busqueda, con sus precios viejos si los tienen."""
    for fila in respuesta:
        suyos = precios_de(viejos, cadenas, fila["id_producto"])
        if suyos:
            fila["precios_viejos"] = suyos
    return respuesta


def solo_de(viejos: Viejos, indice: dict, cadenas) -> tuple[dict, tuple]:
    """Los productos que hoy no vende nadie mas y si una de esas cadenas, con su
    vocabulario: van al buscador junto a los demas. Se guarda el ultimo pedido
    (casi siempre las mismas cadenas)."""
    guardado = viejos._solo
    if guardado and guardado[0] is indice and guardado[1] == cadenas:
        return guardado[2]
    productos = {
        clave: p for clave, p in viejos.productos.items()
        if clave not in indice and any(x["cadena"] in cadenas for x in p["precios_viejos"])
    }
    solo = (productos, armar_vocabulario(productos))
    viejos._solo = (indice, cadenas, solo)
    return solo


def basicos_de(viejos: Viejos, indice: dict, cadena: str) -> list[str]:
    """Un producto por cada basico entre los que ese super vendia, en el orden en
    que se muestran. El mismo buscador que elige los basicos de Mi compra, con el
    primer resultado que el tenga. Son decenas de busquedas: se guardan hasta que
    cambie el indice."""
    guardado = viejos._basicos.get(cadena)
    if guardado and guardado[0] is indice:
        return guardado[1]

    def lugar(basico):
        nombre = basico[1]
        return PRIMEROS_BASICOS.index(nombre) if nombre in PRIMEROS_BASICOS else len(PRIMEROS_BASICOS)

    ids: list[str] = []
    # sorted es estable: los que no estan en PRIMEROS_BASICOS quedan como en BASICOS.
    for _, _, consulta in sorted(BASICOS, key=lugar):
        for hallado in buscar(indice, consulta, limite=CANDIDATOS_POR_BASICO, para_basicos=True):
            clave = hallado["id_producto"]
            if clave not in ids and precios_de(viejos, {cadena}, clave):
                ids.append(clave)
                break
    viejos._basicos[cadena] = (indice, ids)
    return ids


def detalle(viejos: Viejos, cadenas, id_producto: str) -> dict | None:
    """El detalle de un producto que solo tiene precios viejos."""
    suyos = precios_de(viejos, cadenas, id_producto)
    if not suyos:
        return None
    producto = viejos.productos[str(id_producto)]
    return {
        **_resumen(producto),
        "cadenas": 0,
        "fecha_datos": producto["fecha_datos"],
        "precio_referencia": None,
        "precios": [],
        "mayoristas": [],
        "precios_viejos": suyos,
    }


def sumar_a_la_lista(respuesta: dict, items: list[dict], viejos: Viejos, indice: dict, cadenas) -> dict:
    """A la respuesta de cotizar_lista le suma lo de los super ausentes de la
    zona (cadenas, ya filtradas a las vigentes). No toca ningun total,
    combinacion ni titular: va en claves aparte.

    - cada producto: "precios_viejos";
    - "solo_viejos": lo que hoy no tiene precio en la comparacion pero si ahi;
    - "viejos": por super, cuanto sale la lista con sus ultimos precios."""
    if not cadenas:
        return respuesta
    pedidos = pedidos_de(items)
    for p in respuesta["productos"]:
        suyos = precios_de(viejos, cadenas, p["id_producto"])
        if suyos:
            p["precios_viejos"] = suyos
    solo = []
    for clave in respuesta["no_encontrados"]:
        suyos = precios_de(viejos, cadenas, clave)
        if suyos:
            solo.append({**_resumen(indice.get(clave) or viejos.productos[clave]),
                         "cantidad": pedidos[clave], "precios_viejos": suyos})
    filas = []
    for cadena in sorted(cadenas):
        precios = {}
        for clave in pedidos:
            suyo = precios_de(viejos, {cadena}, clave)
            if suyo:
                precios[clave] = suyo[0]["precio_mediano"]
        if precios:
            filas.append({
                "cadena": cadena,
                "fecha_precio": viejos.fechas[cadena],
                "total": round(sum(precio * pedidos[c] for c, precio in precios.items()), 2),
                "productos_con_precio": len(precios),
                "completa": len(precios) == len(pedidos),
                "faltan": [c for c in pedidos if c not in precios],
                "precios": precios,
            })
    filas.sort(key=lambda f: (-f["productos_con_precio"], f["total"], f["cadena"]))
    return {**respuesta, **({"solo_viejos": solo} if solo else {}), **({"viejos": filas} if filas else {})}


def _es_lo_buscado(producto: dict, buscadas: list[set[str]]) -> bool:
    """Si la categoria empieza con algo de lo buscado: "leche" es Leche fluida y
    no Dulce de leche; "pan" es Pan lactal y no Manteca. Depende de la categoria
    del dato: un jabon en pan cargado en Pan sigue entrando como pan."""
    primera = (producto.get("categoria") or "").split(" ", 1)[0]
    return any(forma & v for forma in variantes_buscadas(primera) for v in buscadas)


def orden_de_busqueda(viejos: Viejos, indice: dict, cadena: str, busqueda: str, con_oferta) -> list[str]:
    """Los productos de un super que falta que responden a la busqueda: primero
    lo que ES lo buscado, despues lo que solo lo nombra; en cada grupo, las
    ofertas antes, y despues el orden del buscador del sitio."""
    buscadas = variantes_buscadas(busqueda)
    if not buscadas:
        return []
    # otros: solo lo que no esta en el indice; lo demas saldria dos veces.
    del_sitio = buscar(indice, busqueda, limite=len(indice) + len(viejos.productos),
                       otros=solo_de(viejos, indice, frozenset({cadena})))
    puesto = {p["id_producto"]: n for n, p in enumerate(del_sitio)}
    # Con el nombre que le da este super tambien se encuentra: van al final.
    hallados = (set(puesto) | con_todas(viejos.vocabulario, buscadas)) & viejos.productos.keys()
    suyos = [i for i in hallados if i in con_oferta or precios_de(viejos, {cadena}, i)]
    return sorted(suyos, key=lambda i: (
        not _es_lo_buscado(viejos.productos[i], buscadas), i not in con_oferta,
        puesto.get(i, len(puesto)), viejos.productos[i]["descripcion"], i))


def _fila_de_oferta(producto: dict, cadena: str, sucursal: str, fecha: str, lista: float, promo: float,
                    descuento: float = 0, leyenda=None, nivel="sin_verificar", hasta=None, multiple=False) -> dict:
    return {
        "id_producto": producto["id_producto"],
        "descripcion": producto["descripcion"],
        "nombre": nombre_para_mostrar(producto["descripcion"], producto["categoria"], producto["marca"]),
        "marca": producto["marca"],
        "categoria": producto["categoria"],
        "rubro": producto["rubro"],
        "cadena": cadena,
        "sucursal": sucursal,
        "precio_lista": lista,
        "precio_promo": promo,
        "descuento_pct": descuento,
        "leyenda": leyenda,
        "nivel_evidencia": nivel,
        "vigente_hasta": hasta,
        "requiere_compra_multiple": multiple,
        "fecha_precio": fecha,
    }


def pantalla_del_super(viejos: Viejos, indice: dict, sucursales: list[dict], cadena: str, hoy: str,
                       elegidas: list[str] | None = None, busqueda: str | None = None) -> dict:
    """Lo de un super ausente para Inicio y Ofertas: las ofertas de su sucursal
    que dicen seguir vigentes hoy y despues productos comunes a precio de lista.

    sucursales: las suyas dentro del radio, de la mas cercana a la mas lejana,
    cada una con "sucursal" (codigo) y "distancia_km".
    """
    fecha = viejos.fechas[cadena]
    pedidas = set(elegidas or ())
    usada = next((s for s in sucursales if s["sucursal"] in pedidas), sucursales[0])
    codigo = usada["sucursal"]

    # Una por producto, la mas barata, solo si su leyenda dice una fecha que no paso.
    mejores: dict = {}
    por_sucursal: dict = {}
    for p in viejos.promos.get(cadena, ()):
        if not p["vigente_hasta"] or p["vigente_hasta"] < hoy or p["id_producto"] not in viejos.productos:
            continue
        for s in p["sucursales"]:
            por_sucursal.setdefault(s, set()).add(p["id_producto"])
        if codigo in p["sucursales"]:
            otra = mejores.get(p["id_producto"])
            if otra is None or p["precio_promo"] < otra["precio_promo"]:
                mejores[p["id_producto"]] = p

    ofertas = [
        _fila_de_oferta(viejos.productos[i], cadena, codigo, fecha, p["precio_lista"], p["precio_promo"],
                        p["descuento_pct"], p["leyenda"], p["nivel_evidencia"], p["vigente_hasta"],
                        bool(p["requiere_compra_multiple"]))
        for i, p in mejores.items()
    ]
    ofertas.sort(key=lambda o: (-o["descuento_pct"], o["precio_promo"], o["descripcion"]))

    def a_precio_de_lista(ids):
        filas = []
        for i in ids:
            precio = precios_de(viejos, {cadena}, i)
            if precio:
                filas.append(_fila_de_oferta(viejos.productos[i], cadena, codigo, fecha,
                                             precio[0]["precio_mediano"], precio[0]["precio_mediano"]))
        return filas

    def comun(i):
        en_comparacion = indice.get(i)
        return (-(en_comparacion["cadenas"] if en_comparacion else 0), viejos.productos[i]["descripcion"], i)

    respuesta = {
        "cadena": cadena,
        "fecha_precio": fecha,
        "elegidas": [codigo],
        "total": len(ofertas),
        "sucursales": [{**s, "cantidad": len(por_sucursal.get(s["sucursal"], ()))} for s in sucursales],
    }
    if busqueda and busqueda.strip():
        de_oferta = {o["id_producto"]: o for o in ofertas}
        ids = orden_de_busqueda(viejos, indice, cadena, busqueda, de_oferta)[:MAXIMO_RESULTADOS]
        respuesta["resultados"] = [de_oferta[i] if i in de_oferta else a_precio_de_lista([i])[0] for i in ids]
        return respuesta

    respuesta["ofertas"] = ofertas
    primeros = [i for i in basicos_de(viejos, indice, cadena) if i not in mejores]
    ya = set(primeros)
    candidatos = primeros + sorted(
        (i for i, p in viejos.productos.items()
         if i not in mejores and i not in ya and any(x["cadena"] == cadena for x in p["precios_viejos"])),
        key=comun)
    respuesta["a_precio_de_lista"] = a_precio_de_lista(candidatos[:PRODUCTOS_COMUNES])
    return respuesta
