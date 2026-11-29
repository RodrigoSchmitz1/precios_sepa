"""
Fotos de producto (openspec diseno-v2), sin red: Open Food Facts se simula.

    cd api && SIN_BIGQUERY=1 python -m unittest test_fotos -v
"""

import io
import json
import unittest
import urllib.error
from unittest import mock

from fastapi.testclient import TestClient

import fotos
import main

JPEG = b"\xff\xd8\xff\xe0" + b"x" * 100


class Falsa:
    """Responde como Open Food Facts y cuenta los pedidos."""

    def __init__(self, con_foto=True, falla=False):
        self.pedidos = []
        self.con_foto = con_foto
        self.falla = falla

    def __call__(self, url):
        self.pedidos.append(url)
        if self.falla:
            raise urllib.error.URLError("sin red")
        if "api/v2/product" in url:
            producto = {"image_front_small_url": "https://images.openfoodfacts.org/x.jpg"} if self.con_foto else {}
            return json.dumps({"product": producto}).encode()
        return JPEG


class TestFotos(unittest.TestCase):
    def setUp(self):
        fotos.vaciar_cache_para_tests()
        self.cliente = TestClient(main.app)

    def test_codigo_invalido_no_consulta_a_nadie(self):
        falsa = Falsa()
        with mock.patch.object(fotos, "_leer", falsa):
            r = self.cliente.get("/api/fotos/abc")
        self.assertEqual(r.status_code, 422)
        self.assertEqual(falsa.pedidos, [])

    def test_con_foto_y_la_segunda_vez_desde_la_cache(self):
        falsa = Falsa()
        self.assertEqual(fotos.foto("7790060023684", falsa), JPEG)
        self.assertEqual(fotos.foto("7790060023684", falsa), JPEG)
        self.assertEqual(len(falsa.pedidos), 2)  # producto + imagen, una sola vez

    def test_sin_foto_se_guarda(self):
        falsa = Falsa(con_foto=False)
        self.assertEqual(fotos.foto("7790000000001", falsa), fotos.SIN_FOTO)
        self.assertEqual(fotos.foto("7790000000001", falsa), fotos.SIN_FOTO)
        self.assertEqual(len(falsa.pedidos), 1)

    def test_error_de_red_no_se_guarda(self):
        falsa = Falsa(falla=True)
        with self.assertRaises(fotos.SinRed):
            fotos.foto("7790000000002", falsa)
        buena = Falsa()
        self.assertEqual(fotos.foto("7790000000002", buena), JPEG)

    def test_404_de_open_food_facts_es_sin_foto(self):
        def falla_404(url):
            raise urllib.error.HTTPError(url, 404, "no", {}, io.BytesIO())
        self.assertEqual(fotos.foto("7790000000003", falla_404), fotos.SIN_FOTO)

    def test_endpoint_respuestas_y_cache_larga(self):
        with mock.patch.object(fotos, "foto", return_value=JPEG):
            r = self.cliente.get("/api/fotos/7790060023684")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.headers["content-type"], "image/jpeg")
        self.assertIn("max-age=604800", r.headers["cache-control"])
        with mock.patch.object(fotos, "foto", return_value=fotos.SIN_FOTO):
            self.assertEqual(self.cliente.get("/api/fotos/7790000000001").status_code, 404)
        with mock.patch.object(fotos, "foto", side_effect=fotos.SinRed()):
            self.assertEqual(self.cliente.get("/api/fotos/7790000000002").status_code, 503)


if __name__ == "__main__":
    unittest.main()
