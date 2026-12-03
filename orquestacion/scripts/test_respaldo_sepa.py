"""
La copia del ZIP de SEPA de cada dia (openspec arreglos-del-consejo), sin red.

    cd orquestacion/scripts && python -m unittest test_respaldo_sepa -v
"""

import tempfile
import unittest
from collections import namedtuple
from datetime import date
from pathlib import Path

from descargar_sepa import respaldar_zip

Uso = namedtuple("Uso", "total used free")
MUCHO = lambda _ruta: Uso(0, 0, 500 * 1024**3)  # noqa: E731
POCO = lambda _ruta: Uso(0, 0, 8 * 1024**3)  # noqa: E731
HOY = date(2026, 12, 2)


class TestRespaldo(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.base = Path(self.tmp.name)
        self.zip = self.base / "sepa_dia.zip"
        self.zip.write_bytes(b"PK zip del dia")
        self.carpeta = self.base / "respaldo"

    def tearDown(self):
        self.tmp.cleanup()

    def test_copia_con_la_fecha_en_el_nombre(self):
        respaldar_zip(self.zip, date(2026, 12, 1), carpeta=self.carpeta, uso_disco=MUCHO, hoy=HOY)
        copia = self.carpeta / "sepa_2026-12-01.zip"
        self.assertTrue(copia.exists())
        self.assertEqual(copia.read_bytes(), b"PK zip del dia")

    def test_borra_solo_lo_de_mas_de_60_dias(self):
        self.carpeta.mkdir()
        vieja = self.carpeta / "sepa_2026-10-02.zip"  # 61 dias antes del 02-12
        justa = self.carpeta / "sepa_2026-10-03.zip"  # 60 dias
        otro = self.carpeta / "notas.txt"
        for f in (vieja, justa, otro):
            f.write_bytes(b"x")
        respaldar_zip(self.zip, date(2026, 12, 1), carpeta=self.carpeta, uso_disco=MUCHO, hoy=HOY)
        self.assertFalse(vieja.exists())
        self.assertTrue(justa.exists())
        self.assertTrue(otro.exists())

    def test_mayoristas_no_pisa_ni_borra_la_copia_minorista(self):
        # openspec sumar-mayoristas: los dos datasets se bajan el mismo dia.
        self.carpeta.mkdir()
        minorista_vieja = self.carpeta / "sepa_2026-10-02.zip"
        minorista_vieja.write_bytes(b"x")
        respaldar_zip(self.zip, date(2026, 12, 1), carpeta=self.carpeta, uso_disco=MUCHO, hoy=HOY)
        respaldar_zip(self.zip, date(2026, 12, 1), carpeta=self.carpeta, uso_disco=MUCHO, hoy=HOY,
                      prefijo="mayorista")
        self.assertTrue((self.carpeta / "sepa_2026-12-01.zip").exists())
        self.assertTrue((self.carpeta / "mayorista_2026-12-01.zip").exists())
        # La vieja minorista la borro la pasada minorista, no la de mayoristas.
        self.assertFalse(minorista_vieja.exists())

    def test_la_pasada_de_mayoristas_solo_borra_sus_copias(self):
        self.carpeta.mkdir()
        minorista_vieja = self.carpeta / "sepa_2026-10-02.zip"
        mayorista_vieja = self.carpeta / "mayorista_2026-10-02.zip"
        for f in (minorista_vieja, mayorista_vieja):
            f.write_bytes(b"x")
        respaldar_zip(self.zip, date(2026, 12, 1), carpeta=self.carpeta, uso_disco=MUCHO, hoy=HOY,
                      prefijo="mayorista")
        self.assertTrue(minorista_vieja.exists())
        self.assertFalse(mayorista_vieja.exists())

    def test_con_poco_disco_no_copia_y_avisa(self):
        mensaje = respaldar_zip(self.zip, date(2026, 12, 1), carpeta=self.carpeta, uso_disco=POCO, hoy=HOY)
        self.assertFalse((self.carpeta / "sepa_2026-12-01.zip").exists())
        self.assertIn("no se guardó", mensaje)

    def test_un_error_no_corta_la_ingesta(self):
        def falla(_ruta):
            raise OSError("disco desconectado")
        mensaje = respaldar_zip(self.zip, date(2026, 12, 1), carpeta=self.carpeta, uso_disco=falla, hoy=HOY)
        self.assertIn("no se pudo guardar", mensaje)


if __name__ == "__main__":
    unittest.main()
