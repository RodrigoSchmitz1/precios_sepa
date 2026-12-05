"""Dictar la lista (openspec dictar-la-lista): frases habladas al interprete, sin BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_interpretar_dictado -v
"""
import unittest

from fastapi.testclient import TestClient

import main
from mismo_producto import armar_indice, frases_dictadas, interpretar, interpretar_renglon
from test_mismo_producto import producto as producto_de_yerba

def producto(*args, categoria="Varios", **kwargs):
    return [{**fila, "categoria": categoria} for fila in producto_de_yerba(*args, **kwargs)]

DOS = {"Coto": (1500, 40), "Dia": (1400, 90)}


def indice():
    filas = (
        producto("leche", DOS, descripcion="LECHE ENTERA LA SERENISIMA 1L", marca="LA SERENISIMA")
        + producto("fideos", DOS, descripcion="FIDEOS SPAGHETTI LUCCHETTI 500G", marca="LUCCHETTI")
        + producto("yerba", DOS, descripcion="PLAYADITO YERBA MATE SUAVE 1KG", marca="PLAYADITO")
        + producto("papel", DOS, descripcion="PAPEL HIGIENICO HIGIENOL 4 ROLLOS", marca="HIGIENOL")
        + producto("pan", DOS, descripcion="PAN LACTAL BIMBO 390G", marca="BIMBO")
        + producto("azucar", DOS, descripcion="AZUCAR LEDESMA 1KG", marca="LEDESMA")
        + producto("aceite", DOS, descripcion="ACEITE GIRASOL NATURA 1.5L", marca="NATURA")
        + producto("filtro", DOS, descripcion="FILTRO DE CAFE TELA", marca="FARY", categoria="Accesorios de cocina")
        + producto("cafe", DOS, descripcion="CAFE MOLIDO LA VIRGINIA 500G", marca="LA VIRGINIA", categoria="Café")
        + producto("te", DOS, descripcion="TE TARAGUI 50 SAQUITOS", marca="TARAGUI", categoria="Té")
        + producto("vinagre", DOS, descripcion="VINAGRE DE ALCOHOL MENOYO 1L", marca="MENOYO", categoria="Vinagre")
        + producto("sal", DOS, descripcion="SAL FINA CELUSAL 500G", marca="CELUSAL", categoria="Sal")
        + producto("almendras", DOS, descripcion="ALMENDRAS SAL Y VINAGRE", marca="BLUE", categoria="Snacks")
        + producto("rallado", DOS, descripcion="QUESO RALLADO LA PAULINA 40G", marca="LA PAULINA", categoria="Quesos")
        + producto("cremoso", DOS, descripcion="QUESO CREMOSO LA PAULINA", marca="LA PAULINA", categoria="Quesos")
    )
    return armar_indice(filas)


class TestFrases(unittest.TestCase):
    def setUp(self):
        self.indice = indice()

    def test_una_frase_sin_comas(self):
        items = frases_dictadas(self.indice, "dos leches un paquete de fideos yerba y papel higiénico")
        self.assertEqual(items, ["dos leches", "un paquete de fideos", "yerba", "papel higiénico"])

    def test_dos_palabras_que_van_juntas(self):
        self.assertEqual(frases_dictadas(self.indice, "papel higiénico pan lactal"), ["papel higiénico", "pan lactal"])

    def test_comas_y_puntos_del_telefono(self):
        self.assertEqual(frases_dictadas(self.indice, "Leche, fideos. Yerba"), ["Leche", "fideos", "Yerba"])

    def test_un_decimal_no_se_parte(self):
        self.assertEqual(frases_dictadas(self.indice, "aceite 1,5"), ["aceite 1,5"])

    def test_el_tamano_va_con_el_numero(self):
        self.assertEqual(frases_dictadas(self.indice, "un kilo de azúcar y pan lactal"), ["un kilo de azúcar", "pan lactal"])

    def test_lo_que_no_se_encuentra_queda_junto(self):
        self.assertEqual(frases_dictadas(self.indice, "yerba cosas raras"), ["yerba", "cosas raras"])

    def test_una_palabra_corta_tiene_que_estar_entera(self):
        self.assertEqual(frases_dictadas(self.indice, "café té"), ["café", "té"])

    def test_dos_categorias_enteras_se_separan(self):
        self.assertEqual(frases_dictadas(self.indice, "vinagre sal"), ["vinagre", "sal"])

    def test_una_palabra_repetida_empieza_otro(self):
        self.assertEqual(frases_dictadas(self.indice, "queso rallado queso cremoso"), ["queso rallado", "queso cremoso"])

    def test_tambien_separa(self):
        self.assertEqual(frases_dictadas(self.indice, "leche también yerba"), ["leche", "yerba"])


class TestRenglon(unittest.TestCase):
    def test_numeros_dichos(self):
        self.assertEqual(interpretar_renglon("dos leches"), ("leches", 2))
        self.assertEqual(interpretar_renglon("Tres yogures"), ("yogures", 3))

    def test_envases_afuera(self):
        self.assertEqual(interpretar_renglon("un paquete de fideos"), ("fideos", 1))
        self.assertEqual(interpretar_renglon("2 botellas de aceite"), ("aceite", 2))

    def test_lo_de_antes_sigue_igual(self):
        self.assertEqual(interpretar_renglon("una docena de huevos"), ("docena huevos", 1))
        self.assertEqual(interpretar_renglon("un kilo de azucar"), ("1 kilo azucar", 1))
        self.assertEqual(interpretar_renglon("uno"), ("uno", 1))


class TestInterpretar(unittest.TestCase):
    def test_dictado(self):
        r = interpretar(indice(), "dos leches un paquete de fideos y xzqw", [], dictado=True)
        self.assertEqual([(x["busqueda"], x["cantidad"]) for x in r], [("leches", 2), ("fideos", 1), ("xzqw", 1)])
        self.assertEqual([x["candidatos"][0]["id_producto"] if x["candidatos"] else None for x in r], ["leche", "fideos", None])

    def test_sin_dictado_no_se_parte_por_y(self):
        (r,) = interpretar(indice(), "dos leches y fideos", [])
        self.assertEqual(r["texto"], "dos leches y fideos")


class TestBasicoEnPlural(unittest.TestCase):
    def test_leches_es_el_basico_leche(self):
        basicos = [{"grupo": "Lácteos", "nombre": "Leche", "producto": {"id_producto": "leche", "descripcion": "LECHE"}}]
        for texto in ("leches", "dos leches", "yogures"):
            (r,) = interpretar(indice(), texto, basicos + [{"grupo": "Lácteos", "nombre": "Yogur", "producto": {"id_producto": "yogur", "descripcion": "YOGUR"}}])
            self.assertIn(r["candidatos"][0]["id_producto"], {"leche", "yogur"}, texto)


class TestEndpoint(unittest.TestCase):
    def setUp(self):
        self.original = main._indice_mismo_producto
        datos = indice()
        main._indice_mismo_producto = lambda: datos

    def tearDown(self):
        main._indice_mismo_producto = self.original

    def test_dictado_en_el_cuerpo(self):
        r = TestClient(main.app).post("/api/mismo-producto/interpretar", json={"texto": "leche y yerba", "dictado": True})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.json()), 2)


if __name__ == "__main__":
    unittest.main()
