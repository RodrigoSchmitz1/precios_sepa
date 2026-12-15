"""
Pruebas de la bajada de Open Food Facts (openspec nutricion-por-peso), sin red.

    cd orquestacion/scripts && python -m unittest test_bajar_nutricion -v

La exportacion de mentira imita la real: tabulaciones, sin comillas y muchas
mas columnas de las que se usan.
"""

import gzip
import io
import json
import tempfile
import unittest
from datetime import date
from pathlib import Path

import bajar_nutricion as bn

CABECERA = ["url", "product_name", *sorted(bn.COLUMNAS)]


def producto(codigo="7790000000011", modificado="100", paises="en:argentina", **valores):
    return {"code": codigo, "last_modified_t": modificado, "countries_tags": paises,
            "energy-kcal_100g": "62", "proteins_100g": "3", "sodium_100g": "0.04", **valores}


def exportacion(*productos, cabecera=CABECERA) -> bytes:
    renglones = [cabecera] + [[p.get(columna, "") for columna in cabecera] for p in productos]
    return gzip.compress("".join("\t".join(r) + "\n" for r in renglones).encode("utf-8"))


class Respuesta:
    def __init__(self, cuerpo, largo=None):
        self.cuerpo = cuerpo
        self.headers = {"Content-Length": str(len(cuerpo) if largo is None else largo)}

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return False

    def raise_for_status(self):
        pass

    def iter_content(self, tamano):
        bytes_ = io.BytesIO(self.cuerpo)
        return iter(lambda: bytes_.read(tamano), b"")


class Sesion:
    def __init__(self, respuesta):
        self.respuesta = respuesta

    def get(self, url, **_):
        return self.respuesta


class TestBajar(unittest.TestCase):
    def setUp(self):
        carpeta = tempfile.TemporaryDirectory()
        self.addCleanup(carpeta.cleanup)
        self.ruta = Path(carpeta.name) / "openfoodfacts" / "productos.csv.gz"

    def test_descarga_completa(self):
        bn.descargar(Sesion(Respuesta(exportacion(producto()))), self.ruta)
        self.assertEqual(len(list(bn.leer_exportacion(self.ruta))), 1)
        self.assertTrue(bn.bajada_hoy(self.ruta, date.today()))

    def test_una_descarga_cortada_no_queda_como_buena(self):
        with self.assertRaises(RuntimeError):
            bn.descargar(Sesion(Respuesta(b"medio", largo=999)), self.ruta)
        self.assertFalse(self.ruta.exists())

    def test_solo_los_argentinos(self):
        self.ruta.parent.mkdir()
        self.ruta.write_bytes(exportacion(
            producto("1", product_name='con "comillas'),
            producto("2", paises="en:chile"),
            producto("3", paises="en:uruguay,en:argentina"),
        ))
        self.assertEqual([p["code"] for p in bn.leer_exportacion(self.ruta)], ["1", "3"])

    def test_si_la_exportacion_cambia_de_columnas_falla(self):
        self.ruta.parent.mkdir()
        self.ruta.write_bytes(exportacion(producto(), cabecera=["code"]))
        with self.assertRaises(RuntimeError):
            list(bn.leer_exportacion(self.ruta))


class TestArmar(unittest.TestCase):
    def test_archivo(self):
        datos = bn.armar_archivo([producto("0007790000000011", fiber_100g="1.25")], "2026-12-15")
        self.assertEqual(datos["fuente"], "Open Food Facts")
        self.assertEqual(datos["licencia"], "ODbL")
        self.assertEqual(datos["productos"]["7790000000011"],
                         {"kcal": 62, "proteinas": 3, "sodio": 40, "fibra": 1.2})

    def test_repetidos_gana_el_mas_reciente(self):
        viejo = producto("77", "1", proteins_100g="1")
        nuevo = producto("0077", "2", proteins_100g="9")
        for orden in ([viejo, nuevo], [nuevo, viejo]):
            self.assertEqual(bn.armar_archivo(orden, "x")["productos"]["77"]["proteinas"], 9)

    def test_sin_calorias_o_sin_codigo_no_entra(self):
        productos = [producto("5", **{"energy-kcal_100g": ""}), producto(""), producto("abc")]
        self.assertEqual(bn.armar_archivo(productos, "x")["productos"], {})

    def test_lo_escrito_se_vuelve_a_leer(self):
        datos = bn.armar_archivo([producto("1"), producto("2")], "2026-12-15")
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = Path(carpeta) / "nutricion.json"
            bn.escribir(datos, ruta)
            self.assertEqual(json.loads(ruta.read_text(encoding="utf-8")), datos)


if __name__ == "__main__":
    unittest.main()
