"""El medidor del OCR de tickets (openspec app-nativa)."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "orquestacion" / "scripts"))
from medir_ocr_de_tickets import importes, medir  # noqa: E402


class MedirOcr(unittest.TestCase):
    def test_importes_a_la_argentina(self):
        self.assertEqual(importes("3.300,00  1250,5  47.900"), [3300.0, 1250.5, 47900.0])

    def test_cuenta_lo_que_se_encuentra(self):
        verdad = {"total": 6900, "lineas": [{"descripcion": "AGUA S/G DIA 6,25L", "importe": 3300},
                                            {"descripcion": "ARROZ CARNAROLI", "importe": 3600}]}
        texto = "AGUA S/G DIA 6,25L 3.300,00\nARR0Z CARNAR0LI 3.8OO\nTOTAL 6.900,00"
        self.assertEqual(medir(texto, verdad), {"lineas": 2, "importes": 1, "productos": 2, "total": True})


if __name__ == "__main__":
    unittest.main()
