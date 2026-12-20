"""La app de Android llama desde https://localhost (openspec app-nativa)."""

import unittest

from fastapi.testclient import TestClient

import main


class CorsDeLaApp(unittest.TestCase):
    def _preflight(self, origen):
        return TestClient(main.app).options(
            "/api/health", headers={"Origin": origen, "Access-Control-Request-Method": "GET"}
        )

    def test_el_origen_de_la_app_esta_permitido(self):
        respuesta = self._preflight("https://localhost")
        self.assertEqual(respuesta.headers.get("access-control-allow-origin"), "https://localhost")

    def test_otro_origen_no(self):
        self.assertNotIn("access-control-allow-origin", self._preflight("https://otro.example").headers)


if __name__ == "__main__":
    unittest.main()
