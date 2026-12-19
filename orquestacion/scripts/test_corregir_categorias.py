"""El CSV de correcciones usa solo categorias de categorizar.py, con su rubro."""

import ast
import unittest
from pathlib import Path

import corregir_categorias as c


def _taxonomia() -> dict:
    # Se lee sin importar: categorizar.py crea los clientes al importarse.
    fuente = (Path(__file__).parent / "categorizar.py").read_text(encoding="utf-8-sig")
    for nodo in ast.parse(fuente).body:
        if isinstance(nodo, ast.Assign) and nodo.targets[0].id == "CATEGORIA_A_RUBRO":
            return ast.literal_eval(nodo.value)
    raise AssertionError("categorizar.py ya no tiene CATEGORIA_A_RUBRO")


class Correcciones(unittest.TestCase):
    def test_los_rubros_son_los_de_la_taxonomia(self):
        taxonomia = _taxonomia()
        for categoria, rubro in c.RUBROS.items():
            self.assertEqual(taxonomia.get(categoria), rubro, categoria)

    def test_cada_fila_es_un_producto_distinto_y_completo(self):
        filas = c.filas("2026-12-18T00:00:00+00:00")
        ids = [f["id_producto"] for f in filas]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertIn("7798338291063", ids)
        for f in filas:
            self.assertTrue(f["id_producto"].isdigit() and f["descripcion"], f)


if __name__ == "__main__":
    unittest.main()
