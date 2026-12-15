"""
El atajo de normalizar para textos sin tildes da lo mismo que el recorrido
completo (openspec mismo-producto-rapido-en-frio).

    cd api && SIN_BIGQUERY=1 python -m unittest test_normalizar -v
"""

import unicodedata
import unittest

import mismo_producto

TEXTOS = [
    "", None, "CAFE LA VIRGINIA 500 GR", "Café torrado 1 KG", "Ñoquis de papa 500g",
    "AZÚCAR LEDESMA x 1 kilo", "Leche 1,5 Lt La Serenísima", "PAÑAL XG 36 UNIDADES",
    "Jabón líquido 3 litros", "yerba 1.000 grs", "Pan lactal “grande” 600 cc", "İ Ω ﬁ",
]


def recorrido_completo(texto):
    plano = "".join(c for c in unicodedata.normalize("NFD", texto or "") if unicodedata.category(c) != "Mn").lower()
    plano = mismo_producto.UNIDAD_ESCRITA.sub(lambda m: m.group(1) + mismo_producto._ABREVIATURA[m.group(2)], plano)
    return mismo_producto.TAMANO_SEPARADO.sub(r"\1\2", plano)


class Normalizar(unittest.TestCase):
    def test_da_lo_mismo_con_y_sin_tildes(self):
        for texto in TEXTOS:
            with self.subTest(texto=texto):
                self.assertEqual(mismo_producto.normalizar(texto), recorrido_completo(texto))


if __name__ == "__main__":
    unittest.main()
