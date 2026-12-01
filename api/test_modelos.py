"""
El modelo de Gemini va fijo, nunca con un alias -latest (openspec arreglos-del-consejo).

    cd api && SIN_BIGQUERY=1 python -m unittest test_modelos -v
"""

import re
import unittest
from pathlib import Path

import interpretar_canasta
import tickets
from modelos import MODELO_GEMINI


class TestModeloFijo(unittest.TestCase):
    def test_los_dos_usan_el_modelo_fijo(self):
        self.assertEqual(tickets.MODELO_TICKETS, MODELO_GEMINI)
        self.assertEqual(interpretar_canasta.MODELO, MODELO_GEMINI)

    def test_sin_alias_latest_en_el_codigo(self):
        self.assertNotIn("latest", MODELO_GEMINI)
        for archivo in Path(__file__).parent.glob("*.py"):
            if archivo.name.startswith("test_"):
                continue
            texto = archivo.read_text(encoding="utf-8")
            self.assertIsNone(re.search(r"[\"']gemini-[a-z0-9.-]*latest[\"']", texto), archivo.name)


if __name__ == "__main__":
    unittest.main()
