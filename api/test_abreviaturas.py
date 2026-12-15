"""
Tests de las abreviaturas de SEPA (openspec abreviaturas-de-sepa), sin BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_abreviaturas -v

Usan un diccionario propio para no depender de que entra en el real; lo que el
real tiene que cumplir se prueba aparte, al final.
"""

import unittest
from unittest import mock

import mismo_producto
from compartir import nombre_legible, tarjeta_producto
from mapa_promos import armar_indice, buscar, promos_de_cadena
from mismo_producto import (
    armar_indice as armar_mismo_producto,
    buscar as buscar_producto,
    detalle,
    leer_diccionario,
    nombre_para_mostrar,
    palabras_de_producto,
)
from test_buscador import fila
from test_mapa_promos import SUCURSALES, promo

DICCIONARIO = leer_diccionario({
    "abreviaturas": {
        "hamb": {"completas": ["hamburguesa"], "mostrar": True},
        "merm": {"completas": ["mermelada"], "mostrar": True},
        "choc": {"completas": ["chocolate"], "mostrar": True},
        "jab": {"completas": ["jabon"], "mostrar": True},
        "desc": {"completas": ["descremado", "descartable"], "mostrar": False},
        "panal": {"completas": ["panales"], "mostrar": False},
        "gall": {"completas": ["galletitas"], "mostrar": True, "solo_en": ["Galletitas dulces"]},
    },
    "tildes": {"clasica": "clásica", "jabon": "jabón"},
})


class ConDiccionario(unittest.TestCase):
    def setUp(self):
        parche = mock.patch.object(mismo_producto, "DICCIONARIO", DICCIONARIO)
        parche.start()
        self.addCleanup(parche.stop)


class TestPalabras(ConDiccionario):
    def test_suma_la_palabra_entera(self):
        self.assertIn("amburguesa", palabras_de_producto("HAMB CLASICA"))  # la h es muda
        self.assertIn("amburguesa", palabras_de_producto("BIMBO p/hamb.brio"))

    def test_dos_lecturas_suman_las_dos(self):
        self.assertTrue({"descremado", "descartable"} <= palabras_de_producto("LECHE DESC 1L"))

    def test_solo_las_que_se_muestran(self):
        self.assertNotIn("descremado", palabras_de_producto("LECHE DESC 1L", solo_mostradas=True))

    def test_pan_no_es_panales(self):
        self.assertNotIn("panales", palabras_de_producto("PAN LACTAL"))


class TestNombre(ConDiccionario):
    def test_abreviatura_segura_con_sus_mayusculas(self):
        self.assertEqual(nombre_para_mostrar("HAMB CLASICA X12 SWIFT"), "HAMBURGUESA CLÁSICA X12 SWIFT")
        self.assertEqual(nombre_para_mostrar("Merm de durazno 390g"), "Mermelada de durazno 390g")

    def test_abreviatura_ambigua_queda(self):
        self.assertEqual(nombre_para_mostrar("LECHE DESC 1L"), "LECHE DESC 1L")

    def test_sin_diccionario_queda_como_esta(self):
        with mock.patch.object(mismo_producto, "DICCIONARIO", leer_diccionario({})):
            self.assertEqual(nombre_para_mostrar("HAMB CLASICA X12"), "HAMB CLASICA X12")

    def test_el_punto_de_la_abreviatura(self):
        self.assertEqual(nombre_para_mostrar("CHOC. KINDER X4"), "CHOCOLATE KINDER X4")
        self.assertEqual(nombre_para_mostrar("CHOC.KINDER"), "CHOCOLATE KINDER")
        self.assertEqual(nombre_para_mostrar("ALFAJOR CHOC."), "ALFAJOR CHOCOLATE")

    def test_una_palabra_pegada_a_un_numero_no_se_toca(self):
        self.assertEqual(nombre_para_mostrar("JAB3 X90"), "JAB3 X90")

    def test_no_toca_lo_que_ya_tiene_tilde_ni_vacios(self):
        self.assertEqual(nombre_para_mostrar("Jabón de tocador"), "Jabón de tocador")
        self.assertEqual(nombre_para_mostrar(""), "")
        self.assertIsNone(nombre_para_mostrar(None))


class TestMismoProducto(ConDiccionario):
    def setUp(self):
        super().setUp()
        self.indice = armar_mismo_producto(
            fila("swift", "HAMB CLASICA X12 SWIFT", "Congelados")
            + fila("pan", "PAN LACTAL 500G", "Pan")
        )

    def test_la_palabra_entera_encuentra_la_abreviada(self):
        for consulta in ("hamburguesa", "hamburguesas", "hambur", "hamb"):
            self.assertEqual([p["id_producto"] for p in buscar_producto(self.indice, consulta)], ["swift"], consulta)

    def test_la_abreviada_cuenta_como_dicha_en_el_nombre(self):
        # Se ve como "Hamburguesa", asi que no queda detras de la que solo la
        # nombra asi otra cadena.
        indice = armar_mismo_producto(
            fila("otra", "MEDALLON X4", "Congelados", textos="hamburguesa medallon")
            + fila("swift", "HAMB CLASICA X12 SWIFT", "Congelados")
        )
        self.assertEqual([p["id_producto"] for p in buscar_producto(indice, "hamburguesa")], ["swift", "otra"])

    def test_panales_no_trae_pan(self):
        self.assertEqual(buscar_producto(self.indice, "pañales"), [])

    def test_el_nombre_viaja_en_la_busqueda_y_el_detalle(self):
        esperado = "HAMBURGUESA CLÁSICA X12 SWIFT"
        self.assertEqual(buscar_producto(self.indice, "hamburguesa")[0]["nombre"], esperado)
        ficha = detalle(self.indice, "swift")
        self.assertEqual((ficha["nombre"], ficha["descripcion"]), (esperado, "HAMB CLASICA X12 SWIFT"))


class TestSegunLaCategoria(ConDiccionario):
    """"GALL" es galletitas en las galletitas y gallina en un caldo (auditoria
    del 14-12): algunas abreviaturas solo se muestran en sus categorias."""

    def test_se_muestra_en_su_categoria(self):
        self.assertEqual(nombre_para_mostrar("GALL CHOCOLINAS", "Galletitas dulces"), "GALLETITAS CHOCOLINAS")

    def test_en_otra_o_sin_categoria_queda_como_esta(self):
        for categoria in ("Otros condimentos", None):
            self.assertEqual(nombre_para_mostrar("CALDO KNORR GALL X 12", categoria), "CALDO KNORR GALL X 12")

    def test_no_cuenta_como_dicha_en_el_nombre(self):
        self.assertNotIn("galletitas", palabras_de_producto("CALDO GALL", True, "Otros condimentos"))

    def test_llega_a_las_dos_pantallas(self):
        indice = armar_mismo_producto(fila("caldo", "CALDO KNORR GALL X 12", "Otros condimentos"))
        self.assertEqual(detalle(indice, "caldo")["nombre"], "CALDO KNORR GALL X 12")
        de_promos = armar_indice(SUCURSALES, [
            {**promo("GALL CHOCOLINAS", 20.0, ["10-1"]), "categoria": "Galletitas dulces"},
        ])
        self.assertEqual(buscar(de_promos)[0][0]["nombre"], "GALLETITAS CHOCOLINAS")


class TestNoPisaLoQueNoEsAbreviatura(ConDiccionario):
    def test_la_marca_no_se_despliega(self):
        self.assertEqual(nombre_para_mostrar("Gomitas Choc mentol", marca="CHOC"), "Gomitas Choc mentol")
        de_promos = armar_indice(SUCURSALES, [{**promo("GOMITAS CHOC", 20.0, ["10-1"]), "marca": "CHOC"}])
        self.assertEqual(buscar(de_promos)[0][0]["nombre"], "GOMITAS CHOC")

    def test_un_pedazo_de_palabra_con_guion_tampoco(self):
        for descripcion in ("CHOC-ITOS 90G", "BON-CHOC 90G"):
            self.assertEqual(nombre_para_mostrar(descripcion), descripcion)

    def test_el_guion_suelto_no_frena(self):
        self.assertEqual(nombre_para_mostrar("ALFAJOR - CHOC"), "ALFAJOR - CHOCOLATE")


class TestLinkCompartido(ConDiccionario):
    def test_la_tarjeta_del_link_usa_el_mismo_nombre(self):
        indice = armar_mismo_producto(fila("swift", "HAMB CLASICA X12 SWIFT", "Congelados"))
        titulo, _ = tarjeta_producto(detalle(indice, "swift"))
        self.assertIn("Hamburguesa clásica x12 swift", titulo)

    def test_con_el_producto_como_lo_tiene_el_indice(self):
        # La API le pasa a la tarjeta el producto crudo, sin "nombre" armado.
        indice = armar_mismo_producto(fila("swift", "HAMB CLASICA X12 SWIFT", "Congelados"))
        titulo, _ = tarjeta_producto(indice["swift"])
        self.assertIn("Hamburguesa clásica x12 swift", titulo)

    def test_la_tilde_no_repite_la_marca(self):
        self.assertEqual(nombre_legible("LECHE SERENÍSIMA 1L", "SERENISIMA"), "Leche Serenísima 1l")
        self.assertEqual(nombre_legible("LECHE SERENÍSIMA 1L", "LA SERENISIMA"), "Leche Serenísima 1l")


class TestPromos(ConDiccionario):
    def setUp(self):
        super().setUp()
        otra_cadena = {**promo("HAMB PARRI 2UD", 30.0, ["10-1"]),
                       "textos_busqueda": "hamburguesa parrilleras union ganadera x 2 uni"}
        self.indice = armar_indice(SUCURSALES, [
            promo("HAMB CLASICA X12 SWIFT", 40.0, ["10-1"]),
            otra_cadena,
            promo("TAPA EMPANADA X12", 20.0, ["10-1"]),
            promo("PAN LACTAL", 10.0, ["10-1"]),
            promo("JAB TOCADOR 3X90", 15.0, ["15-1"]),
        ])

    def encontradas(self, consulta):
        return [f["descripcion"] for f in buscar(self.indice, busqueda=consulta)[0]]

    def test_hamburguesa(self):
        self.assertEqual(self.encontradas("hamburguesa"), ["HAMB CLASICA X12 SWIFT", "HAMB PARRI 2UD"])

    def test_lo_que_dice_otra_cadena(self):
        self.assertEqual(self.encontradas("union ganadera"), ["HAMB PARRI 2UD"])

    def test_pan_no_es_empanada(self):
        self.assertEqual(self.encontradas("pan"), ["PAN LACTAL"])

    def test_con_y_sin_tilde(self):
        self.assertEqual(self.encontradas("jabón"), ["JAB TOCADOR 3X90"])
        self.assertEqual(self.encontradas("jabon"), ["JAB TOCADOR 3X90"])

    def test_una_busqueda_sin_palabras_no_trae_todo(self):
        self.assertEqual(self.encontradas("%%"), [])

    def test_la_pagina_de_un_super_busca_igual(self):
        filas, _ = promos_de_cadena(self.indice, "Coto", busqueda="hamburguesa")
        self.assertEqual([f["nombre"] for f in filas],
                         ["HAMBURGUESA CLÁSICA X12 SWIFT", "HAMBURGUESA PARRI 2UD"])


@unittest.skipUnless(mismo_producto.RUTA_DICCIONARIO.exists(), "todavia no se reviso el diccionario")
class TestDiccionarioReal(unittest.TestCase):
    def test_entra_lo_revisado_y_no_las_palabras_de_verdad(self):
        abreviaturas = mismo_producto.DICCIONARIO["abreviaturas"]
        self.assertEqual(abreviaturas["hamb"], (("hamburguesa",), True))
        for palabra in ("pan", "gato", "sal", "con", "are"):
            self.assertNotIn(palabra, abreviaturas)

    def test_lo_que_tiene_dos_lecturas_no_se_muestra_fuera_de_su_categoria(self):
        for descripcion, categoria in (
            ("CAB RINGO 60W CC NEG", "Electro"),
            ("CALDO KNORR GALL X 12", "Otros condimentos"),
            ("SH BB EST CEL 9M", "Textil y calzado"),
            ("ALF SHAGGY 40X60", "Bazar y hogar"),
            ("DURACELL ALC AA 2 UN", "Electro"),
            ("ESQUEL COLGA MUJER", "Bazar y hogar"),
            ("desodorante ped CURITAS", "Higiene personal"),
            ("ENERG PILA AA 3MAS1", "Ferreteria"),
        ):
            with self.subTest(descripcion):
                nombre = nombre_para_mostrar(descripcion, categoria)
                self.assertEqual(nombre.lower(), descripcion.lower())


if __name__ == "__main__":
    unittest.main()
