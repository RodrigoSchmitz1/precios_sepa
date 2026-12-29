"""
Fotos de producto (openspec diseno-v2, fotos-de-los-supers), sin red: los
catalogos de los super y Open Food Facts se simulan.

    cd api && SIN_BIGQUERY=1 python -m unittest test_fotos -v
"""

import hashlib
import io
import json
import unittest
import urllib.error
from unittest import mock

from fastapi.testclient import TestClient

import fotos
import main

JPEG = b"\xff\xd8\xff\xe0" + b"x" * 100
OTRO_JPEG = b"\xff\xd8\xff\xe0" + b"y" * 100
CARREFOUR = "www.carrefour.com.ar"
JUMBO = "www.jumbo.com.ar"


def catalogo(codigo, host_imagen="carrefourar.vteximg.com.br", ean=None):
    url = f"https://{host_imagen}/arquivos/ids/914012/{codigo}_01.jpg?v=6392"
    return json.dumps([{"items": [{"ean": ean or codigo, "images": [{"imageUrl": url}]}]}]).encode()


class Falsa:
    """Responde como las fuentes y cuenta los pedidos.

    `catalogos` mapea host -> respuesta del catalogo (bytes) o "red" para fallar.
    Sin entrada, el catalogo responde una lista vacia."""

    def __init__(self, catalogos=None, off_con_foto=True, off_falla=False):
        self.pedidos = []
        self.catalogos = catalogos or {}
        self.off_con_foto = off_con_foto
        self.off_falla = off_falla

    def __call__(self, url):
        self.pedidos.append(url)
        if "catalog_system" in url:
            host = url.split("/")[2]
            r = self.catalogos.get(host, b"[]")
            if r == "red":
                raise urllib.error.URLError("sin red")
            return r
        if "vteximg" in url or "vtexassets" in url:
            return JPEG
        if "openfoodfacts.org/api" in url:
            if self.off_falla:
                raise urllib.error.URLError("sin red")
            producto = {"image_front_small_url": "https://images.openfoodfacts.org/x.jpg"} if self.off_con_foto else {}
            return json.dumps({"product": producto}).encode()
        return OTRO_JPEG

    def de(self, texto):
        return [p for p in self.pedidos if texto in p]


class TestEspera(unittest.TestCase):
    def test_solo_las_imagenes_de_open_food_facts_esperan_mas(self):
        with mock.patch("urllib.request.urlopen") as abrir:
            for url, espera in (
                ("https://images.openfoodfacts.org/x.jpg", 10),
                ("https://world.openfoodfacts.org/api/v2/product/1.json", 4),
                (f"https://{CARREFOUR}/api/catalog_system/x", 4),
            ):
                fotos._leer(url)
                self.assertEqual(abrir.call_args.kwargs["timeout"], espera, url)


class TestFotoMediana(unittest.TestCase):
    """openspec inicio-con-promos-destacadas: el parametro lado."""

    C = "7790070433114"

    def setUp(self):
        fotos.vaciar_cache_para_tests()
        self.cliente = TestClient(main.app)

    def test_sin_lado_160_y_con_lado_480_la_mediana(self):
        falsa = Falsa({CARREFOUR: catalogo(self.C)})
        fotos.foto(self.C, falsa)
        fotos.foto(self.C, falsa, lado=480)
        fotos.foto(self.C, falsa, lado=480)
        imagenes = falsa.de("vteximg")
        self.assertEqual(len(imagenes), 2)
        self.assertIn("914012-160-160/", imagenes[0])
        self.assertIn("914012-480-480/", imagenes[1])

    def test_el_dibujo_de_relleno_no_es_una_foto_y_sigue_la_cascada(self):
        falsa = Falsa({JUMBO: catalogo(self.C, "jumboargentina.vteximg.com.br")})
        with mock.patch.object(fotos, "FOTOS_DE_RELLENO", {hashlib.sha256(JPEG).hexdigest()}):
            self.assertEqual(fotos.foto(self.C, falsa, lado=480), OTRO_JPEG)
            fotos.vaciar_cache_para_tests()
            sin_nada = Falsa({JUMBO: catalogo(self.C, "jumboargentina.vteximg.com.br")}, off_con_foto=False)
            self.assertEqual(fotos.foto(self.C, sin_nada), fotos.SIN_FOTO)

    def test_un_archivo_con_enie_se_pide_codificado(self):
        url = fotos.miniatura_vtex("https://dia.vteximg.com.br/arquivos/ids/1/Piña.jpg", 480)
        self.assertEqual(url, "https://dia.vteximg.com.br/arquivos/ids/1-480-480/Pi%C3%B1a.jpg")

    def test_el_endpoint_pasa_el_lado(self):
        with mock.patch.object(fotos, "foto", return_value=JPEG) as foto:
            self.assertEqual(self.cliente.get(f"/api/fotos/{self.C}").status_code, 200)
            self.assertEqual(self.cliente.get(f"/api/fotos/{self.C}?lado=480").status_code, 200)
        self.assertEqual([c.kwargs["lado"] for c in foto.call_args_list], [160, 480])

    def test_otro_lado_es_422_y_no_consulta_a_nadie(self):
        with mock.patch.object(fotos, "foto") as foto:
            r = self.cliente.get(f"/api/fotos/{self.C}?lado=3000")
        self.assertEqual(r.status_code, 422)
        foto.assert_not_called()

    def test_no_tiene_vale_para_los_dos_lados(self):
        falsa = Falsa(off_con_foto=False)
        self.assertEqual(fotos.foto(self.C, falsa, lado=480), fotos.SIN_FOTO)
        pedidos = len(falsa.pedidos)
        self.assertEqual(fotos.foto(self.C, falsa), fotos.SIN_FOTO)
        self.assertEqual(fotos.foto(self.C, falsa, lado=480), fotos.SIN_FOTO)
        self.assertEqual(len(falsa.pedidos), pedidos)

    def test_lo_que_se_pesa_no_se_busca(self):
        falsa = Falsa()
        self.assertEqual(fotos.foto("2000000000017", falsa, lado=480), fotos.SIN_FOTO)
        self.assertEqual(falsa.pedidos, [])

    def test_las_medianas_tienen_su_tope(self):
        codigos = ["7790000000001", "7790000000002", "7790000000003"]
        falsa = Falsa()
        with mock.patch.object(fotos, "TOPE_MEDIANAS", 2):
            for c in codigos:
                fotos.foto(c, falsa, lado=480)
            pedidos = len(falsa.pedidos)
            fotos.foto(codigos[2], falsa, lado=480)
            self.assertEqual(len(falsa.pedidos), pedidos)
            fotos.foto(codigos[0], falsa, lado=480)
            self.assertGreater(len(falsa.pedidos), pedidos)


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

    def test_carrefour_tiene_un_pedido_y_la_miniatura(self):
        c = "7790070433114"
        falsa = Falsa({CARREFOUR: catalogo(c)})
        self.assertEqual(fotos.foto(c, falsa), JPEG)
        self.assertEqual(falsa.pedidos, [
            f"https://www.carrefour.com.ar/api/catalog_system/pub/products/search?fq=alternateIds_Ean:{c}",
            f"https://carrefourar.vteximg.com.br/arquivos/ids/914012-160-160/{c}_01.jpg",
        ])
        # La segunda vez, desde la cache.
        self.assertEqual(fotos.foto(c, falsa), JPEG)
        self.assertEqual(len(falsa.pedidos), 2)

    def test_carrefour_no_tiene_y_jumbo_si(self):
        c = "7790139003166"
        falsa = Falsa({JUMBO: catalogo(c, "jumboargentina.vteximg.com.br")})
        self.assertEqual(fotos.foto(c, falsa), JPEG)
        self.assertEqual(len(falsa.de("catalog_system")), 2)
        self.assertEqual(falsa.de("openfoodfacts"), [])

    def test_ningun_catalogo_y_open_food_facts_si(self):
        falsa = Falsa()
        self.assertEqual(fotos.foto("7790060023684", falsa), OTRO_JPEG)
        self.assertEqual(len(falsa.de("catalog_system")), 4)

    def test_otro_ean_en_el_catalogo_se_descarta(self):
        c = "7790000000010"
        falsa = Falsa({CARREFOUR: catalogo(c, ean="7790000000099")}, off_con_foto=False)
        self.assertEqual(fotos.foto(c, falsa), fotos.SIN_FOTO)
        self.assertEqual(falsa.de("arquivos"), [])

    def test_host_que_no_es_vtex_se_descarta(self):
        c = "7790000000011"
        falsa = Falsa({CARREFOUR: catalogo(c, "imagenes.ejemplo.com")}, off_con_foto=False)
        self.assertEqual(fotos.foto(c, falsa), fotos.SIN_FOTO)
        self.assertEqual(falsa.de("ejemplo.com/arquivos"), [])

    def test_miniatura(self):
        self.assertEqual(
            fotos.miniatura_vtex("https://a.vtexassets.com/arquivos/ids/5/x.jpg?v=1"),
            "https://a.vtexassets.com/arquivos/ids/5-160-160/x.jpg",
        )
        self.assertIsNone(fotos.miniatura_vtex("http://a.vteximg.com.br/arquivos/ids/5/x.jpg"))
        self.assertIsNone(fotos.miniatura_vtex("https://a.vteximg.com.br/otra/ruta/x.jpg"))

    def test_pesable_no_consulta_a_nadie(self):
        falsa = Falsa()
        self.assertEqual(fotos.foto("2509275000008", falsa), fotos.SIN_FOTO)
        self.assertEqual(falsa.pedidos, [])
        with mock.patch.object(fotos, "_leer", falsa):
            self.assertEqual(self.cliente.get("/api/fotos/2509275000008").status_code, 404)
        self.assertEqual(falsa.pedidos, [])

    def test_sin_foto_en_ninguna_se_guarda(self):
        falsa = Falsa(off_con_foto=False)
        self.assertEqual(fotos.foto("7790000000001", falsa), fotos.SIN_FOTO)
        n = len(falsa.pedidos)
        self.assertEqual(fotos.foto("7790000000001", falsa), fotos.SIN_FOTO)
        self.assertEqual(len(falsa.pedidos), n)

    def test_una_fuente_sin_red_y_las_demas_sin_foto_no_se_guarda(self):
        c = "7790000000002"
        with self.assertRaises(fotos.SinRed):
            fotos.foto(c, Falsa({CARREFOUR: "red"}, off_con_foto=False))
        self.assertEqual(fotos.foto(c, Falsa({CARREFOUR: catalogo(c)})), JPEG)

    def test_una_fuente_sin_red_y_otra_con_foto_sirve_la_foto(self):
        c = "7790000000004"
        falsa = Falsa({CARREFOUR: "red", JUMBO: catalogo(c, "jumboargentina.vteximg.com.br")})
        self.assertEqual(fotos.foto(c, falsa), JPEG)

    def test_respuesta_que_no_es_json_no_se_guarda(self):
        c = "7790000000005"
        with self.assertRaises(fotos.SinRed):
            fotos.foto(c, Falsa({CARREFOUR: b"<html>bloqueado</html>"}, off_con_foto=False))

    def test_404_es_sin_foto(self):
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
