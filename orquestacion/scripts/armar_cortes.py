"""Arma api/datos/cortes.json con valores del USDA SR Legacy (dominio publico).

Cada fila es fdcId,kcal,proteinas,grasas,saturadas,hidratos,sodio_mg,hierro_mg
cada 100 g, leida de https://fdc.nal.usda.gov/food-details/<fdcId>/nutrients
el 15-12-2026. Controlado contra ARGENFOODS (UNLu), que no se copia porque su
licencia no permite uso comercial (openspec registro-de-comidas).

El hueso sale de SR28 ASCII (ver HUESO).

Uso: python orquestacion/scripts/armar_cortes.py [salida]
"""
import json
import sys

salida = sys.argv[1] if len(sys.argv) > 1 else "api/datos/cortes.json"
CAMPOS = ["kcal", "proteinas", "grasas", "saturadas", "hidratos", "sodio", "hierro"]
LEIDOS = """171077,120,22.5,2.62,0.563,0,45,0.37
171477,165,31,3.57,1.01,0,74,1.04
171474,172,20.8,9.25,2.66,0,63,0.74
171075,197,29.8,7.78,2.19,0,71,1.07
173627,121,19.7,4.12,1.1,0,95,0.81
172388,179,24.8,8.15,2.31,0,106,1.13
172385,221,16.5,16.6,4.52,0.25,81,0.68
173625,232,23.3,14.7,4.11,0,102,1.08
173614,116,19.4,3.71,0.949,0,114,0.76
172376,155,24.2,5.7,1.5,0,128,1.14
172373,161,18.1,9.2,2.46,0.11,106,0.71
173612,191,23.4,10.2,2.74,0,123,1.11
173619,120,19.2,4.22,1.05,0,96,0.78
172380,174,24.2,7.8,2.11,0,99,1.08
172378,214,16.4,16,4.37,0.17,84,0.69
173617,184,24,8.99,2.45,0,98,1.09
172390,191,17.5,12.8,3.54,0,84,0.46
173630,254,23.8,16.9,4.98,0,98,0.84
171447,215,18.6,15.1,4.31,0,70,0.9
171450,239,27.3,13.6,3.79,0,82,1.26
171052,119,21.4,3.08,0.79,0,77,0.89
171054,190,28.9,7.41,2.04,0,86,1.21
171752,151,22.8,6.67,2.91,0,46,1.73
170640,202,30.9,7.7,3.04,0,54,3.02
173995,154,29.5,3.98,1.56,0,65,1.78
168741,162,29.7,3.85,1.5,0,76,3.25
173364,166,28,5.17,1.72,0,60,3.12
172121,160,29.2,3.91,1.27,0,52,2.98
169554,183,27.8,7.15,2.95,0,58,1.68
172157,233,30.1,12.5,4.31,0,61,2.34
173401,248,26.3,15.9,7.23,0,58,2.28
168631,207,29.2,9.12,3.67,0,57,3.23
171786,177,28.4,6.14,2.64,0,67,2.89
170825,287,25.8,20.4,9.14,0,71,2.76
169441,128,21.8,3.85,1.28,0,63,2.32
169442,201,33.7,6.36,2.29,0,64,3.86
174036,254,17.2,20,7.58,0,66,1.94
171799,272,27,17.4,6.55,0,91,2.78
171796,215,18.6,15,5.72,0,66,2.09
174034,256,27.7,15.3,5.81,0,89,2.93
171790,137,21.4,5,2.18,0,66,2.38
174028,193,29.2,7.58,3.3,0,85,3.23
173990,142,22,6.02,2.09,0,42,2.47
173986,120,23.3,2.95,1.2,0,50,1.37
173981,120,23.5,2.85,1.08,0,54,2.34
172130,129,22.2,3.83,1.4,0,62,2.91
172120,123,22,3.24,1.22,0,57,2.38
173404,208,20.1,14.1,6.29,0,52,1.72
169564,145,21.2,6.06,2.51,0,54,1.54
172160,174,20.9,10.1,4.01,0,65,1.73
169559,157,20.6,7.68,2.82,0,53,1.51
170819,127,21.7,4.44,1.9,0,70,2.56
170828,227,17.9,17.3,7.74,0,85,2.15"""

V = {}
for linea in LEIDOS.split():
    f = linea.split(",")
    V[f[0]] = dict(zip(CAMPOS, map(float, f[1:])))
SIN_GRASA = "Sin la grasa de afuera: con la grasa tiene bastante más."
CORTES = [  # clave, nombre, grupo, crudo, cocido, como, nota
    ("pollo-pechuga-sin-piel", "Pechuga sin piel (suprema)", "Pollo", "171077", "171477", "al horno", None),
    ("pollo-pechuga-con-piel", "Pechuga con piel", "Pollo", "171474", "171075", "al horno", None),
    ("pollo-muslo-sin-piel", "Muslo sin piel", "Pollo", "173627", "172388", "al horno", None),
    ("pollo-muslo-con-piel", "Muslo con piel", "Pollo", "172385", "173625", "al horno", None),
    ("pollo-pata-sin-piel", "Pata sin piel", "Pollo", "173614", "172376", "al horno", None),
    ("pollo-pata-con-piel", "Pata con piel", "Pollo", "172373", "173612", "al horno", None),
    ("pollo-pata-muslo-sin-piel", "Pata muslo sin piel", "Pollo", "173619", "172380", "al horno", None),
    ("pollo-pata-muslo-con-piel", "Pata muslo con piel", "Pollo", "172378", "173617", "al horno", None),
    ("pollo-alitas", "Alitas con piel", "Pollo", "172390", "173630", "al horno", None),
    ("pollo-entero-con-piel", "Pollo entero con piel", "Pollo", "171447", "171450", "al horno", None),
    ("pollo-entero-sin-piel", "Pollo entero sin piel", "Pollo", "171052", "171054", "al horno", None),
    ("vaca-lomo", "Lomo", "Carne vacuna", "173990", "170640", "a la parrilla", None),
    ("vaca-peceto", "Peceto", "Carne vacuna", "173986", "173995", "a la parrilla", None),
    ("vaca-nalga", "Nalga", "Carne vacuna", "173981", "168741", "a la parrilla", None),
    ("vaca-cuadrada", "Cuadrada", "Carne vacuna", "172130", "173364", "a la parrilla", None),
    ("vaca-bola-de-lomo", "Bola de lomo", "Carne vacuna", "172120", "172121", "a la parrilla", None),
    ("vaca-bife-de-chorizo", "Bife de chorizo (bife angosto)", "Carne vacuna", "171752", "168631", "a la parrilla", SIN_GRASA),
    ("vaca-ojo-de-bife", "Ojo de bife", "Carne vacuna", "173404", "173401", "a la parrilla", None),
    ("vaca-vacio", "Vacío", "Carne vacuna", "169564", "169554", "a la parrilla", SIN_GRASA),
    ("vaca-entrana", "Entraña", "Carne vacuna", "172160", "172157", "a la parrilla", None),
    ("vaca-colita-de-cuadril", "Colita de cuadril", "Carne vacuna", "169559", None, None, None),
    ("vaca-paleta", "Paleta", "Carne vacuna", "170819", "171786", "a la parrilla", None),
    ("vaca-asado-de-tira", "Asado de tira (aproximado)", "Carne vacuna", "170828", "170825", "a la olla",
     "Aproximado con costilla sin hueso: el asado varía mucho en grasa."),
    ("vaca-osobuco", "Osobuco", "Carne vacuna", "169441", "169442", "hervido", "Solo la carne, sin hueso."),
    ("vaca-picada-comun", "Carne picada común (20% de grasa)", "Carne vacuna", "174036", "171799", "a la sartén", None),
    ("vaca-picada-especial", "Carne picada especial (15% de grasa)", "Carne vacuna", "171796", "174034", "a la sartén", None),
    ("vaca-picada-magra", "Carne picada magra (5% de grasa)", "Carne vacuna", "171790", "174028", "a la sartén", None),
]


# Parte del peso que se compra que es hueso (%), de la columna Refuse de
# FOOD_DES.txt en SR28 ASCII (sr28asc.zip, ars.usda.gov, dominio publico). Solo
# el hueso, sin piel ni grasa. El muslo no tiene dato (SR28 da 0): no esta.
HUESO = {
    "pollo-pata-sin-piel": 33,  # NDB 05071 (05066 dice 66: repite el 33)
    "pollo-pata-con-piel": 33,  # NDB 05071
    "pollo-pata-muslo-sin-piel": 27,  # NDB 05080
    "pollo-pata-muslo-con-piel": 27,  # NDB 05075
    "pollo-alitas": 38,  # NDB 05100, hueso y tejido conectivo
    "pollo-entero-con-piel": 32,  # NDB 05006
    "pollo-entero-sin-piel": 32,  # NDB 05011
    "vaca-osobuco": 34,  # NDB 13227 (el Refuse total, 40, suma 6 de grasa)
    "vaca-asado-de-tira": 27,  # NDB 13147, costilla con hueso
}


ORDEN = ["kcal", "proteinas", "hidratos", "azucares", "grasas", "saturadas", "fibra", "sodio", "hierro"]


def redondear(v):
    # Mismas claves que nutricion.json (sodio en mg) mas hierro en mg; la carne no tiene azucar ni fibra.
    v = {**v, "azucares": 0.0, "fibra": 0.0}
    return {k: round(v[k], 1) for k in ORDEN}


def cierra(x):
    calc = 4 * x["proteinas"] + 4 * x["hidratos"] + 9 * x["grasas"]
    dif = abs(calc - x["kcal"])
    return dif <= 0.2 * x["kcal"] or dif <= 15


out = {
    "fecha": "2026-12-15",
    "fuente": "USDA FoodData Central, SR Legacy",
    "licencia": "Dominio público (CC0 1.0)",
    "unidad": "cada 100 g de porción comestible; sodio y hierro en mg",
    "cortes": [],
}
malos = 0
for clave, nombre, grupo, cr, co, como, nota in CORTES:
    e = {"clave": clave, "nombre": nombre, "grupo": grupo, "crudo": {"fdc": int(cr), **redondear(V[cr])}}
    if co:
        e["cocido"] = {"fdc": int(co), "como": como, **redondear(V[co])}
    if nota:
        e["nota"] = nota
    if clave in HUESO:
        e["hueso"] = HUESO[clave]
    for est in ("crudo", "cocido"):
        if est in e and not cierra(e[est]):
            malos += 1
            print("NO CIERRA", clave, est)
    out["cortes"].append(e)

with open(salida, "w", encoding="utf-8", newline="\n") as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
    f.write("\n")
print(len(out["cortes"]), "cortes;", malos, "que no cierran")
