"""La regla de marca y la lista (openspec comunidad-con-marcas-reales). Sin BigQuery."""

import os
import unittest

os.environ.setdefault("SIN_BIGQUERY", "1")

import marcas  # noqa: E402


def producto(codigo, marca, cadenas=5, rubro="Almacen", categoria="Fideos"):
    return {"id_producto": codigo, "marca": marca, "cadenas": cadenas, "rubro": rubro, "categoria": categoria}


def indice(*productos):
    return {p["id_producto"]: p for p in productos}


def dos(marca, desde, **campos):
    return [producto(f"{desde}{n}", marca, **campos) for n in (1, 2)]


class TestRegla(unittest.TestCase):
    def test_la_misma_marca_con_un_espacio_de_mas(self):
        self.assertEqual(marcas.id_de_marca("LAY S"), "lays")
        self.assertEqual(marcas.id_de_marca("LAYS"), "lays")
        self.assertEqual(marcas.id_de_marca("HELLMANN S"), marcas.id_de_marca("Hellmann's"))
        self.assertEqual(marcas.id_de_marca("LA SERENISIMA"), "laserenisima")

    def test_lo_que_no_es_una_marca(self):
        for texto in ("NO APLICA MARCA", "ELABORACION PROPIA", "Pr. Varios Supermerc.", "317", "Sin marca", None):
            self.assertIsNone(marcas.id_de_marca(texto), texto)

    def test_las_lineas_de_una_cadena_van_juntas(self):
        for texto in ("CARREFOUR CLASSIC", "Carrefour", "CARNES CARREFOUR", "CARREFOUR EL MERCADO"):
            self.assertEqual(marcas.id_de_marca(texto), "carrefour", texto)
        self.assertEqual(marcas.id_de_marca("HG HOME"), "changomas")

    def test_una_excepcion_no_se_une(self):
        self.assertEqual(marcas.id_de_marca("BULL DOG"), "bulldog")
        self.assertNotEqual(marcas.id_de_marca("BULLDOG"), "bulldog")

    def test_el_nombre(self):
        self.assertEqual(marcas.nombre_de_marca("lays", "LAYS"), "Lay's")
        self.assertEqual(marcas.nombre_de_marca("sinnombre", "VILLA DE LA SIERRA"), "Villa de la Sierra")
        self.assertEqual(marcas.nombre_de_marca("siena", "SIENA SA (PLASUTIL)"), "Siena")

    def test_las_uniones_conocidas(self):
        casos = {"JOHNSON BABY": "johnsonsbaby", "BODEGA NORTON": "norton", "MOLINO CAÑUELAS S.A.C.I.F.I.A.": "canuelas",
                 "NOT CHICKEN": "notco", "NIVEA MEN": "nivea"}
        for escrita, esperada in casos.items():
            self.assertEqual(marcas.id_de_marca(escrita), esperada, escrita)

    def test_el_archivo_es_coherente(self):
        datos = marcas.DATOS
        for destino in list(datos["uniones"].values()) + list(datos["excepciones"].values()) + datos["pared"]:
            self.assertRegex(destino, marcas.ID_VALIDO)
            self.assertNotIn(destino, datos["uniones"], f"{destino} se une a su vez con otra")


class TestLista(unittest.TestCase):
    def test_hacen_falta_dos_productos_y_tres_cadenas(self):
        lista = marcas.armar(indice(
            *dos("ALFA", "1"), producto("21", "BETA"), *dos("GAMA", "3", cadenas=2)))
        self.assertEqual(list(lista), ["alfa"])

    def test_rubro_y_producto_principal(self):
        lista = marcas.armar(indice(
            producto("11", "Alfa", cadenas=3, rubro="Higiene"), producto("12", "Alfa", cadenas=9, rubro="Higiene"),
            producto("13", "Alfa", cadenas=4), *dos("Beta", "2", rubro="No alimentario")))
        self.assertEqual((lista["alfa"]["rubro"], lista["alfa"]["producto"]), ("Perfumería", "12"))
        self.assertIsNone(lista["beta"]["rubro"])
        sin = marcas.armar(indice(producto("11", "Alfa", cadenas=3), producto("12", "Alfa", cadenas=9)), lambda c: c == "12")
        self.assertEqual(sin["alfa"]["producto"], "11")

    def test_las_16_de_la_pared_estan_en_la_lista(self):
        # Cada una escrita como llega en SEPA tiene que dar el id que pide la pared.
        escritas = ["PLAYADITO", "COCA COLA", "LUCCHETTI", "POETT", "OREO", "QUILMES", "COCINERO", "MILKAUT", "PEDIGREE",
                    "FANTA", "HELLMANNS", "REXONA", "LA SERENISIMA", "LAYS", "SEDAL", "ARCOR"]
        productos = [p for i, m in enumerate(escritas) for p in dos(m, f"{i + 10}")]
        lista = marcas.armar(indice(*productos))
        self.assertEqual(len(marcas.DATOS["pared"]), 16)
        self.assertEqual([p for p in marcas.DATOS["pared"] if p not in lista], [])

    def test_alcohol_y_formula_infantil_no_se_piden(self):
        lista = marcas.armar(indice(
            *dos("Quilmes", "1", categoria="Cerveza", rubro="Bebidas"),
            *dos("Norton", "2", categoria="Vinos y licores", rubro="Bebidas"),
            *dos("Nutrilon", "3", categoria="Alimentos para bebe", rubro="Bebes"),
            *dos("Arcor", "4")))
        self.assertEqual({k: m["pedible"] for k, m in lista.items()},
                         {"quilmes": False, "norton": False, "nutrilon": False, "arcor": True})



class ElMismoNombreDeDosEmpresas(unittest.TestCase):
    def test_el_codigo_separa(self):
        self.assertEqual(marcas.id_de_marca("CHACABUCO", "7799037000001"), "chacabuco")
        self.assertEqual(marcas.id_de_marca("CHACABUCO", "7791843000001"), "chacabucovinos")
        self.assertEqual(marcas.id_de_marca("TOPLINE", "7796725000001"), "toplinepinturas")
        self.assertEqual(marcas.id_de_marca("SANCOR", "7798181000001"), "sancorbebe")
        self.assertEqual(marcas.id_de_marca("SANCOR BEBE", "7798181000001"), "sancorbebe")
        self.assertEqual(marcas.id_de_marca("SANCOR"), "sancor")

    def test_las_lineas_propias_van_con_su_cadena(self):
        self.assertEqual(marcas.id_de_marca("BULNEZ"), "carrefour")
        self.assertEqual(marcas.id_de_marca("MAXIMA MP"), "jumbo")

if __name__ == "__main__":
    unittest.main()
