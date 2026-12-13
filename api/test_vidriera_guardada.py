"""
Tests de la vidriera guardada en Cloud Storage (openspec vidriera-guardada),
sin red ni BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_vidriera_guardada -v
"""

import io
import json
import os
import unittest
import urllib.error
from contextlib import redirect_stdout
from unittest import mock

import main
import vidriera_guardada


class Almacen:
    """Lo que responde urlopen: el token y un bucket en memoria."""

    def __init__(self):
        self.objetos, self.escrituras, self.falla = {}, 0, None

    def __call__(self, url, encabezados, cuerpo=None):
        if url.startswith("http://metadata"):
            return b'{"access_token": "t"}'
        if self.falla:
            raise self.falla
        if cuerpo is not None:
            self.escrituras += 1
            self.objetos[url.split("name=")[1]] = cuerpo
            return b"{}"
        nombre = url.split("/o/")[1].split("?")[0]
        if nombre not in self.objetos:
            raise urllib.error.HTTPError(url, 404, "no esta", {}, None)
        return self.objetos[nombre]


class Base(unittest.TestCase):
    def setUp(self):
        self.almacen = Almacen()
        for parche in (
            mock.patch.object(vidriera_guardada, "_pedir", self.almacen),
            mock.patch.dict(os.environ, {"BUCKET_VIDRIERA": "b", "K_REVISION": "rev-1"}),
        ):
            parche.start()
            self.addCleanup(parche.stop)


class TestLeerYGuardar(Base):
    def test_lo_guardado_se_lee_y_es_de_la_revision(self):
        self.assertIsNone(vidriera_guardada.leer())
        vidriera_guardada.guardar({"2026-12-13": {"promos": ["ñ"]}})
        self.assertEqual(vidriera_guardada.leer(), {"2026-12-13": {"promos": ["ñ"]}})
        self.assertIn("vidriera%2Frev-1.json", self.almacen.objetos)

    def test_sin_bucket_no_hace_nada(self):
        with mock.patch.dict(os.environ, {"BUCKET_VIDRIERA": ""}):
            vidriera_guardada.guardar({"x": 1})
            self.assertIsNone(vidriera_guardada.leer())
        self.assertEqual(self.almacen.escrituras, 0)

    def test_una_falla_queda_en_el_registro_y_no_sube(self):
        self.almacen.falla = TimeoutError("lento")
        salida = io.StringIO()
        with redirect_stdout(salida):
            self.assertIsNone(vidriera_guardada.leer())
            vidriera_guardada.guardar({"x": 1})
        self.assertIn("No se pudo leer", salida.getvalue())
        self.assertIn("No se pudo guardar", salida.getvalue())

    def test_manana(self):
        self.assertEqual(vidriera_guardada.dia_siguiente("2026-12-31"), "2027-01-01")


class TestLaApiGuarda(Base):
    def calcular(self, valor):
        with mock.patch.object(main.mapa_promos, "vidriera", lambda indice, hoy: {"hoy": hoy, "v": valor}):
            main._guardar_vidriera({"indice": object(), "hoy": "2026-12-13", "valor": {"v": valor}})

    def test_guarda_hoy_y_manana_y_solo_si_cambia(self):
        self.calcular(1)
        dias = json.loads(self.almacen.objetos["vidriera%2Frev-1.json"])["dias"]
        self.assertEqual(sorted(dias), ["2026-12-13", "2026-12-14"])
        self.calcular(1)
        self.assertEqual(self.almacen.escrituras, 1)
        self.calcular(2)
        self.assertEqual(self.almacen.escrituras, 2)

    def test_una_falla_no_sale_del_calculo(self):
        self.almacen.falla = OSError("sin permiso")
        with redirect_stdout(io.StringIO()):
            self.calcular(1)


if __name__ == "__main__":
    unittest.main()
