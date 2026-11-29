"""
Pruebas del registro del commit aplicado (sin BigQuery).

    cd orquestacion/scripts && python -m unittest test_registrar_commit_aplicado -v
"""

import unittest

from registrar_commit_aplicado import sha_a_registrar

SHA = "403ec6b" + "0" * 33


class TestShaARegistrar(unittest.TestCase):
    def test_sha_completo(self):
        self.assertEqual(sha_a_registrar({"GITHUB_SHA": SHA}), SHA)

    def test_mayusculas_se_pasan_a_minusculas(self):
        # Las etiquetas de BigQuery solo aceptan minusculas.
        self.assertEqual(sha_a_registrar({"GITHUB_SHA": SHA.upper()}), SHA)

    def test_sin_sha_no_registra(self):
        self.assertIsNone(sha_a_registrar({}))
        self.assertIsNone(sha_a_registrar({"GITHUB_SHA": ""}))

    def test_sha_corto_o_raro_no_registra(self):
        self.assertIsNone(sha_a_registrar({"GITHUB_SHA": "403ec6b"}))
        self.assertIsNone(sha_a_registrar({"GITHUB_SHA": "refs/heads/main"}))


if __name__ == "__main__":
    unittest.main()
