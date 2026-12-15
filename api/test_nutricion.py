"""
Tests de precio y nutricion (openspec nutricion-por-peso), sin BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_nutricion -v
"""

import unittest
from unittest import mock

from fastapi.testclient import TestClient

import main
import nutricion


def producto(i, precios, cantidad=170, unidad="g", categoria="Conservas", farmacias=()):
    return str(i), {
        "id_producto": str(i),
        "descripcion": f"PRODUCTO {i}",
        "marca": None,
        "categoria": categoria,
        "cantidad_normalizada": cantidad,
        "unidad_normalizada": unidad,
        "precios": [
            {"cadena": c, "precio_mediano": v, "precio_creible": True, **({"farmacia": True} if c in farmacias else {})}
            for c, v in precios.items()
        ],
    }


def indice(*productos):
    return dict(productos)


def tabla(proteinas=25, kcal=None, hidratos=0, grasas=1, **extra):
    kcal = 4 * proteinas + 4 * hidratos + 9 * grasas if kcal is None else kcal
    return {"kcal": kcal, "proteinas": proteinas, "hidratos": hidratos, "grasas": grasas, **extra}


def datos(tablas):
    return nutricion.leer_datos({"fecha": "2026-12-15", "productos": {str(c): t for c, t in tablas.items()}})


class TestValidacion(unittest.TestCase):
    def test_una_leche_que_pasa(self):
        leche = {"kcal": 62, "proteinas": 3, "hidratos": 4.8, "grasas": 3}
        self.assertEqual(datos({"779": leche})["tablas"]["779"], leche)

    def test_una_tabla_que_no_cierra(self):
        self.assertFalse(nutricion.tabla_valida({"kcal": 50, "proteinas": 20, "hidratos": 60, "grasas": 10}))

    def test_un_nutriente_imposible_o_macros_que_suman_de_mas(self):
        self.assertFalse(nutricion.tabla_valida(tabla(proteinas=120)))
        self.assertFalse(nutricion.tabla_valida(tabla(azucares=-1)))
        self.assertFalse(nutricion.tabla_valida(tabla(proteinas=50, hidratos=50, grasas=10)))

    def test_el_margen_de_calorias(self):
        # 4 x 10 = 40 kcal esperadas: 54 esta a 14 kcal (pasa), 60 no.
        self.assertTrue(nutricion.tabla_valida(tabla(proteinas=10, grasas=0, kcal=54)))
        self.assertFalse(nutricion.tabla_valida(tabla(proteinas=10, grasas=0, kcal=60)))

    def test_sin_calorias_o_sin_proteinas_no_es_tabla(self):
        self.assertFalse(nutricion.tabla_valida({"kcal": 100}))
        self.assertFalse(nutricion.tabla_valida({"proteinas": 10}))


class TestLaFibraNoPierdeTablas(unittest.TestCase):
    """La fibra cuenta entre 0 y 2 kcal por gramo: ninguna tabla de nutricion.json
    que cerraba sin fibra puede dejar de cerrar (openspec frutas-y-verduras)."""

    @unittest.skipUnless(nutricion.RUTA_DATOS.exists(), "no esta nutricion.json")
    def test_ninguna_tabla_que_pasaba_sin_fibra_deja_de_pasar(self):
        import json

        productos = json.loads(nutricion.RUTA_DATOS.read_text(encoding="utf-8")).get("productos", {})
        perdidas = []
        for codigo, t in productos.items():
            sin_fibra = {k: v for k, v in t.items() if k != "fibra"}
            if nutricion.tabla_valida(sin_fibra) and not nutricion.tabla_valida(t):
                perdidas.append(codigo)
        self.assertEqual(perdidas, [])

    def test_el_salvado_del_usda_y_la_fibra_dentro_de_los_hidratos(self):
        salvado = {"kcal": 216, "proteinas": 15.6, "hidratos": 21.7, "grasas": 4.3, "fibra": 42.8}
        self.assertTrue(nutricion.tabla_valida(salvado))
        self.assertTrue(nutricion.tabla_valida({"kcal": 160, "proteinas": 0, "hidratos": 40, "grasas": 0, "fibra": 40}))

    def test_una_tabla_lejos_de_las_dos_cuentas_no_cierra(self):
        # 40 kcal sin fibra, 60 con fibra: 200 kcal esta lejos de las dos.
        self.assertFalse(nutricion.tabla_valida({"kcal": 200, "proteinas": 10, "hidratos": 0, "grasas": 0, "fibra": 10}))


class TestCasosVistosEnDatosReales(unittest.TestCase):
    def test_fibra_imposible_se_saca_y_el_resto_queda(self):
        poroto = {"kcal": 306, "proteinas": 20, "hidratos": 62, "grasas": 1.2, "fibra": 82}
        medallon = {"kcal": 119, "proteinas": 14.5, "hidratos": 15, "grasas": 0, "fibra": 58.8}
        t = datos({1: poroto, 2: medallon})["tablas"]
        self.assertEqual((t["1"]["proteinas"], "fibra" in t["1"], "fibra" in t["2"]), (20, False, False))

    def test_una_tabla_descartada_a_mano(self):
        codigo = next(iter(nutricion.TABLAS_DESCARTADAS))
        self.assertEqual(datos({codigo: tabla()})["tablas"], {})

    def test_un_precio_por_kilo_imposible_no_cotiza(self):
        # Seis kilos a $1.070 cuando el kilo de la categoria ronda $3.000.
        idx = indice(producto(1, {"Dia": 1070}, cantidad=6000), producto(2, {"Dia": 1500}, cantidad=500),
                     producto(3, {"Dia": 1600}, cantidad=500))
        d = datos({1: tabla(), 2: tabla()})
        self.assertEqual([f["id_producto"] for f in nutricion.ranking(idx, "proteina", datos=d)["filas"]], ["2"])
        self.assertIsNone(nutricion.del_producto(idx, "1", datos=d)["por_nutriente"])


class TestRanking(unittest.TestCase):
    def test_el_atun(self):
        r = nutricion.ranking(indice(producto(1, {"Dia": 1750, "Coto": 2100})), "proteina", datos=datos({1: tabla()}))
        (fila,) = r["filas"]
        self.assertEqual((fila["cadena"], fila["precio"], round(fila["precio_nutriente"]), fila["por_100"]),
                         ("Dia", 1750, 412, 25))
        self.assertEqual((r["comparados"], r["fecha"], r["umbrales"]["minimo_por_100"]), (1, "2026-12-15", 5))

    def test_el_codigo_cruza_con_y_sin_ceros_adelante(self):
        for en_sepa, en_off in (("0077", "77"), ("77", "0077")):
            r = nutricion.ranking(indice(producto(en_sepa, {"Dia": 100})), "proteina", datos=datos({en_off: tabla()}))
            self.assertEqual(r["comparados"], 1)

    def test_un_producto_que_no_esta_en_sepa_no_aparece(self):
        r = nutricion.ranking(indice(producto(1, {"Dia": 100})), "proteina", datos=datos({999: tabla()}))
        self.assertEqual((r["filas"], r["comparados"]), ([], 0))

    def test_orden_filtro_y_minimos(self):
        idx = indice(
            producto(1, {"Dia": 2000}),
            producto(2, {"Dia": 1000}),
            producto(3, {"Dia": 300}),  # 4 g de proteina: no llega al minimo
            producto(4, {"Dia": 1500}, categoria="Lácteos"),
        )
        d = datos({1: tabla(), 2: tabla(), 3: tabla(proteinas=4), 4: tabla()})
        r = nutricion.ranking(idx, "proteina", datos=d)
        self.assertEqual([f["id_producto"] for f in r["filas"]], ["2", "4", "1"])
        self.assertEqual(r["categorias"], ["Conservas", "Lácteos"])
        filtrado = nutricion.ranking(idx, "proteina", "Lácteos", datos=d)
        self.assertEqual(([f["id_producto"] for f in filtrado["filas"]], filtrado["comparados"]), (["4"], 1))
        # El selector sigue ofreciendo las otras categorias.
        self.assertEqual(filtrado["categorias"], ["Conservas", "Lácteos"])
        # Ya no hay ranking de calorias (openspec seccion-fitness).
        self.assertNotIn("kcal", nutricion.RANKINGS)

    def test_proteina_pide_que_aporte_el_20_por_ciento_de_las_calorias(self):
        idx = indice(
            producto(1, {"Dia": 500}),  # harina: 10 g y 340 kcal, el 12%
            producto(2, {"Dia": 900}),  # lentejas: 24 g y 352 kcal, el 27%
        )
        d = datos({1: tabla(proteinas=10, kcal=340, hidratos=70, grasas=1),
                   2: tabla(proteinas=24, kcal=352, hidratos=55, grasas=1)})
        r = nutricion.ranking(idx, "proteina", datos=d)
        self.assertEqual(([f["id_producto"] for f in r["filas"]], r["comparados"]), (["2"], 1))
        self.assertEqual(r["umbrales"]["minimo_de_calorias"], 0.2)
        # La proteina liviana pide lo mismo; la fibra no pide proporcion.
        self.assertEqual(nutricion.ranking(idx, "proteina_liviana", datos=d)["comparados"], 1)
        self.assertIsNone(nutricion.ranking(idx, "fibra", datos=d)["umbrales"]["minimo_de_calorias"])
        d_fibra = datos({1: tabla(proteinas=10, kcal=340, hidratos=70, grasas=1, fibra=8)})
        self.assertEqual(nutricion.ranking(idx, "fibra", datos=d_fibra)["comparados"], 1)

    def test_proteina_liviana_ordena_por_gramos_cada_100_kcal_sin_precio_por_nutriente(self):
        # Atun: 26 g y 116 kcal (22,4 cada 100 kcal), mas caro. Queso: 25 g y 360 kcal (6,9), mas barato.
        idx = indice(producto(1, {"Dia": 3000}), producto(2, {"Dia": 1000}))
        d = datos({1: tabla(proteinas=26, kcal=116, hidratos=0, grasas=1.3),
                   2: tabla(proteinas=25, kcal=360, hidratos=3, grasas=27)})
        r = nutricion.ranking(idx, "proteina_liviana", datos=d)
        self.assertEqual([f["id_producto"] for f in r["filas"]], ["1", "2"])
        self.assertEqual([f["por_100"] for f in r["filas"]], [22.4, 6.9])
        self.assertTrue(all(f["precio_nutriente"] is None for f in r["filas"]))
        self.assertIsNone(r["porcion"])

    def test_a_igual_precio_del_nutriente_va_el_mas_barato(self):
        idx = indice(producto(1, {"Dia": 2000}, cantidad=200), producto(2, {"Dia": 1000}, cantidad=100))
        r = nutricion.ranking(idx, "proteina", datos=datos({1: tabla(), 2: tabla()}))
        self.assertEqual([f["id_producto"] for f in r["filas"]], ["2", "1"])

    def test_hasta_20_filas(self):
        idx = indice(*[producto(i, {"Dia": 100 + i}) for i in range(1, 26)])
        r = nutricion.ranking(idx, "proteina", datos=datos({i: tabla() for i in range(1, 26)}))
        self.assertEqual((len(r["filas"]), r["comparados"]), (20, 25))

    def test_por_unidad_o_en_cero_no_tiene_precio(self):
        idx = indice(producto(1, {"Dia": 100}, cantidad=1, unidad="unidad"), producto(2, {"Dia": 100}))
        d = datos({1: tabla(), 2: tabla(fibra=0)})
        self.assertEqual(nutricion.ranking(idx, "proteina", datos=d)["comparados"], 1)
        self.assertEqual(nutricion.ranking(idx, "fibra", datos=d)["comparados"], 0)

    def test_farmacias_y_precios_no_creibles_no_cuentan(self):
        _, p = producto(1, {"Farmacity": 10, "Dia": 100, "Coto": 50}, farmacias=("Farmacity",))
        p["precios"][2]["precio_creible"] = False
        self.assertEqual(nutricion.precio_base(p, None), (100, "Dia"))

    def test_con_zona_solo_sus_cadenas(self):
        idx = indice(producto(1, {"Dia": 1750, "Coto": 2100}))
        d = datos({1: tabla()})
        self.assertEqual(nutricion.ranking(idx, "proteina", cadenas=["Coto"], datos=d)["filas"][0]["cadena"], "Coto")

    def test_zona_sin_cadenas_con_precio(self):
        r = nutricion.ranking(indice(producto(1, {"Dia": 100})), "proteina", cadenas=["Otra"], datos=datos({1: tabla()}))
        self.assertEqual(r["filas"], [])
        self.assertIn("Ninguna", r["motivo"])


YOGUR = {"cantidad": 1000, "categoria": "Yogur"}


class TestAlternativas(unittest.TestCase):
    def alternativas(self, productos, tablas, cadenas=None):
        return nutricion.del_producto(indice(*productos), "1", cadenas, datos(tablas))["alternativas"]

    def test_el_yogur_con_el_doble_de_proteina(self):
        (a,) = self.alternativas(
            [producto(1, {"Dia": 5000}, **YOGUR), producto(2, {"Dia": 4800}, **YOGUR)],
            {1: tabla(proteinas=3), 2: tabla(proteinas=6)},
        )
        self.assertEqual((a["tipo"], a["id_producto"], a["valor"], a["valor_actual"]), ("proteina", "2", 6, 3))

    def test_menos_azucar(self):
        (a,) = self.alternativas(
            [producto(1, {"Dia": 5000}, **YOGUR), producto(2, {"Dia": 5000}, **YOGUR)],
            {1: tabla(proteinas=3, hidratos=12, azucares=12), 2: tabla(proteinas=3, hidratos=6, azucares=6)},
        )
        self.assertEqual((a["tipo"], a["valor"]), ("azucar", 6))

    def test_sin_candidatos(self):
        productos = [
            producto(1, {"Dia": 5000}, **YOGUR),
            producto(2, {"Dia": 5100}, **YOGUR),  # mas caro el kilo
            producto(3, {"Dia": 100}, cantidad=1000, categoria="Queso"),
            producto(4, {"Dia": 100}, cantidad=1000, categoria="Yogur", unidad="cc"),
            producto(5, {"Dia": 100}, **YOGUR),  # apenas mas proteina
        ]
        tablas = {1: tabla(proteinas=8), 2: tabla(proteinas=20), 3: tabla(proteinas=20), 4: tabla(proteinas=20),
                  5: tabla(proteinas=9.9)}
        self.assertEqual(self.alternativas(productos, tablas), [])

    def test_gana_la_mayor_diferencia_y_a_igualdad_la_mas_barata(self):
        productos = [producto(1, {"Dia": 5000}, **YOGUR), producto(2, {"Dia": 4000}, **YOGUR),
                     producto(3, {"Dia": 3000}, **YOGUR), producto(4, {"Dia": 2000}, **YOGUR)]
        (a,) = self.alternativas(productos, {1: tabla(proteinas=3), 2: tabla(proteinas=10), 3: tabla(proteinas=10),
                                             4: tabla(proteinas=6)})
        self.assertEqual(a["id_producto"], "3")

    def test_con_las_mismas_cadenas(self):
        productos = [producto(1, {"Dia": 5000}, **YOGUR), producto(2, {"Coto": 4000}, **YOGUR)]
        tablas = {1: tabla(proteinas=3), 2: tabla(proteinas=6)}
        self.assertEqual(len(self.alternativas(productos, tablas)), 1)
        self.assertEqual(self.alternativas(productos, tablas, ["Dia"]), [])


class TestEndpoints(unittest.TestCase):
    def setUp(self):
        idx = indice(producto(1, {"Dia": 1750}), producto(2, {"Dia": 900}))
        for parche in (mock.patch.object(main, "_indice_mismo_producto", lambda: idx),
                       mock.patch.object(nutricion, "DATOS", datos({1: tabla()}))):
            parche.start()
            self.addCleanup(parche.stop)
        self.cliente = TestClient(main.api)

    def test_ranking(self):
        r = self.cliente.get("/nutricion/ranking", params={"nutriente": "proteina"}).json()
        self.assertEqual([f["id_producto"] for f in r["filas"]], ["1"])

    def test_nutriente_invalido(self):
        self.assertEqual(self.cliente.get("/nutricion/ranking?nutriente=sal").status_code, 422)

    def test_sin_calorias_baratas(self):
        self.assertEqual(self.cliente.get("/nutricion/ranking?nutriente=kcal").status_code, 422)
        self.assertEqual(self.cliente.get("/nutricion/ranking?nutriente=proteina_liviana").status_code, 200)

    def test_cadenas_desconocidas(self):
        r = self.cliente.get("/nutricion/ranking?cadenas=Otra").json()
        self.assertEqual(r["filas"], [])
        self.assertTrue(r["motivo"])

    def test_producto_con_y_sin_tabla(self):
        con = self.cliente.get("/nutricion/producto/1").json()
        self.assertEqual((con["cadena"], round(con["por_nutriente"]["proteina"]), con["por_nutriente"]["fibra"]), ("Dia", 412, None))
        sin = self.cliente.get("/nutricion/producto/2").json()
        self.assertEqual((sin["tabla"], sin["por_nutriente"], sin["alternativas"]), (None, None, []))

    def test_producto_que_no_existe(self):
        self.assertEqual(self.cliente.get("/nutricion/producto/999").status_code, 404)


if __name__ == "__main__":
    unittest.main()
