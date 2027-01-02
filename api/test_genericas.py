"""Las fotos genericas propias (openspec fotos-sin-fallas)."""

import unittest
from unittest import mock

from fastapi.testclient import TestClient

import fotos
import genericas
import main

# (descripcion, categoria, rubro, imagen que le corresponde)
CASOS = [
    ("ZANAHORIA X KG (T)", "Verduras", None, "zanahoria"),
    ("CEBOLLA X KG", "Verduras", None, "cebolla"),
    ("CEBOLLA EN ESCAMAS X 50 GRS", "Otros condimentos", None, None),
    ("CEBOLLA DE VERDEO X ATADO", "Verduras", None, "cebolla-de-verdeo"),
    ("PAPA X KG", "Papa y tuberculos", None, "papa"),
    ("BATATA X KG", "Papa y tuberculos", None, "batata"),
    ("PURE DE PAPA", "Verduras", None, None),
    ("NARANJA DE JUGO X KG", "Frutas", None, "naranja"),
    ("JUGO DE NARANJA", "Jugos", None, None),
    ("BANANA X KG", None, "Verduleria y frutas", "banana"),
    ("ZAPALLO ANCO X KG", "Verduras", None, "zapallo-anco"),
    ("VACIO AL VACIO", "Carne vacuna", None, "vacio"),
    ("NALGA AL VACIO", "Carne vacuna", None, "nalga"),
    ("BIFE DE CHORIZO AL VACIO", "Carne vacuna", None, None),
    ("MILANESA DE NALGA X KG", "Carne vacuna", None, "milanesas"),
    ("MILANESA DE POLLO X KG", "Carne vacuna", None, None),
    ("UVA NEGRA X KG", "Frutas", None, None),
    ("ACHURAS X KG", "Achuras y menudencias", None, None),
]

ZANAHORIA = "2509467000007"
LECHUGA = "7793583503374"
ACHURAS = "2509275000008"
MISMO = ("_cargar_indice_mismo_producto", (), ())
MAPA = ("_cargar_indice_mapa", (), ())


class Mapa:
    def __init__(self, productos=()):
        self.por_producto = {p[0]: [i] for i, p in enumerate(productos)}
        self.descripcion = [p[1] for p in productos]
        self.categoria = [p[2] for p in productos]
        self.rubro = [None for _ in productos]


def producto(descripcion, categoria):
    return {"descripcion": descripcion, "categoria": categoria}


class Reglas(unittest.TestCase):
    def test_elegir(self):
        for descripcion, categoria, rubro, clave in CASOS:
            with self.subTest(descripcion):
                self.assertEqual(genericas.elegir(descripcion, categoria, rubro), clave)

    def test_empate_entre_dos_imagenes_no_va_ninguna(self):
        self.assertIsNone(genericas.elegir("PAPA Y BATATA X KG", "Verduras"))

    def test_cada_regla_tiene_sus_dos_imagenes_livianas_y_su_origen(self):
        self.assertEqual(len(genericas.REGLAS), 62)
        for regla in genericas.REGLAS:
            self.assertTrue(regla["origen"] and regla["licencia"])
            for lado, tope in ((fotos.LADO_MINIATURA, 10), (fotos.LADO_MEDIANA, 40)):
                contenido = genericas.imagen(regla["clave"], lado)
                self.assertEqual(fotos.tipo_de_imagen(contenido), "image/webp")
                self.assertLessEqual(len(contenido), tope * 1024, regla["clave"])


class Endpoint(unittest.TestCase):
    """Sin red: cualquier pedido a un catalogo queda anotado y no encuentra nada."""

    def setUp(self):
        self.pedidos = []

        def fuente(codigo, leer, lado):
            self.pedidos.append(codigo)
            return fotos.SIN_FOTO

        fotos.vaciar_cache_para_tests()
        self.addCleanup(fotos.vaciar_cache_para_tests)
        for objeto, nombre, valor in ((fotos, "FUENTES", (fuente,)), (main, "_cache", {})):
            parche = mock.patch.object(objeto, nombre, valor)
            parche.start()
            self.addCleanup(parche.stop)
        self.cliente = TestClient(main.app)

    def cargar(self, mismo=None, mapa=None):
        if mismo is not None:
            main._cache[MISMO] = (0, mismo)
        if mapa is not None:
            main._cache[MAPA] = (0, mapa)

    def test_lo_que_se_pesa_recibe_la_generica_sin_consultar_catalogos(self):
        self.cargar(mismo={ZANAHORIA: producto("ZANAHORIA X KG (T)", "Verduras")})
        for lado in (fotos.LADO_MINIATURA, fotos.LADO_MEDIANA):
            r = self.cliente.get(f"/api/fotos/{ZANAHORIA}?lado={lado}")
            self.assertEqual((r.status_code, r.headers["content-type"]), (200, "image/webp"))
            self.assertEqual(r.content, genericas.imagen("zanahoria", lado))
        self.assertEqual(self.pedidos, [])

    def test_un_envasado_sin_foto_de_catalogo_usa_la_generica(self):
        self.cargar(mismo={}, mapa=Mapa([(LECHUGA, "LECHUGA CRIOLLA", "Verduras")]))
        r = self.cliente.get(f"/api/fotos/{LECHUGA}")
        self.assertEqual(r.content, genericas.imagen("lechuga", fotos.LADO_MINIATURA))
        self.assertEqual(self.pedidos, [LECHUGA])

    def test_sin_generica_segura_responde_404(self):
        self.cargar(mismo={ACHURAS: producto("ACHURAS X KG", "Achuras y menudencias")}, mapa=Mapa())
        self.assertEqual(self.cliente.get(f"/api/fotos/{ACHURAS}").status_code, 404)
        self.assertEqual(self.cliente.get("/api/fotos/2000000000001").status_code, 404)
        self.assertEqual(self.pedidos, [])

    def test_sin_indices_responde_503_sin_anotar_ni_cargarlos(self):
        no_cargar = mock.Mock(side_effect=AssertionError("una foto no carga indices"))
        with mock.patch.object(main, "_indice_mismo_producto", no_cargar), mock.patch.object(main, "_indice_mapa", no_cargar):
            r = self.cliente.get(f"/api/fotos/{ZANAHORIA}")
        self.assertEqual(r.status_code, 503)
        self.assertNotIn("cache-control", r.headers)
        self.assertFalse(fotos._cache or main._cache)
        self.cargar(mismo={ZANAHORIA: producto("ZANAHORIA X KG (T)", "Verduras")})
        self.assertEqual(self.cliente.get(f"/api/fotos/{ZANAHORIA}").status_code, 200)


if __name__ == "__main__":
    unittest.main()
