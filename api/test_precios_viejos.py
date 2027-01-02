"""
Los ultimos precios de un super que falta (openspec ultimo-precio-de-un-super-ausente).

    cd api && SIN_BIGQUERY=1 python -m unittest test_precios_viejos -v
"""

import copy
import os
import unittest
from datetime import date
from unittest import mock

os.environ.setdefault("SIN_BIGQUERY", "1")

from fastapi.testclient import TestClient

import main
import mapa_promos
import mismo_producto
import precios_viejos

HOY_DATOS = "2026-12-31"
ULTIMO_COTO = "2026-12-19"


def filas(id_producto, precios, descripcion):
    valores = list(precios.values())
    return [
        {"id_producto": id_producto, "descripcion": descripcion, "marca": "PLAYADITO", "categoria": "Yerba mate",
         "rubro": "Almacen", "cadena": cadena, "precio_mediano": precio, "precio_minimo": precio,
         "precio_maximo": precio, "sucursales": 10, "cadenas": len(precios), "empresas": len(precios),
         "precio_mas_bajo": min(valores), "precio_mas_alto": max(valores), "diferencia_pct": 5.0,
         "precio_creible": True, "fecha_datos": HOY_DATOS}
        for cadena, precio in precios.items()
    ]


INDICE = mismo_producto.armar_indice(filas("yerba", {"Dia": 4200.0, "Vea": 4500.0}, "YERBA PLAYADITO 500 G"))
AUSENTES = [{"cadena": "Coto", "ultimo_precio": date(2026, 12, 19), "fecha_datos": date(2026, 12, 31)}]


def vieja(id_producto, precio, descripcion, cadena="Coto", fecha=date(2026, 12, 19)):
    return {"cadena": cadena, "fecha_precio": fecha, "id_producto": id_producto, "descripcion": descripcion,
            "marca": "PLAYADITO", "textos_busqueda": descripcion.lower(), "categoria": "Yerba mate",
            "rubro": "Almacen", "precio_mediano": precio, "precio_minimo": precio, "precio_maximo": precio,
            "sucursales": 120, "cantidad_normalizada": 500, "unidad_normalizada": "g"}


def promo(id_producto, hasta, sucursales=("12-1",), precio=(1000.0, 800.0)):
    return {"cadena": "Coto", "fecha_precio": date(2026, 12, 19), "id_producto": id_producto,
            "precio_lista": precio[0], "precio_promo": precio[1], "descuento_pct": 20.0,
            "leyenda": "DEL 03/12/2026 AL 28/02/2027", "vigente_hasta": hasta, "requiere_compra_multiple": False,
            "nivel_evidencia": "sin_verificar", "sucursales": list(sucursales)}


# Coto vende la yerba mas barata que todos y ademas una que no vende nadie mas.
VIEJOS = precios_viejos.armar(
    [vieja("yerba", 4000.0, "YERBA PLAYADITO 500 G"), vieja("solo_coto", 3000.0, "YERBA COTO 500 G"),
     vieja("otra_vez", 1.0, "YERBA VIEJISIMA", fecha=date(2026, 11, 1))],
    [promo("solo_coto", date(2027, 1, 2)), promo("yerba", None),
     promo("yerba", date(2026, 12, 27), precio=(4000.0, 2000.0))],
)


def mapa():
    sucursal = {"cadena": "Coto", "nombre_sucursal": "Centro", "calle": "9 de Julio", "numero": "1",
                "barrio": None, "localidad": "Tandil", "provincia": "AR-B", "latitud": -37.32, "longitud": -59.13}
    return mapa_promos.armar_indice([{**sucursal, "sucursal": "12-1"}], [])


class Base(unittest.TestCase):
    def setUp(self):
        self.ausentes = AUSENTES
        self.hoy = "2027-01-01"
        mapa_ = mapa()
        for objetivo, valor in (
            ("_indice_mismo_producto", lambda: INDICE),
            ("_indice_mapa", lambda: mapa_),
            ("_cadenas_ausentes", lambda: self.ausentes),
            ("_cargar_precios_viejos", lambda: VIEJOS),
            ("_hoy_en_argentina", lambda: self.hoy),
        ):
            parche = mock.patch.object(main, objetivo, valor)
            parche.start()
            self.addCleanup(parche.stop)
        VIEJOS._vigentes = VIEJOS._solo = None
        self.cliente = TestClient(main.app)

    def lista(self, cadenas=("Coto", "Dia", "Vea")):
        return self.cliente.post("/api/mismo-producto/lista", json={
            "items": [{"id_producto": "yerba", "cantidad": 2}, {"id_producto": "solo_coto"}],
            "cadenas": list(cadenas)}).json()


class NoDeciden(Base):
    def test_todo_lo_que_compara_da_lo_mismo_con_y_sin_coto_cargado(self):
        antes = copy.deepcopy(INDICE)
        con = self.lista()
        self.ausentes = []
        sin = self.lista()
        for clave in ("cadenas", "combinando_cadenas", "zona", "no_encontrados"):
            self.assertEqual(con[clave], sin[clave], clave)
        self.assertEqual(con["zona"]["mas_barato"]["yerba"]["cadena"], "Dia")
        self.assertEqual(INDICE, antes)
        self.assertEqual(mismo_producto.cadenas_con_precio(INDICE), {"Dia", "Vea"})
        self.assertNotIn("solo_coto", INDICE)


class Lista(Base):
    def test_coto_va_aparte_con_su_total_y_su_fecha(self):
        r = self.lista()
        [coto] = r["viejos"]
        self.assertEqual((coto["cadena"], coto["fecha_precio"], coto["total"], coto["completa"]),
                         ("Coto", ULTIMO_COTO, 11000.0, True))
        self.assertEqual(r["productos"][0]["precios_viejos"][0]["precio_mediano"], 4000.0)
        self.assertNotIn("Coto", r["productos"][0]["precios"])
        [solo] = r["solo_viejos"]
        self.assertEqual((solo["id_producto"], solo["cantidad"]), ("solo_coto", 1))

    def test_una_zona_sin_coto_no_ve_nada_suyo(self):
        r = self.lista(cadenas=("Dia", "Vea"))
        self.assertNotIn("viejos", r)
        self.assertNotIn("solo_viejos", r)
        self.assertNotIn("precios_viejos", r["productos"][0])


class Busqueda(Base):
    def buscar(self, **params):
        return self.cliente.get("/api/mismo-producto/buscar", params={"q": "yerba", **params}).json()

    def test_encuentra_lo_que_solo_vende_coto_sin_llamarlo_el_mas_bajo(self):
        r = {p["id_producto"]: p for p in self.buscar(cadenas="Coto,Dia")}
        self.assertEqual(set(r), {"yerba", "solo_coto"})
        self.assertIsNone(r["solo_coto"]["precio_mas_bajo"])
        self.assertEqual(r["solo_coto"]["precios_viejos"][0]["fecha_precio"], ULTIMO_COTO)

    def test_sin_coto_en_la_zona_no_aparece(self):
        self.assertEqual([p["id_producto"] for p in self.buscar(cadenas="Dia")], ["yerba"])
        self.assertEqual([p["id_producto"] for p in self.buscar()], ["yerba"])

    def test_cuando_coto_vuelve_se_van_solos(self):
        self.ausentes = []
        r = self.buscar(cadenas="Coto,Dia")
        self.assertEqual([p["id_producto"] for p in r], ["yerba"])
        self.assertNotIn("precios_viejos", r[0])


class Detalle(Base):
    def test_suma_los_viejos_y_sirve_lo_que_solo_tiene_coto(self):
        yerba = self.cliente.get("/api/mismo-producto/yerba").json()
        self.assertEqual([p["cadena"] for p in yerba["precios"]], ["Dia", "Vea"])
        self.assertEqual(yerba["precios_viejos"][0]["cadena"], "Coto")
        solo = self.cliente.get("/api/mismo-producto/solo_coto").json()
        self.assertEqual(solo["precios"], [])
        self.assertEqual(solo["precios_viejos"][0]["precio_mediano"], 3000.0)
        self.assertEqual(self.cliente.get("/api/mismo-producto/otra_vez").status_code, 404)

    def test_el_aviso_dice_si_hay_precios(self):
        r = self.cliente.get("/api/datos/cadenas-de-otro-dia").json()
        self.assertEqual(r["ausentes"], [{"cadena": "Coto", "ultimo_precio": ULTIMO_COTO, "con_precios": True}])


class Pantalla(Base):
    def pedir(self, **extra):
        return self.cliente.post("/api/promos/ausente",
                                 json={"latitud": -37.32, "longitud": -59.13, "cadena": "coto", **extra})

    def test_la_oferta_vence_sola(self):
        self.hoy = "2027-01-02"
        r = self.pedir().json()
        self.assertEqual([o["id_producto"] for o in r["ofertas"]], ["solo_coto"])
        self.assertEqual([o["id_producto"] for o in r["a_precio_de_lista"]], ["yerba"])
        self.assertEqual(r["a_precio_de_lista"][0]["descuento_pct"], 0)
        self.hoy = "2027-01-03"
        r = self.pedir().json()
        self.assertEqual(r["ofertas"], [])
        self.assertEqual({o["id_producto"] for o in r["a_precio_de_lista"]}, {"yerba", "solo_coto"})

    def test_busca_en_todo_lo_suyo(self):
        r = self.pedir(busqueda="yerba").json()
        self.assertEqual([o["id_producto"] for o in r["resultados"]], ["solo_coto", "yerba"])

    def test_lejos_de_un_coto_o_si_no_falta_no_hay_pantalla(self):
        self.assertEqual(self.pedir(latitud=-34.6, longitud=-58.4).status_code, 404)
        self.ausentes = []
        self.assertEqual(self.pedir().status_code, 404)


class OrdenAPrecioDeLista(unittest.TestCase):
    """Lo primero que se ve de un super que falta son productos de todos los dias."""

    def setUp(self):
        def de(i, descripcion, categoria, cadenas):
            return [{**f, "categoria": categoria, "marca": "X"}
                    for f in filas(i, {c: 100.0 for c in cadenas}, descripcion)]

        tres = ("Dia", "Vea", "Jumbo")
        self.indice = mismo_producto.armar_indice(
            de("algodon", "ALGODON ESTRELLA 75 G", "Algodón", tres)
            + de("arroz", "ARROZ LARGO FINO 1 KG", "Arroz", ("Dia", "Vea"))
            + de("yerba", "YERBA PLAYADITO 1 KG", "Yerba mate", ("Dia", "Vea"))
            + de("leche_sin_coto", "LECHE ENTERA ALFA 1 LITRO", "Leche fluida", tres)
            + de("leche", "LECHE ENTERA BETA 1 LITRO", "Leche fluida", ("Dia", "Vea")))
        suyos = (("algodon", "ALGODON ESTRELLA 75 G"), ("arroz", "ARROZ LARGO FINO 1 KG"),
                 ("yerba", "YERBA PLAYADITO 1 KG"), ("leche", "LECHE ENTERA BETA 1 LITRO"))
        self.viejos = precios_viejos.armar([vieja(i, 100.0, d) for i, d in suyos], [])
        self.sucursales = [{"sucursal": "12-1", "distancia_km": 0.1}]

    def pantalla(self):
        return precios_viejos.pantalla_del_super(
            self.viejos, self.indice, self.sucursales, "Coto", "2027-01-01")

    def test_primero_los_basicos_que_el_super_vendia_y_despues_el_resto(self):
        ids = [o["id_producto"] for o in self.pantalla()["a_precio_de_lista"]]
        self.assertEqual(ids, ["leche", "yerba", "arroz", "algodon"])

    def test_da_lo_mismo_cada_vez_y_no_vuelve_a_buscar(self):
        primero = self.pantalla()
        with mock.patch.object(precios_viejos, "buscar", side_effect=AssertionError("busco de nuevo")):
            self.assertEqual(self.pantalla(), primero)


class OrdenDeLaBusqueda(unittest.TestCase):
    """Primero lo que es lo buscado, despues lo que solo lo nombra."""

    PRODUCTOS = (
        # id, descripcion, categoria, cadenas que lo venden hoy
        ("dulce", "DULCE DE LECHE ALFA 400 G", "Dulce de leche", ("Dia", "Vea", "Jumbo")),
        ("choco", "LECHE CHOCOLATADA ALFA 1 LITRO", "Leche chocolatada", ("Dia",)),
        ("leche", "LECHE ENTERA BETA 1 LITRO", "Leche fluida", ("Dia", "Vea")),
        ("jabon", "JABON PAN ALFA 150 G", "Jabón en pan", ("Dia", "Vea", "Jumbo")),
        ("pan", "PAN LACTAL BETA 400 G", "Pan lactal", ("Dia",)),
    )

    def setUp(self):
        self.indice = mismo_producto.armar_indice(
            [{**f, "categoria": categoria, "marca": "X"}
             for i, descripcion, categoria, cadenas in self.PRODUCTOS
             for f in filas(i, {c: 100.0 for c in cadenas}, descripcion)])
        self.viejos = precios_viejos.armar(
            [{**vieja(i, 100.0, descripcion), "categoria": categoria}
             for i, descripcion, categoria, _ in self.PRODUCTOS]
            + [{**vieja("solo_coto", 90.0, "LECHE DESCREMADA COTO 1 LITRO"), "categoria": "Leche fluida"}],
            [promo("dulce", date(2027, 1, 2))],
        )

    def buscar(self, texto):
        respuesta = precios_viejos.pantalla_del_super(
            self.viejos, self.indice, [{"sucursal": "12-1", "distancia_km": 0.1}], "Coto", "2027-01-01", None, texto)
        return [o["id_producto"] for o in respuesta["resultados"]]

    def test_la_leche_antes_que_el_dulce_aunque_este_en_oferta(self):
        ids = self.buscar("leche")
        # La que mas super venden, despues la que menos y la que solo tiene Coto.
        self.assertEqual(ids, ["leche", "choco", "solo_coto", "dulce"])

    def test_el_pan_antes_que_el_jabon_en_pan(self):
        self.assertEqual(self.buscar("pan"), ["pan", "jabon"])

    def test_si_se_busca_el_dulce_la_oferta_va_primera(self):
        self.assertEqual(self.buscar("dulce de leche"), ["dulce"])

    def test_lo_que_no_hay_no_trae_nada(self):
        self.assertEqual(self.buscar("xilofono"), [])


if __name__ == "__main__":
    unittest.main()
