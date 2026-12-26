"""
Otra marca del mismo producto y tamaño, para "Bajá el total" (openspec
terminar-la-compra).

Un parecido es de la misma categoria y unidad, con un tamaño a no mas de 10 % y
las mismas palabras de dos listas cerradas: que es el producto (yerba, atun,
spaghetti) y que lo cambia (descremada, sin TACC, el sabor, la forma). Sin una
palabra que diga que es, no se ofrece nada: mejor no proponer que proponer mal.
Las categorias donde la marca es el producto (vinos, golosinas, bazar) no estan.

No conoce BigQuery: trabaja sobre el indice de Mismo producto, en memoria.
"""

from __future__ import annotations

import mismo_producto as mp

TAMANO_MAXIMO_DE_DIFERENCIA = 0.10
MAXIMO_CANDIDATOS = 3


def _grupos(texto: str) -> dict[str, str]:
    """De "clave=alias alias, clave2" a {palabra como se indexa: clave}."""
    salida = {}
    for grupo in texto.split(","):
        clave, _, alias = grupo.strip().partition("=")
        for escrita in [clave, *alias.split()]:
            for palabra in mp.palabras(escrita):
                salida[palabra] = clave
    return salida


# Que es el producto. Por categoria: la misma palabra puede no decir nada en otra.
TIPOS: dict[str, dict[str, str]] = {
    categoria: _grupos(texto)
    for categoria, texto in {
        "Yerba mate": "yerba",
        "Leche fluida": "leche",
        "Leche en polvo": "leche",
        "Aceite": "aceite",
        "Aceite de oliva y especiales": "aceite",
        "Arroz": "arroz",
        "Harina": "harina, semola, polenta, fecula",
        "Azucar": "azucar",
        "Sal": "sal",
        "Vinagre": "vinagre, aceto",
        "Fideos": "fideo=fideos, spaghetti=spaguetti espagueti espaguetis, tallarin=tallarines, "
                  "mostachol=mostacholes, tirabuzon=tirabuzones fusilli, coditos=codito, monito=monos monitos mono moño moños, "
                  "penne=penne rigati, rigatoni, cintas=cinta, fettuccine=fettuccini fetuccine, nido=nidos, "
                  "cabello=cabellos, municiones=municion, dedalitos=dedalito, letras=letritas, caracol=caracoles, "
                  "celentano=celentanos, pennette, foratini, vermicelli, tagliatelle, gnocchi=noquis ñoquis, "
                  "linguine=linguini, conchiglioni=conchiglie, farfalle, orecchiette, lasagna=lasagne, ramen=noodles",
        "Conservas": "atun, caballa, sardina=sardinas, arveja=arvejas, choclo, lenteja=lentejas, garbanzo=garbanzos, "
                     "poroto=porotos, tomate=tomates, pure, salsa, duraznos=durazno, anana, palmito=palmitos, "
                     "jardinera, champignon=champignones, aceituna=aceitunas, pepino=pepinos",
        "Galletitas saladas": "galletita=galletitas galleta galletas, cracker=crackers, agua, salvado, tostada=tostadas, grisines, talitas",
        "Galletitas dulces": "vainilla=vainillas, oblea=obleas, anillos, pepas=pepa, bizcochos=bizcocho, maria=marias",
        "Gaseosas": "gaseosa",
        "Jugos": "jugo, nectar",
        "Aguas": "agua, soda",
        "Cerveza": "cerveza",
        "Cafe": "cafe",
        "Te": "te",
        "Cacao": "cacao",
        "Yogur": "yogur=yoghurt yogurt",
        "Manteca y margarina": "manteca, margarina",
        "Quesos": "cremoso, muzzarella=mozzarella muzarella, rallado, reggianito=reggiano, sardo, tybo, "
                  "danbo, gouda, fontina, provolone, ricota, untable, port",
        "Dulces y mermeladas": "mermelada, dulce, jalea, miel",
        "Otros condimentos": "mayonesa, ketchup=catchup, mostaza, savora, chimichurri, oregano, pimienta, pimenton",
        "Edulcorantes": "edulcorante",
        "Huevos": "huevo=huevos",
        "Rebozadores y pan rallado": "rebozador, rallado",
        "Pan": "pan",
        "Fiambres": "jamon, salame, mortadela, paleta, salchichon, bondiola, lomito, fuet, recorte, cantimpalo",
        "Embutidos": "salchicha=salchichas, chorizo=chorizos",
        "Legumbres": "lenteja=lentejas, garbanzo=garbanzos, poroto=porotos, arveja=arvejas",
        "Alimento para mascotas": "perro=perros, gato=gatos",
        "Panales": "panal=panales pañal pañales",
        "Lavanderia": "jabon, suavizante, quitamanchas, detergente",
        "Limpieza del hogar": "lavandina, detergente, desengrasante, limpiador, desodorante, insecticida, lustramuebles, "
                              "rollo=rollos, esponja=esponjas",
        "Higiene personal": "shampoo=champu sha, acondicionador=aco acond, jabon, dentifrico, dental, hilo, cepillo, "
                            "desodorante=antitranspirante, higienico, toallitas=toallita, algodon, enjuague",
    }.items()
}

# Lo que cambia el producto: los dos tienen que decir exactamente lo mismo.
CAMBIAN = _grupos(
    # cuerpo y agregados
    "descremada=descremado desc descr, semidescremada=semidescremado semi parcialmente parc, entera=entero, "
    "light=liviano livianas lite, diet=dietetico, zero=cero, sin, con, reducido=reducida reducidas reducidos red, "
    "integral=integrales int, salvado, multicereal=multicereales, semillas=semilla sesamo chia lino, avena, "
    "lactosa=deslactosada deslactosado, tacc=gluten celiacos, azucar, sal, grasa, grasas, sodio, cafeina=descafeinado, "
    "fortificada=fortificado hierro calcio, proteina=protein proteico, organico=organica, vegano=vegana vegetal, "
    "instantaneo=instantanea soluble, molido=molida, grano=granos, saquitos=saquito sobres, capsulas=capsula, "
    "polvo, liquido=liquida, crema, gel, aerosol, repuesto=refill doypack recarga, concentrado=concentrada, "
    # sabores
    "vainilla, chocolate=choc chocolatada chocolatado, frutilla=frutillas, durazno=duraznos, naranja, manzana, limon, "
    "lima, pomelo, anana, banana, pera, uva, cereza, frambuesa, arandanos=arandano, frutos, multifruta, tropical, "
    "coco, menta, miel, capuchino, caramelo, membrillo, batata, leche, ciruela, higo, damasco, zapallo, mandarina, "
    "cola, tonica, citrus, jengibre, ajo, cebolla, queso, jamon, verdura=verduras, espinaca, pollo, carne, pescado, "
    "picante, ahumado=ahumada, natural, neutro, hierbas, lavanda, coco, aloe, floral=flores, marina, "
    # variedades
    "gas, burbujas, mineral, mesa, saborizada=saborizado, blanco=blanca, negro=negra, rojo=roja, rubia=rubio, verde, "
    "rosado, ipa, stout, lager, honey, girasol, maiz, oliva, soja, canola, mezcla, virgen, extra, "
    "largo, doble, parboil=parboiled, carnaroli, yamani, "
    "leudante, impalpable, mascabo, negra, fina, gruesa, entrefina, "
    "suave, intensa=intenso fuerte, palo, despalada, barbacua, compuesta, "
    "lomo, desmenuzado, trozos=trocitos, rodajas, cubeteado, perita, triturado, aceite, agua, "
    "clasico=clasica, original, tradicional, rellena=rellenas relleno, banadas=banada, "
    "triple, simple, maxi, ultra, xxg, xg, xxxg, p, m, g, rn, pants, "
    "cachorro=cachorros, adulto=adultos, senior, bebe, ninos=kids junior, hombre=men, mujer=women, "
    "caspa, rizos, seco, graso, tenido, blanqueador, sensible, antibacterial, matic, "
    "salado=salada, cocido=cocida, crudo=cruda, ferroviario, "
    # formas, usos y variantes que aparecieron al revisar los cambios a mano
    "cappuccino=capuchino capuccino cappucino, latte, cortado, mocaccino=moka, iced, "
    "white=whitening lw blanqueador blancura, anticaries=caries, sensitive=sens sensitiv sensodyne, encias, carbon, "
    "total, herbal, menthol=mentol, "
    "boldo, manzanilla, tilo, peperina, cedron, digestivo, ingles, earl, grey, mix, mate, "
    "piso=pisos, vidrio=vidrios, antigrasa, bano, cocina, multiuso=multi, amoniaco, inodoro, desinfectante=desinf desinfec, "
    "cucarachas=cucaracha, moscas=mosquitos mosquito mosca mmm, hormigas, rastreros, voladores, "
    "pancho=panchos, hamburguesa=hamburguesas, lactal=lacteado, arabe, miga, frances, flauta=flautita, ave, "
    "hojaldre, chips, glaze, reduccion, balsamico=balsamic, alcohol, vino, "
    "pomarola=pomar, portuguesa, filetto, pizza, bolognesa=bolognese, napolitana, "
    "granola, cereal=cereales, almendra=almendras almendr, base, firme, batido=bat, bebible, endulzado, "
    "avellana, mani, nuez, maracuya, trigo, amber=ambar, apa, porter, bock, golden, scotch, 0, "
    "modificada=modif, maternizada, infantil, "
    "griego, cheddar, azul, roquefort, helado, postre, aderezo, asado, bacon, isotonica=isotonico powerade gatorade, "
    "nocturnas=noche, diarios, tampones=tampon, tanga, alas, "
    "burrata, bocconcino=boconccino bocconccino, bufala, cremon=cremoso, pulgas=garrapatas, polillas=larvas larva, "
    "jardin, basilico=albahaca, tuco, filete, arrabiata, parmesana, mango, barista, snack=snacks, humedo=humeda"
)

# Donde hay muchas variedades, sin saber cual es no se ofrece nada.
PIDE_VARIEDAD = {
    categoria: frozenset(_grupos(texto).values())
    for categoria, texto in {
        "Te": "boldo, manzanilla, tilo, peperina, cedron, digestivo, ingles, earl, negro, verde, mate, hierbas, frutos",
        "Pan": "lactal, pancho, hamburguesa, salvado, integral, arabe, miga, frances, flauta, blanco",
    }.items()
}
# El talle de un pañal: sin saberlo no se ofrece otro.
TALLES = frozenset(_grupos("p, m, g, xg, xxg, xxxg, rn").values())
# Las capsulas sirven para una maquina y no para otra.
NUNCA = frozenset(_grupos("capsulas=capsula").values())
# Un limpiador sin decir de que es puede ser de pisos o de vidrios.
PLAGAS = frozenset(_grupos("cucarachas, moscas, hormigas, rastreros, voladores, pulgas, polillas").values())
SALSAS = frozenset(_grupos("pomarola, portuguesa, filetto, filete, pizza, bolognesa, napolitana, basilico, tuco, "
                           "arrabiata, parmesana").values())
SUPERFICIES = frozenset(_grupos("piso, vidrio, antigrasa, bano, cocina, multiuso, amoniaco, inodoro").values())
# En estas categorias sin sabor no se sabe que es: una cola no es una lima limon.
PIDE_SABOR = {"Gaseosas", "Jugos"}
SABORES = {CAMBIAN[p] for s in (
    "vainilla chocolate frutilla durazno naranja manzana limon lima pomelo anana banana pera uva multifruta "
    "tropical cola tonica citrus jengibre mandarina cereza frambuesa arandano frutos ciruela damasco"
).split() for p in mp.palabras(s)}


def firma(producto: dict) -> tuple[frozenset, frozenset] | None:
    """(que es, que lo cambia), o None si no se puede saber."""
    categoria = producto.get("categoria")
    tipos = TIPOS.get(categoria)
    if not tipos:
        return None
    # Las palabras de todas las cadenas: si una sola dice "light", es light.
    escritas = producto["_palabras"].split()
    que_es = frozenset(tipos[p] for p in escritas if p in tipos)
    # Una palabra que dice que es no cuenta otra vez como agregado.
    cambia = frozenset(CAMBIAN[p] for p in escritas if p in CAMBIAN and p not in tipos)
    if not que_es:
        # Las gaseosas y los jugos casi nunca lo dicen: alcanza con el sabor.
        if categoria not in PIDE_SABOR:
            return None
    if categoria in PIDE_SABOR and not cambia & SABORES:
        return None
    if categoria in PIDE_VARIEDAD and not cambia & PIDE_VARIEDAD[categoria]:
        return None
    if "limpiador" in que_es and not cambia & SUPERFICIES:
        return None
    if "insecticida" in que_es and not cambia & PLAGAS:
        return None
    if "salsa" in que_es and not cambia & SALSAS:
        return None
    if categoria == "Fideos" and que_es == {"fideo"}:
        return None  # sin la forma, un tallarin y un mostachol son "fideos"
    if cambia & NUNCA:
        return None
    if categoria == "Panales" and (not cambia & TALLES or (producto.get("cantidad_normalizada") or 0) < 2):
        return None
    return que_es, cambia


def _agrupar(indice: dict) -> dict:
    grupos: dict[tuple, list[dict]] = {}
    for producto in indice.values():
        tamano = producto.get("cantidad_normalizada")
        if not tamano or not producto.get("unidad_normalizada"):
            continue
        de = firma(producto)
        if de:
            grupos.setdefault((producto["categoria"], producto["unidad_normalizada"], de), []).append(producto)
    return grupos


_guardado: dict = {}


def _grupos_de(indice: dict) -> dict:
    """Se arma una vez por indice: recorre unos 50 mil productos."""
    guardado = _guardado.get("valor")
    if not guardado or guardado[0] is not indice:
        guardado = _guardado["valor"] = (indice, _agrupar(indice))
    return guardado[1]


def _precios(producto: dict, cadenas: set[str]) -> dict[str, float]:
    return {p["cadena"]: p["precio_mediano"] for p in producto["precios"]
            if p["precio_creible"] and p["cadena"] in cadenas}


def parecidos(indice: dict, ids: list[str], cadenas: list[str]) -> list[dict]:
    """Hasta 3 parecidos mas baratos por producto, con sus precios en `cadenas`."""
    pedidas, grupos, salida = set(cadenas), _grupos_de(indice), []
    for ident in dict.fromkeys(ids):
        original = indice.get(ident)
        tamano = original and original.get("cantidad_normalizada")
        de = firma(original) if tamano and original.get("unidad_normalizada") else None
        if not de:
            continue
        precios = _precios(original, pedidas)
        candidatos = []
        for otro in grupos.get((original["categoria"], original["unidad_normalizada"], de), []):
            if otro is original or abs(otro["cantidad_normalizada"] - tamano) > TAMANO_MAXIMO_DE_DIFERENCIA * tamano:
                continue
            suyos = _precios(otro, pedidas)
            # Cuanto mas baja donde mas baja: menor es mejor.
            razon = min((suyos[c] / precios[c] for c in suyos.keys() & precios.keys() if precios[c] > 0), default=1)
            if razon < 1:
                candidatos.append((razon, otro["id_producto"], otro, suyos))
        if not candidatos:
            continue
        candidatos.sort(key=lambda x: x[:2])
        salida.append({
            "id_producto": ident,
            "precios": precios,
            "parecidos": [
                {
                    "id_producto": otro["id_producto"],
                    "nombre": mp.nombre_para_mostrar(otro["descripcion"], otro["categoria"], otro["marca"]),
                    "marca": otro["marca"],
                    "categoria": otro["categoria"],
                    "precios": suyos,
                }
                for _, _, otro, suyos in candidatos[:MAXIMO_CANDIDATOS]
            ],
        })
    return salida
