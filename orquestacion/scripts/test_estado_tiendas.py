"""
Pruebas del estado local de las tiendas online (openspec monarca-en-tandil).

    cd orquestacion/scripts && python -m unittest test_estado_tiendas -v
"""

import tempfile
import unittest
from datetime import date
from pathlib import Path

import estado_tiendas as et

D1, D2, D3 = date(2026, 12, 10), date(2026, 12, 11), date(2026, 12, 12)


class TestEstado(unittest.TestCase):
    def setUp(self):
        self.ruta = Path(tempfile.mkdtemp()) / "estado" / "tiendas_online.json"

    def test_archivo_ausente(self):
        self.assertEqual(et.leer("monarca", self.ruta), {})

    def test_archivo_corrupto_se_reescribe(self):
        self.ruta.parent.mkdir()
        for basura in ("{no es json", "[]", '{"monarca": 3}'):
            self.ruta.write_text(basura, encoding="utf-8")
            self.assertEqual(et.leer("monarca", self.ruta), {}, basura)
        et.registrar_ok("monarca", D1, D1, "h", self.ruta)
        self.assertEqual(et.leer("monarca", self.ruta)["huella"], "h")

    def test_al_dia(self):
        et.registrar_ok("monarca", D2, D1, "h", self.ruta)
        self.assertEqual(et.leer("monarca", self.ruta),
                         {"fecha_descarga": "2026-12-11", "fecha_datos": "2026-12-10", "huella": "h", "fallas": 0})


class TestAviso(unittest.TestCase):
    def setUp(self):
        self.ruta = Path(tempfile.mkdtemp()) / "tiendas_online.json"
        self.avisos = []

    def fallar(self, hoy, se_ve=True):
        def mostrar(texto):
            self.avisos.append(texto)
            return se_ve
        et.avisar_si_corresponde("monarca", "la API no respondio", hoy, self.ruta, mostrar)

    def test_avisa_el_segundo_dia_y_una_sola_vez(self):
        self.fallar(D1)
        self.fallar(D1)  # reintento del mismo dia: no suma
        self.assertEqual(self.avisos, [])
        self.fallar(D2)
        self.fallar(D2)
        self.assertEqual(len(self.avisos), 1)
        self.assertIn("Monarca lleva 2 dias", self.avisos[0])
        self.assertIn("la API no respondio", self.avisos[0])

    def test_una_descarga_buena_corta_la_cuenta(self):
        self.fallar(D1)
        et.registrar_ok("monarca", D2, D2, "h", self.ruta)
        self.fallar(D2)  # ya se habia bajado hoy
        self.fallar(D3)
        self.assertEqual(self.avisos, [])

    def test_si_no_se_pudo_mostrar_se_reintenta(self):
        self.fallar(D1)
        self.fallar(D2, se_ve=False)
        self.fallar(D2)
        self.assertEqual(len(self.avisos), 2)


if __name__ == "__main__":
    unittest.main()
