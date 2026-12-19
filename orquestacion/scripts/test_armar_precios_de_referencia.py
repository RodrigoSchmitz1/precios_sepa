import unittest

from armar_precios_de_referencia import ARTICULOS, leer_hoja


def hoja(unidad="kg", faltante=None):
    filas = [
        ["Variedad", "Unidad de medida", "Año 2025", 2026.0, ""],
        ["", "", "Diciembre", "Enero", "Febrero"],
    ]
    for nombre in ARTICULOS:
        if nombre != faltante:
            filas.append([nombre.capitalize() + " ", unidad, 1.0, 2.0, 3000.5])
    filas.append(["Asado", "kg", 1.0, 2.0, 9.0])
    return filas


class TestLeerHoja(unittest.TestCase):
    def test_toma_el_ultimo_mes_con_su_anio(self):
        datos = leer_hoja(hoja())
        self.assertEqual(datos["mes"], "2026-02")
        self.assertEqual(datos["precios"]["papa"], 3000.5)
        self.assertEqual(set(datos["precios"]), set(ARTICULOS.values()))

    def test_no_publica_si_cambia_la_unidad_o_falta_un_articulo(self):
        with self.assertRaises(ValueError):
            leer_hoja(hoja(unidad="500 g"))
        with self.assertRaises(ValueError):
            leer_hoja(hoja(faltante="papa"))


if __name__ == "__main__":
    unittest.main()
