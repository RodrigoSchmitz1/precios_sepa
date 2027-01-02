"""
Fotos de producto (openspec diseno-v2, fotos-de-los-supers), sin red: los
catalogos de los super se simulan.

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
DIA = "diaonline.supermercadosdia.com.ar"


def catalogo(codigo, host_imagen="carrefourar.vteximg.com.br", ean=None):
    url = f"https://{host_imagen}/arquivos/ids/914012/{codigo}_01.jpg?v=6392"
    return json.dumps([{"items": [{"ean": ean or codigo, "images": [{"imageUrl": url}]}]}]).encode()


class Falsa:
    """Responde como las fuentes y cuenta los pedidos.

    `catalogos` mapea host -> respuesta del catalogo (bytes), "red" para fallar o
    una funcion que recibe el codigo pedido. Sin entrada, el catalogo responde una
    lista vacia. Las imagenes de vteximg son JPEG y las de vtexassets, OTRO_JPEG."""

    def __init__(self, catalogos=None):
        self.pedidos = []
        self.catalogos = catalogos or {}

    def __call__(self, url):
        self.pedidos.append(url)
        if "catalog_system" in url:
            r = self.catalogos.get(url.split("/")[2], b"[]")
            if r == "red":
                raise urllib.error.URLError("sin red")
            return r(url.rsplit(":", 1)[1]) if callable(r) else r
        return JPEG if "vteximg" in url else OTRO_JPEG

    def de(self, texto):
        return [p for p in self.pedidos if texto in p]

    def codigos(self):
        return [p.rsplit(":", 1)[1] for p in self.de("catalog_system")]


def solo(publicado, ean=None):
    """Un catalogo que tiene un solo producto y lo encuentra unicamente por `publicado`."""
    return lambda pedido: catalogo(publicado, ean=ean) if pedido == publicado else b"[]"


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
        falsa = Falsa({
            JUMBO: catalogo(self.C, "jumboargentina.vteximg.com.br"),
            DIA: catalogo(self.C, "diaargentina.vtexassets.com"),
        })
        with mock.patch.object(fotos, "FOTOS_DE_RELLENO", {hashlib.sha256(JPEG).hexdigest()}):
            self.assertEqual(fotos.foto(self.C, falsa, lado=480), OTRO_JPEG)
            fotos.vaciar_cache_para_tests()
            sin_nada = Falsa({JUMBO: catalogo(self.C, "jumboargentina.vteximg.com.br")})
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
        falsa = Falsa()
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
        falsa = Falsa({CARREFOUR: catalogo})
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
        # Indices cargados y sin nada: sin foto de catalogo es 404, no 503.
        vacio = mock.Mock(por_producto={})
        cargados = {("_cargar_indice_mismo_producto", (), ()): (0, {}), ("_cargar_indice_mapa", (), ()): (0, vacio)}
        parche = mock.patch.object(main, "_cache", cargados)
        parche.start()
        self.addCleanup(parche.stop)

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

    def test_solo_se_consultan_carrefour_jumbo_y_dia(self):
        falsa = Falsa()
        self.assertEqual(fotos.foto("7790060023684", falsa), fotos.SIN_FOTO)
        self.assertEqual([p.split("/")[2] for p in falsa.pedidos], [CARREFOUR, JUMBO, DIA])
        self.assertEqual(falsa.de("openfoodfacts"), [])
        self.assertEqual(falsa.de("vea.com"), [])

    def test_ocho_digitos_con_relleno_se_piden_sin_los_ceros(self):
        falsa = Falsa({CARREFOUR: solo("77907943")})
        self.assertEqual(fotos.foto("0000077907943", falsa), JPEG)
        self.assertEqual(falsa.codigos(), ["77907943"])

    def test_un_codigo_mas_corto_se_completa_a_ocho(self):
        self.assertEqual(fotos.formas_de("0000000123457"), ["00123457", "0000000123457"])

    def test_doce_digitos_se_comparan_sin_contar_los_ceros(self):
        falsa = Falsa({CARREFOUR: lambda pedido: catalogo("012000001703")})
        self.assertEqual(fotos.foto("0012000001703", falsa), JPEG)
        self.assertEqual(falsa.codigos(), ["12000001703"])

    def test_si_sin_ceros_no_esta_se_prueba_como_vino(self):
        falsa = Falsa({CARREFOUR: solo("0000077907943")})
        self.assertEqual(fotos.foto("0000077907943", falsa), JPEG)
        self.assertEqual(falsa.codigos(), ["77907943", "0000077907943"])

    def test_sin_ceros_adelante_es_un_solo_pedido_por_catalogo(self):
        falsa = Falsa()
        fotos.foto("7790070433114", falsa)
        self.assertEqual(falsa.codigos(), ["7790070433114"] * 3)

    def test_con_ceros_un_codigo_distinto_no_sirve(self):
        falsa = Falsa({CARREFOUR: catalogo("77903792", ean="77903785")})
        self.assertEqual(fotos.foto("0000077903792", falsa), fotos.SIN_FOTO)
        self.assertEqual(falsa.de("arquivos"), [])

    def test_solo_ceros_no_consulta(self):
        falsa = Falsa()
        self.assertEqual(fotos.foto("00000000", falsa), fotos.SIN_FOTO)
        self.assertEqual(falsa.pedidos, [])

    def test_otro_ean_en_el_catalogo_se_descarta(self):
        c = "7790000000010"
        falsa = Falsa({CARREFOUR: catalogo(c, ean="7790000000099")})
        self.assertEqual(fotos.foto(c, falsa), fotos.SIN_FOTO)
        self.assertEqual(falsa.de("arquivos"), [])

    def test_host_que_no_es_vtex_se_descarta(self):
        c = "7790000000011"
        falsa = Falsa({CARREFOUR: catalogo(c, "imagenes.ejemplo.com")})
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
        falsa = Falsa()
        self.assertEqual(fotos.foto("7790000000001", falsa), fotos.SIN_FOTO)
        n = len(falsa.pedidos)
        self.assertEqual(fotos.foto("7790000000001", falsa), fotos.SIN_FOTO)
        self.assertEqual(len(falsa.pedidos), n)

    def test_una_fuente_sin_red_y_las_demas_sin_foto_no_se_guarda(self):
        c = "7790000000002"
        with self.assertRaises(fotos.SinRed):
            fotos.foto(c, Falsa({CARREFOUR: "red"}))
        self.assertEqual(fotos.foto(c, Falsa({CARREFOUR: catalogo(c)})), JPEG)

    def test_una_fuente_sin_red_y_otra_con_foto_sirve_la_foto(self):
        c = "7790000000004"
        falsa = Falsa({CARREFOUR: "red", JUMBO: catalogo(c, "jumboargentina.vteximg.com.br")})
        self.assertEqual(fotos.foto(c, falsa), JPEG)

    def test_respuesta_que_no_es_json_no_se_guarda(self):
        c = "7790000000005"
        with self.assertRaises(fotos.SinRed):
            fotos.foto(c, Falsa({CARREFOUR: b"<html>bloqueado</html>"}))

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


class TestFotosApagadas(unittest.TestCase):
    """openspec fotos-sin-fallas: la variable FOTOS_APAGADAS."""

    C = "7790070433114"

    def setUp(self):
        fotos.vaciar_cache_para_tests()

    def falsa(self):
        return Falsa({
            CARREFOUR: catalogo(self.C),
            JUMBO: catalogo(self.C, "jumboargentina.vteximg.com.br"),
            DIA: catalogo(self.C, "diaargentina.vtexassets.com"),
        })

    def test_una_cadena(self):
        falsa = Falsa({CARREFOUR: catalogo(self.C), DIA: catalogo(self.C, "diaargentina.vtexassets.com")})
        with mock.patch.object(fotos, "FUENTES", fotos._fuentes("carrefour")):
            self.assertEqual(fotos.foto(self.C, falsa), OTRO_JPEG)
        self.assertEqual(falsa.de("carrefour"), [])

    def test_todas(self):
        falsa = self.falsa()
        with mock.patch.object(fotos, "FUENTES", fotos._fuentes("carrefour, Cencosud,dia")):
            self.assertEqual(fotos.foto(self.C, falsa), fotos.SIN_FOTO)
        self.assertEqual(falsa.pedidos, [])

    def test_un_nombre_desconocido_se_informa_y_no_frena(self):
        with self.assertLogs(level="WARNING") as registro:
            fuentes = fotos._fuentes("coto,dia")
        self.assertEqual(len(fuentes), 2)
        self.assertIn("coto", registro.output[0])

    def test_sin_la_variable_estan_las_tres(self):
        self.assertEqual(len(fotos._fuentes("")), 3)

    def test_el_carrito_no_cambia(self):
        falsa = self.falsa()
        with mock.patch.object(fotos, "FUENTES", fotos._fuentes("carrefour,cencosud,dia")):
            self.assertIsNotNone(fotos.item_en_catalogo(f"https://{CARREFOUR}", self.C, falsa))


if __name__ == "__main__":
    unittest.main()
