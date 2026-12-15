"""Arma api/datos/platos.json con valores del USDA FoodData Central (dominio publico).

Cada fila de VALORES es fdcId,kcal,proteinas,hidratos_totales,azucares,grasas,
saturadas,fibra,sodio_mg cada 100 g de plato listo para comer, leida el
15-12-2026 de las exportaciones CSV de FoodData Central: SR Legacy (abril 2018)
y Survey/FNDDS (octubre 2024). Los pesos por unidad son los "portions" de las
mismas exportaciones; "1 porcion" es la porcion tipica del USDA para ese plato.

Los hidratos se guardan como disponibles (totales menos fibra), como en los
rotulos argentinos y en nutricion.json. Cada plato lleva una nota si el del USDA
no es igual al argentino (openspec foto-del-plato).

Controlado contra ARGENFOODS (UNLu, tablas por grupo del 12-09-2024), que solo
se usa para comparar porque su licencia no permite uso comercial. La UNLu tiene
sobre todo alimentos crudos y pocos cocidos: se compararon los 14 platos que
tienen un par (ver docs/DECISIONES.md). Dos se cambiaron por no coincidir
(galletitas y salchicha) y siete llevan nota con el valor de la UNLu.

Platos que el USDA no tiene y quedan afuera: milanesa al horno, tarta de
verdura, tortilla de papas, choripan, canelones, guiso de lentejas. Los platos
que no estan igual se anotan con una nota y la foto los estima aparte.

Uso: python orquestacion/scripts/armar_platos.py [salida]
"""
import json
import sys

salida = sys.argv[1] if len(sys.argv) > 1 else "api/datos/platos.json"

# fdcId,kcal,proteinas,hidratos_totales,azucares,grasas,saturadas,fibra,sodio_mg
VALORES = """173819,238,27.29,9.91,0.57,9.18,3.06,0.3,454
171475,260,24.84,8.99,0,13.2,3.52,0.3,275
2708357,157,5.76,30.68,0.56,0.92,0.175,1.8,232
2708831,106,3.69,19.88,2.94,1.2,0.173,1.8,202
2708838,125,5.86,19.15,2.44,2.58,0.74,1.6,199
168878,130,2.69,28.17,0.05,0.28,0.077,0.4,1
169704,123,2.74,25.58,0.24,0.97,0.26,1.6,4
2709496,114,2.15,17.6,2.13,4.07,2.146,1.2,210
2709458,198,1.93,18.5,1.25,13.1,1.763,1.6,141
2709406,131,2.37,20.07,1.12,4.87,0.666,2.1,156
2708711,333,12.09,27.45,2.1,19.2,6.915,1.6,459
2708713,309,12.57,27.45,2.1,16.46,5.634,1.6,460
2708615,266,11.39,33.33,3.58,9.69,4.465,2.3,540
2708722,135,2.44,17.2,0.99,6.33,3.42,1,279
2708760,185,10.3,19.89,0.21,6.97,2.946,0.7,284
2707425,115,8.97,20.01,1.79,0.38,0.053,7.9,233
2707416,163,8.81,27.26,4.77,2.58,0.267,7.6,238
2707154,143,12.4,0.96,0.2,9.96,3.2,0,129
2707158,192,11.56,0.9,0.19,15.81,3.854,0,228
2709822,24,1.07,4.58,1.9,0.2,0.035,1.5,39
2706932,288,17.51,20.68,3,14.38,5.495,0.7,355
2707610,272,10.75,51.88,4.62,2.42,0.529,2.2,602
2707599,293,10.36,54.07,5.87,3.94,0.902,2.5,495
2707678,406,8.2,45.8,11.26,21,11.659,2.6,300
2708374,58,1.12,12.47,0.25,0.28,0.035,0.6,71
2706965,213,14.08,22.43,2.77,7.46,3.323,1,716
2707060,296,10.85,23.73,3.92,17.37,6.742,0.8,681
2706592,107,8.76,6.29,1.57,5.07,1.927,1.3,307
2706593,132,9.76,10.81,0.92,5.23,1.96,1.1,299
2705955,192,26.25,0,0,8.8,2.287,0,336
2705968,176,29.62,0,0,5.45,1.008,0,353
2705823,230,26.95,0,0,12.99,5.307,0,367
2705847,206,29.08,0,0,9.72,3.799,0,372
2705867,195,26.97,0.01,0,9.17,3.176,0,351
2705869,219,25.54,7.2,0.62,9.18,2.678,0.4,385
2705854,261,25.55,0,0,16.82,6.455,0,381
2705855,272,25.45,0,0,18.18,6.95,0,383
2706225,208,23,0.01,0.01,12.39,2.995,0,307
2706241,126,18.98,0.01,0.01,5.04,1.292,0,351
2706226,223,20.73,7.79,0.14,11.67,2.822,0.3,340
2706227,269,16.05,11.72,0.2,17.23,2.829,0.5,399
2706363,90,17.19,1.15,0,1.28,0.33,0,248
2706828,194,10.07,2.89,2.07,15.84,2.52,0.4,418
2709532,157,1.96,16.18,4.95,9.4,1.437,1.3,329
2707201,182,11.61,0.9,0.22,14.64,5.957,0,263
2707134,40,3.44,4.04,1.1,1.14,0.268,0.8,249
2710113,27,0.84,5.08,1.33,0.45,0.064,1,243
2709149,53,3.84,6.21,0.81,1.4,0.323,0.7,248
2708304,282,7.41,35.32,7.05,12.07,3.007,2.1,508
2706981,189,12.03,26.51,3.2,3.68,0.862,1.2,624
2707034,218,9.86,18.33,3.16,11.76,1.954,1,429
2706953,194,13.87,25.76,2.9,3.64,1.061,1.2,645
2706993,222,15.08,23.09,2.62,7.48,2.253,1,769
2705802,343,11.03,28.09,4.51,20.78,9.999,1.2,822
2705418,78,3.82,5.57,4.09,4.48,2.32,0,42
2705426,106,3.34,14.43,10.31,3.86,1.997,0.2,41
2705419,63,5.25,7.04,7.04,1.55,1,0,70
2705385,61,3.27,4.63,4.81,3.2,1.86,0,38
2705386,50,3.36,4.9,4.89,1.9,1.11,0,39
2705722,296,23.7,4.44,1.81,20.4,11.7,0,699
2705728,412,29.87,8.36,0.36,28.75,16.35,0,1398
2705885,484,37.41,1.9,1.57,35.8,12.282,0,1757
2705880,167,20.94,0.49,0,8.43,2.81,0,1068
2706169,216,13.75,5.1,0,15.66,6.504,0,615
2710154,743,0.85,0.06,0.58,82.2,45.6,0,524
2705699,315,6.84,55.35,49.74,7.35,4.534,0,129
2705683,178,5.23,28.24,28.1,4.94,2.241,0,163
2705685,108,3.23,18.39,11.59,2.15,1.208,0.3,97
2705680,156,5.6,23.53,15.1,4.86,1.7,1,206
2705630,207,3.5,23.6,21.22,11,6.79,0.7,80
2705632,216,3.8,28.2,25.36,11,6.8,1.2,76
2707886,290,5.4,61,36.66,2.7,0.802,0.5,623
2707882,353,5,53.64,33.36,13.96,4.811,0.6,377
2708167,418,9.46,74.05,1.29,8.64,1.653,2.8,941
2707920,464,5.21,71,40.67,19.14,5.649,2.9,388
2707909,492,5.1,65.36,32.9,24.72,8.091,2,311
2707349,139,8.92,25.44,0.33,0.62,0.136,8.9,232
2707355,138,9.67,24.94,0.34,0.35,0.09,6.3,237
2708381,64,2.21,11.36,0.17,1.09,0.186,1.7,70
2708383,116,5.56,16.23,5.08,3.25,1.444,1.7,105
2708400,120,4.38,21.21,0.87,1.91,0.23,2.8,163
2708441,111,3.77,23.11,0.1,0.16,0.029,1.4,189
2708453,365,6.4,79.52,9.44,1.6,0.198,3.5,703
2707489,607,20.33,20.38,4.71,53.96,4.37,10.6,3
2707512,587,24.35,21.26,4.9,49.66,7.723,8.4,410"""

V = {}
for linea in VALORES.split("\n"):
    f = linea.split(",")
    kcal, prot, hc, azu, gra, sat, fib, sod = map(float, f[1:])
    V[f[0]] = {
        "kcal": kcal, "proteinas": prot, "hidratos": round(max(hc - fib, 0.0), 2), "azucares": azu,
        "grasas": gra, "saturadas": sat, "fibra": fib, "sodio": sod,
    }

G = "Platos"
# clave, nombre, fdc, unidades [(nombre, g)], nota
PLATOS = [
    ("milanesa-de-carne-frita", "Milanesa de carne, frita", "173819", [("1 porción", 85)],
     "Valor de la ternera (cuadril) empanada y frita en sartén; la milanesa de vaca es parecida."),
    ("milanesa-de-pollo-frita", "Milanesa de pollo, frita", "171475", [("1 porción", 85), ("1 pechuga sin hueso", 140)],
     "Valor de la pechuga con piel, rebozada y frita; sin la piel tiene menos grasa."),
    ("fideos-cocidos", "Fideos cocidos", "2708357", [("1 porción", 140)], None),
    ("fideos-con-salsa", "Fideos con salsa de tomate", "2708831", [("1 porción", 250)], "Receta casera, sin carne ni queso."),
    ("fideos-con-tuco-y-carne", "Fideos con tuco y carne", "2708838", [("1 porción", 250)], "Receta casera, con carne picada."),
    ("arroz-blanco-cocido", "Arroz blanco cocido", "168878", [("1 taza", 158)], "Cocido como el USDA (68% de agua). La UNLu mide 82 kcal en arroz hervido con más agua (79%): pesá el arroz ya cocido y escurrido."),
    ("arroz-integral-cocido", "Arroz integral cocido", "169704", [("1 taza", 202)], None),
    ("pure-de-papas", "Puré de papas", "2709496", [("1 porción", 125), ("1 taza", 250)], "Hecho con leche."),
    ("papas-fritas", "Papas fritas", "2709458", [("1 porción", 110), ("1 taza", 60)], "Papas fritas del USDA (198 kcal); la UNLu mide 162 kcal en papa frita en bastones, con menos grasa."),
    ("papas-al-horno", "Papas al horno", "2709406", [("1 porción", 170), ("1 papa mediana", 170)], "Asadas con aceite y con cáscara."),
    ("empanada-de-carne", "Empanada de carne", "2708711", [("1 empanada chica", 35), ("1 empanada", 130)],
     "Es la empanada de carne del USDA; la argentina puede variar con el relleno y si es frita o al horno."),
    ("empanada-de-pollo", "Empanada de pollo", "2708713", [("1 empanada chica", 35), ("1 empanada", 130)],
     "Es la empanada de pollo del USDA; la argentina puede variar con el relleno y si es frita o al horno."),
    ("pizza-de-muzzarella", "Pizza de muzzarella", "2708615", [("1 porción", 86), ("1 porción chica", 59)],
     "Pizza de queso de pizzería del USDA; la argentina suele ser más gruesa y con más queso."),
    ("noquis", "Ñoquis de papa", "2708722", [("1 porción", 188), ("1 ñoqui", 26)], "Sin salsa."),
    ("ravioles", "Ravioles", "2708760", [("1 porción", 160), ("1 raviol", 15)], "Sin salsa; el relleno cambia el valor."),
    ("lentejas-cocidas", "Lentejas cocidas", "2707425", [("1 taza", 180)], "Hervidas, sin grasa agregada."),
    ("garbanzos-cocidos", "Garbanzos cocidos", "2707416", [("1 taza", 180)], "Hervidos, sin grasa agregada. La UNLu mide 125 kcal: los deja con más agua (70%)."),
    ("huevo-duro", "Huevo duro", "2707154", [("1 huevo", 50)], None),
    ("huevo-frito", "Huevo frito", "2707158", [("1 huevo", 55)], "Frito con aceite."),
    ("ensalada-mixta", "Ensalada mixta", "2709822", [("1 porción", 94)], "Lechuga con tomate y zanahoria, sin aderezo."),
    ("hamburguesa", "Hamburguesa con pan", "2706932", [("1 hamburguesa", 145)], "Una carne mediana en pan blanco."),
    ("pan-frances", "Pan francés", "2707610", [("1 rebanada", 64), ("1 pancito", 82)], None),
    ("tostadas", "Tostadas", "2707599", [("1 rebanada", 25)], "Pan blanco tostado, sin nada encima."),
    ("medialuna", "Medialuna", "2707678", [("1 chica", 42), ("1 mediana", 57), ("1 grande", 73)],
     "Es el croissant del USDA; la medialuna de grasa es más magra, la de manteca se parece."),
    ("polenta", "Polenta", "2708374", [("1 taza", 240)], "Hervida, sin grasa agregada. La UNLu mide 68 kcal, algo más espesa."),
    ("sandwich-de-jamon-y-queso", "Sándwich de jamón y queso", "2706965", [("1 sándwich", 135), ("1 sándwich chico", 70)],
     "Pan blanco; el sándwich de miga lleva menos pan y manteca."),
    ("pancho", "Pancho", "2707060", [("1 pancho", 102)], "Salchicha de carne vacuna en pan blanco."),
    ("guiso-de-carne", "Guiso de carne con verduras", "2706592", [("1 porción", 255)], "Estofado de carne del USDA; el guiso argentino puede llevar más papa o fideos."),
    ("guiso-de-carne-con-fideos", "Guiso de carne con fideos", "2706593", [("1 porción", 255)], "Estofado de carne con pasta del USDA."),
    ("pollo-al-horno-con-piel", "Pollo al horno, con piel", "2705955", [("1 porción", 130)], "Pechuga al horno con piel; el pollo asado entero de la UNLu da 162 kcal, con menos grasa."),
    ("pollo-a-la-plancha", "Pollo a la plancha, sin piel", "2705968", [("1 porción", 120)], "Pechuga grillada sin salsa y sin piel."),
    ("bife-a-la-plancha", "Bife a la plancha", "2705823", [("1 porción", 160)], "Es el 'steak' del USDA sin precisar corte; grasa media."),
    ("asado-al-horno", "Carne asada al horno", "2705847", [("1 porción", 60)], "Es el 'roast beef' del USDA; el asado a la parrilla con hueso y grasa tiene más kcal."),
    ("chuleta-de-cerdo", "Chuleta de cerdo", "2705867", [("1 porción", 120)], "Con la grasa que se come."),
    ("chuleta-de-cerdo-rebozada", "Chuleta de cerdo rebozada", "2705869", [("1 porción", 120)], "Con el rebozado."),
    ("carne-picada-cocida", "Carne picada cocida", "2705854", [("1 porción", 85)], None),
    ("hamburguesa-casera", "Hamburguesa de carne (sin pan)", "2705855", [("1 porción", 85)], "Solo la carne cocida."),
    ("pescado-al-horno", "Pescado al horno", "2706225", [("1 porción", 90)], "Pescado sin especificar, al horno o a la plancha."),
    ("merluza-al-horno", "Merluza al horno", "2706241", [("1 porción", 140)], "Es el bacalao (cod) del USDA; la merluza es parecida y más magra."),
    ("pescado-rebozado-al-horno", "Pescado rebozado al horno", "2706226", [("1 porción", 90)], "Con rebozado, al horno."),
    ("pescado-frito", "Pescado frito", "2706227", [("1 porción", 90)], "Con rebozado, frito."),
    ("langostinos-hervidos", "Langostinos o camarones hervidos", "2706363", [("1 porción", 85)], None),
    ("ensalada-de-atun", "Ensalada de atún con mayonesa", "2706828", [("1 porción", 119)], "Con mayonesa común; con menos mayonesa tiene menos grasa."),
    ("ensalada-de-papa-y-huevo", "Ensalada de papa y huevo", "2709532", [("1 porción", 138)], "Con mayonesa."),
    ("huevo-revuelto", "Huevo revuelto u omelette", "2707201", [("1 porción", 110)], "Con manteca."),
    ("sopa-de-pollo", "Sopa de pollo", "2707134", [("1 porción", 245)], None),
    ("sopa-de-verduras", "Sopa de verduras", "2710113", [("1 porción", 245)], None),
    ("sopa-de-fideos", "Sopa de pollo con fideos", "2709149", [("1 porción", 245)], None),
    ("panqueques", "Panqueques", "2708304", [("1 porción", 100)], "Sin dulce de leche ni relleno; los argentinos suelen ser más finos."),
    ("sandwich-de-pavo", "Sándwich de pavo", "2706981", [("1 porción", 115)], "Pan blanco."),
    ("sandwich-de-atun", "Sándwich de atún", "2707034", [("1 porción", 180)], "Pan blanco, con mayonesa."),
    ("sandwich-de-carne", "Sándwich de carne asada", "2706953", [("1 porción", 115)], "Pan blanco, carne asada fría; un lomito completo lleva más."),
    ("sandwich-club", "Sándwich club", "2706993", [("1 porción", 130)], "Pan blanco."),
    ("tostado-de-jamon-y-queso", "Tostado de queso", "2705802", [("1 porción", 116)], "Es el sándwich de queso tostado del USDA, sin jamón."),
    ("yogur-entero", "Yogur natural entero", "2705418", [("1 porción", 170)], None),
    ("yogur-con-frutas", "Yogur con frutas", "2705426", [("1 porción", 170)], "Entero."),
    ("yogur-descremado", "Yogur natural descremado", "2705419", [("1 porción", 170)], None),
    ("leche-entera", "Leche entera", "2705385", [("1 porción", 244)], "Cada 100 g; una taza de leche pesa unos 245 g."),
    ("leche-parcialmente-descremada", "Leche parcialmente descremada", "2705386", [("1 porción", 244)], "Es la leche al 2% del USDA."),
    ("queso-mozzarella", "Queso muzzarella", "2705722", [("1 porción", 21)], None),
    ("queso-rallado", "Queso rallado (parmesano)", "2705728", [("1 porción", 6)], None),
    ("panceta", "Panceta cocida", "2705885", [("1 porción", 16)], None),
    ("jamon-cocido", "Jamón cocido", "2705880", [("1 porción", 60)], "Jamón enlatado del USDA (8 g de grasa); el jamón cocido de la UNLu tiene más grasa (14 g, 211 kcal)."),
    ("salchicha", "Salchicha (pancho, sin pan)", "2706169", [("1 porción", 57)], "Salchicha de bajo contenido graso del USDA: la viena argentina de la UNLu tiene 209 kcal; la salchicha común del USDA tiene 310."),
    ("manteca", "Manteca", "2710154", [("1 porción", 14)], None),
    ("dulce-de-leche", "Dulce de leche", "2705699", [("1 porción", 150)], None),
    ("flan", "Flan", "2705683", [("1 porción", 130)], "Sin dulce de leche ni crema."),
    ("arroz-con-leche", "Arroz con leche", "2705685", [("1 porción", 130)], None),
    ("budin-de-pan", "Budín de pan", "2705680", [("1 porción", 100)], None),
    ("helado-de-crema", "Helado de crema", "2705630", [("1 porción", 135)], None),
    ("helado-de-chocolate", "Helado de chocolate", "2705632", [("1 porción", 135)], None),
    ("bizcochuelo", "Bizcochuelo", "2707886", [("1 porción", 65)], None),
    ("torta", "Torta (cake)", "2707882", [("1 porción", 115)], "Es el 'pound cake' del USDA."),
    ("galletitas-de-agua", "Galletitas de agua o crackers", "2708167", [("1 porción", 18)], "Cracker salado (saltine) del USDA; muy parecido a la galletita de harina blanca de la UNLu (410 kcal)."),
    ("galletitas-rellenas", "Galletitas rellenas de chocolate", "2707920", [("1 porción", 42)], "Sándwich de chocolate; parecidas a las Oreo."),
    ("galletitas-de-chocolate", "Cookies con chips de chocolate", "2707909", [("1 porción", 60)], None),
    ("porotos", "Porotos cocidos", "2707349", [("1 porción", 90)], "Hervidos, sin grasa agregada, sin especificar el tipo."),
    ("porotos-blancos", "Porotos blancos cocidos", "2707355", [("1 porción", 90)], "Hervidos, sin grasa agregada."),
    ("avena-con-agua", "Avena cocida con agua", "2708381", [("1 porción", 240)], "Avena cocida con agua del USDA; la UNLu mide 86 kcal porque la deja menos aguada."),
    ("avena-con-leche", "Avena cocida con leche", "2708383", [("1 porción", 240)], None),
    ("quinoa-cocida", "Quinoa cocida", "2708400", [("1 porción", 170)], None),
    ("cuscus-cocido", "Cuscús cocido", "2708441", [("1 porción", 160)], None),
    ("copos-de-maiz", "Copos de maíz (cereal)", "2708453", [("1 porción", 30)], "Sin leche."),
    ("almendras", "Almendras", "2707489", [("1 porción", 28)], "Sin sal."),
    ("mani", "Maní", "2707512", [("1 porción", 28)], None),
]

ORDEN = ["kcal", "proteinas", "hidratos", "azucares", "grasas", "saturadas", "fibra", "sodio"]


def cierra(x):
    calc = 4 * x["proteinas"] + 4 * x["hidratos"] + 9 * x["grasas"] + 2 * x["fibra"]
    dif = abs(calc - x["kcal"])
    return dif <= 0.2 * x["kcal"] or dif <= 15


out = {
    "fecha": "2026-12-15",
    "fuente": "USDA FoodData Central (SR Legacy y Survey/FNDDS)",
    "licencia": "Dominio público (CC0 1.0)",
    "unidad": "cada 100 g de plato listo para comer; hidratos disponibles; sodio en mg",
    "alimentos": [],
}
malos = 0
for clave, nombre, fdc, unidades, nota in PLATOS:
    valores = {"fdc": int(fdc)}
    valores.update({k: round(V[fdc][k], 1) for k in ORDEN})
    valores["unidades"] = [{"nombre": n, "gramos": g} for n, g in unidades]
    plato = {"clave": clave, "nombre": nombre, "grupo": G, "valores": valores}
    if nota:
        plato["nota"] = nota
    if not cierra(valores):
        malos += 1
        print("NO CIERRA", clave)
    out["alimentos"].append(plato)

with open(salida, "w", encoding="utf-8", newline="\n") as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
    f.write("\n")
print(len(out["alimentos"]), "platos;", malos, "que no cierran")
