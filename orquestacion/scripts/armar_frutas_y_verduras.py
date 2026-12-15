"""Arma api/datos/frutas_y_verduras.json con valores del USDA SR Legacy (dominio publico).

Cada fila de VALORES es fdcId,kcal,proteinas,hidratos_totales,azucares,grasas,
saturadas,fibra,sodio_mg cada 100 g de porcion comestible, leida el 15-12-2026
de https://fdc.nal.usda.gov/food-details/<fdcId>/nutrients. Los pesos por unidad
son los "portions" de la misma pagina (porcion comestible, sin cascara ni carozo).

Los hidratos se guardan como disponibles (totales menos fibra), como en los
rotulos argentinos y en nutricion.json. Controlado contra ARGENFOODS (UNLu), que
no se copia porque su licencia no permite uso comercial (openspec
frutas-y-verduras).

El desperdicio sale de SR28 ASCII (ver DESPERDICIO).

Uso: python orquestacion/scripts/armar_frutas_y_verduras.py [salida]
"""
import json
import sys

salida = sys.argv[1] if len(sys.argv) > 1 else "api/datos/frutas_y_verduras.json"

VALORES = """173944,89,1.09,22.8,12.2,0.33,0.112,2.6,1
171688,52,0.26,13.8,10.4,0.17,0.028,2.4,1
169097,47,0.94,11.8,9.35,0.12,0.015,2.4,0
169105,53,0.81,13.3,10.6,0.31,0.039,1.8,2
167746,29,1.1,9.32,2.5,0.3,0.039,2.8,2
169118,57,0.36,15.2,9.75,0.14,0.022,3.1,1
169928,39,0.91,9.54,8.39,0.25,0.019,1.5,0
167762,32,0.67,7.68,4.89,0.3,0.015,2,1
174683,69,0.72,18.1,15.5,0.16,0.054,0.9,2
168153,61,1.14,14.7,8.99,0.52,0.029,3,3
169124,50,0.54,13.1,9.85,0.12,0.009,1.4,1
167765,30,0.61,7.55,6.2,0.15,0.016,0.4,1
169092,34,0.84,8.16,7.86,0.19,0.051,0.9,16
169949,46,0.7,11.4,9.92,0.28,0.017,1.4,0
171705,160,2,8.53,0.66,14.7,2.13,6.7,7
174673,42,0.77,10.7,6.89,0.14,0.021,1.6,0
171697,48,1.4,11.1,9.24,0.39,0.027,2,1
171719,63,1.06,16,12.8,0.2,0.038,2.1,0
171711,57,0.74,14.5,9.96,0.33,0.028,2.4,1
169910,60,0.82,15,13.7,0.38,0.092,1.6,1
170026,77,2.05,17.5,0.82,0.09,0.025,2.1,6
170438,87,1.87,20.1,0.91,0.1,0.026,1.8,4
168482,86,1.57,20.1,4.18,0.05,0.018,3,55
168484,76,1.37,17.7,5.74,0.14,0.031,2.5,27
170457,18,0.88,3.89,2.63,0.2,0.028,1.2,5
170000,40,1.1,9.34,4.24,0.1,0.042,1.7,4
170393,41,0.93,9.58,4.74,0.24,0.032,2.8,69
170394,35,0.76,8.22,3.45,0.18,0.03,3,58
169249,15,1.36,2.87,0.78,0.15,0.02,1.3,28
169295,45,1,11.7,2.2,0.1,0.021,2,4
169296,40,0.9,10.5,1.97,0.09,0.019,3.2,4
168448,26,1,6.5,2.76,0.1,0.052,0.5,1
168449,20,0.72,4.9,2.08,0.07,0.037,1.1,1
169291,17,1.21,3.11,2.5,0.32,0.084,1,8
169991,19,1.8,3.74,1.1,0.2,0.03,1.6,213
170401,20,1.88,4.13,1.1,0.08,0.012,2.1,179
168462,23,2.86,3.63,0.42,0.39,0.063,2.2,79
168463,23,2.97,3.75,0.43,0.26,0.043,2.4,70
170108,26,0.99,6.03,4.2,0.3,0.059,2.1,4
170427,20,0.86,4.64,2.4,0.17,0.058,1.7,3
169228,25,0.98,5.88,3.53,0.18,0.034,3,2
169998,86,3.27,18.7,6.26,1.35,0.325,2,15
169999,96,3.41,21,4.54,1.5,0.197,2.4,1
170379,34,2.82,6.64,1.7,0.37,0.114,2.6,33
169967,35,2.38,7.18,1.39,0.41,0.079,3.3,41
169986,25,1.92,4.97,1.91,0.28,0.13,2,30
169975,25,1.28,5.8,3.2,0.1,0.034,2.5,18
168409,15,0.65,3.63,1.67,0.11,0.037,0.5,2
169145,43,1.61,9.56,6.76,0.17,0.027,2.8,78
169146,44,1.68,9.96,7.96,0.18,0.028,2,77
169230,149,6.36,33.1,1,0.5,0.089,2.1,17
169246,61,1.5,14.2,3.9,0.3,0.04,1.8,20
169988,14,0.69,2.97,1.34,0.17,0.042,1.6,80
169961,31,1.83,6.97,3.26,0.22,0.05,2.7,6
170419,81,5.42,14.4,5.67,0.4,0.071,5.7,5
169251,22,3.09,3.26,1.98,0.34,0.05,1,5
169387,25,2.58,3.65,2.05,0.66,0.086,1.6,27
170005,32,1.83,7.34,2.33,0.19,0.032,2.6,16"""

V = {}
for linea in VALORES.split():
    f = linea.split(",")
    kcal, prot, hc, azu, gra, sat, fib, sod = map(float, f[1:])
    V[f[0]] = {
        "kcal": kcal, "proteinas": prot, "hidratos": max(hc - fib, 0.0), "azucares": azu,
        "grasas": gra, "saturadas": sat, "fibra": fib, "sodio": sod,
    }

F, VE = "Frutas", "Verduras"
# clave, nombre, grupo, crudo, cocido, como, unidades crudo [(nombre, g)], unidades cocido, nota
ALIMENTOS = [
    ("banana", "Banana", F, "173944", None, None, [("1 mediana", 118), ("1 chica", 101), ("1 grande", 136)], [], None),
    ("manzana", "Manzana", F, "171688", None, None, [("1 mediana", 182), ("1 chica", 149), ("1 grande", 223)], [], None),
    ("naranja", "Naranja", F, "169097", None, None, [("1 mediana", 131), ("1 chica", 96), ("1 grande", 184)], [], None),
    ("mandarina", "Mandarina", F, "169105", None, None, [("1 mediana", 88), ("1 chica", 76), ("1 grande", 120)], [], None),
    ("limon", "Limón (pulpa y jugo)", F, "167746", None, None, [("1 limón", 84)], [], None),
    ("pera", "Pera", F, "169118", None, None, [("1 mediana", 178), ("1 chica", 148), ("1 grande", 230)], [], None),
    ("durazno", "Durazno", F, "169928", None, None, [("1 mediano", 150), ("1 chico", 130), ("1 grande", 175)], [], None),
    ("frutilla", "Frutilla", F, "167762", None, None, [("1 mediana", 12), ("1 grande", 18)], [], None),
    ("uva", "Uva", F, "174683", None, None, [], [], None),
    ("kiwi", "Kiwi", F, "168153", None, None, [("1 kiwi", 69)], [], None),
    ("anana", "Ananá", F, "169124", None, None, [("1 rodaja", 84)], [], None),
    ("sandia", "Sandía", F, "167765", None, None, [("1 tajada", 286)], [], None),
    ("melon", "Melón", F, "169092", None, None, [("1 tajada", 69)], [], None),
    ("ciruela", "Ciruela", F, "169949", None, None, [("1 ciruela", 66)], [], None),
    ("palta", "Palta", F, "171705", None, None, [("1 palta", 201)], [],
     "La grasa varía mucho con la variedad: la Hass tiene más."),
    ("pomelo", "Pomelo rosado", F, "174673", None, None, [], [], None),
    ("damasco", "Damasco", F, "171697", None, None, [("1 damasco", 35)], [], None),
    ("cereza", "Cereza", F, "171719", None, None, [("1 cereza", 8)], [], None),
    ("arandanos", "Arándanos", F, "171711", None, None, [], [], None),
    ("mango", "Mango", F, "169910", None, None, [("1 mango", 336)], [], None),
    ("papa", "Papa", VE, "170026", "170438", "hervida", [("1 mediana", 213), ("1 chica", 170), ("1 grande", 369)], [("1 papa", 136)], None),
    ("batata", "Batata", VE, "168482", "168484", "hervida", [("1 batata", 130)], [("1 mediana", 151)], None),
    ("tomate", "Tomate", VE, "170457", None, None, [("1 mediano", 123), ("1 grande", 182), ("1 cherry", 17)], [], None),
    ("cebolla", "Cebolla", VE, "170000", None, None, [("1 mediana", 110), ("1 grande", 150)], [], None),
    ("zanahoria", "Zanahoria", VE, "170393", "170394", "hervida", [("1 mediana", 61), ("1 chica", 50)], [("1 zanahoria", 46)], None),
    ("lechuga", "Lechuga", VE, "169249", None, None, [("1 planta", 360), ("1 hoja grande", 24)], [], None),
    ("zapallo-anco", "Zapallo anco", VE, "169295", "169296", "al horno", [], [], None),
    ("zapallo", "Zapallo", VE, "168448", "168449", "hervido", [], [], None),
    ("zapallito", "Zapallito", VE, "169291", None, None, [("1 mediano", 196), ("1 chico", 118)], [],
     "Valor del zucchini; el zapallito redondo es parecido."),
    ("acelga", "Acelga", VE, "169991", "170401", "hervida", [("1 hoja", 48)], [], None),
    ("espinaca", "Espinaca", VE, "168462", "168463", "hervida", [("1 atado", 340)], [], None),
    ("morron-rojo", "Morrón rojo", VE, "170108", None, None, [("1 mediano", 119), ("1 grande", 164)], [], None),
    ("morron-verde", "Morrón verde", VE, "170427", None, None, [("1 mediano", 119), ("1 chico", 74)], [], None),
    ("berenjena", "Berenjena", VE, "169228", None, None, [], [], None),
    ("choclo", "Choclo (granos)", VE, "169998", "169999", "hervido", [("1 choclo mediano", 102)], [("1 choclo mediano", 103)], None),
    ("brocoli", "Brócoli", VE, "170379", "169967", "hervido", [("1 tallo", 151)], [("1 tallo", 180)], None),
    ("coliflor", "Coliflor", VE, "169986", None, None, [("1 chica", 265), ("1 mediana", 588)], [], None),
    ("repollo", "Repollo", VE, "169975", None, None, [("1 mediano", 908)], [], None),
    ("pepino", "Pepino", VE, "168409", None, None, [("1 pepino", 301)], [], None),
    ("remolacha", "Remolacha", VE, "169145", "169146", "hervida", [("1 remolacha", 82)], [], None),
    ("ajo", "Ajo", VE, "169230", None, None, [("1 diente", 3)], [], None),
    ("puerro", "Puerro", VE, "169246", None, None, [("1 puerro", 89)], [], None),
    ("apio", "Apio", VE, "169988", None, None, [("1 rama", 40)], [], None),
    ("chaucha", "Chaucha", VE, "169961", None, None, [], [], None),
    ("arvejas", "Arvejas frescas", VE, "170419", None, None, [], [], None),
    ("champinon", "Champiñón", VE, "169251", None, None, [("1 mediano", 18)], [], None),
    ("rucula", "Rúcula", VE, "169387", None, None, [], [], None),
    ("cebolla-de-verdeo", "Cebolla de verdeo", VE, "170005", None, None, [("1 planta", 15)], [], None),
]

# Desperdicio (refuse) de cada alimento crudo, tal como se compra: porcentaje
# del peso que no se come. Es el campo Refuse de FOOD_DES.txt en SR28 ASCII
# (sr28asc.zip, ars.usda.gov, dominio publico), leido el 15-12-2026. La
# exportacion CSV de SR Legacy de FoodData Central no lo trae.
DESPERDICIO = {
    "banana": (36, "cáscara"),
    "manzana": (10, "corazón y cabo"),
    "naranja": (27, "cáscara y semillas"),
    "mandarina": (26, "cáscara y semillas"),
    "limon": (47, "cáscara y semillas"),
    "pera": (10, "corazón, cabo y semillas"),
    "durazno": (4, "carozo"),
    "frutilla": (6, "cabito y hojas"),
    "uva": (4, "escobajo"),
    "kiwi": (24, "cáscara"),
    "anana": (49, "cáscara, corona y centro"),
    "sandia": (48, "cáscara y semillas"),
    "melon": (49, "cáscara y semillas"),
    "ciruela": (6, "carozo"),
    "palta": (26, "carozo y cáscara"),
    "pomelo": (49, "cáscara, semillas y membranas"),
    "damasco": (7, "carozo"),
    "cereza": (8, "carozo y cabo"),
    "arandanos": (5, "cabitos y frutos feos"),
    "mango": (29, "carozo y cáscara"),
    "papa": (25, "cáscara y recortes"),
    "batata": (28, "cáscara y recortes"),
    "tomate": (9, "centro y cabo"),
    "cebolla": (10, "puntas y cáscara"),
    "zanahoria": (11, "puntas y raspado"),
    "lechuga": (36, "hojas de afuera y troncho"),
    "zapallo-anco": (16, "semillas y cáscara"),
    "zapallo": (30, "semillas, cáscara y cabo"),
    "zapallito": (5, "puntas"),
    "acelga": (8, "tallos duros y hojas feas"),
    "espinaca": (28, "tallos y raíces"),
    "morron-rojo": (18, "cabo, semillas y centro"),
    "morron-verde": (18, "cabo, semillas y centro"),
    "berenjena": (19, "puntas, cáscara y recortes"),
    "choclo": (64, "chala, barba y marlo"),
    "brocoli": (39, "hojas y tallo duro"),
    "coliflor": (61, "hojas, troncho y recortes"),
    "repollo": (20, "hojas de afuera y troncho"),
    "pepino": (3, "puntas"),
    "remolacha": (33, "cáscara y hojas"),
    "ajo": (13, "cáscara y base"),
    "puerro": (56, "hojas de arriba, raíz y cáscara"),
    "apio": (11, "raíces y recortes"),
    "chaucha": (12, "puntas e hilos"),
    "arvejas": (62, "vainas"),
    "champinon": (3, "recortes"),
    "rucula": (40, "raíces y tallos"),
    "cebolla-de-verdeo": (4, "raíces"),
}

ORDEN = ["kcal", "proteinas", "hidratos", "azucares", "grasas", "saturadas", "fibra", "sodio"]


def estado(fdc, unidades, como=None):
    e = {"fdc": int(fdc)}
    if como:
        e["como"] = como
    e.update({k: round(V[fdc][k], 1) for k in ORDEN})
    if unidades:
        e["unidades"] = [{"nombre": n, "gramos": g} for n, g in unidades]
    return e


def cierra(x):
    calc = 4 * x["proteinas"] + 4 * x["hidratos"] + 9 * x["grasas"] + 2 * x["fibra"]
    dif = abs(calc - x["kcal"])
    return dif <= 0.2 * x["kcal"] or dif <= 15


out = {
    "fecha": "2026-12-15",
    "fuente": "USDA FoodData Central, SR Legacy; desperdicio de SR28",
    "licencia": "Dominio público (CC0 1.0)",
    "unidad": "cada 100 g de porción comestible; hidratos disponibles; sodio en mg",
    "alimentos": [],
}
malos = 0
for clave, nombre, grupo, cr, co, como, u_cr, u_co, nota in ALIMENTOS:
    a = {"clave": clave, "nombre": nombre, "grupo": grupo, "crudo": estado(cr, u_cr)}
    if co:
        a["cocido"] = estado(co, u_co, como)
    pct, que = DESPERDICIO[clave]
    a["desperdicio"] = {"porcentaje": pct, "que": que}
    if nota:
        a["nota"] = nota
    for est in ("crudo", "cocido"):
        if est in a and not cierra(a[est]):
            malos += 1
            print("NO CIERRA", clave, est)
    out["alimentos"].append(a)

with open(salida, "w", encoding="utf-8", newline="\n") as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
    f.write("\n")
print(len(out["alimentos"]), "alimentos;", malos, "que no cierran")
