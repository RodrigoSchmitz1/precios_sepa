"""
Productos parecidos, para "Bajá el total" (openspec terminar-la-compra), sin red.

    cd api && SIN_BIGQUERY=1 python -m unittest test_parecidos -v
"""

import time
import unittest
from unittest import mock

from fastapi.testclient import TestClient

import main
import mismo_producto
import parecidos


def filas(ident, descripcion, precio, categoria="Yerba mate", tamano=1000, unidad="g", marca="M", cadena="Dia"):
    return [{
        "id_producto": ident, "descripcion": descripcion, "marca": marca, "categoria": categoria, "rubro": "Almacén",
        "cadenas": 1, "empresas": 1, "precio_mas_bajo": precio, "precio_mas_alto": precio, "diferencia_pct": 0,
        "cantidad_normalizada": tamano, "unidad_normalizada": unidad, "fecha_datos": "2026-12-25",
        "cadena": cadena, "precio_mediano": precio, "precio_minimo": precio, "precio_maximo": precio, "sucursales": 5,
    }]


def indice(*productos):
    return mismo_producto.armar_indice([f for p in productos for f in p])


def candidatos(ind, ident="1", cadenas=("Dia",)):
    salida = parecidos.parecidos(ind, [ident], list(cadenas))
    return [c["id_producto"] for c in salida[0]["parecidos"]] if salida else []


class TestParecidos(unittest.TestCase):
    def test_otra_marca_del_mismo_producto(self):
        ind = indice(filas("1", "YERBA PLAYADITO 1KG", 5000), filas("2", "YERBA ROSAMONTE 1KG", 4000))
        self.assertEqual(candidatos(ind), ["2"])

    def test_otro_tamano_no(self):
        ind = indice(filas("1", "YERBA PLAYADITO 1KG", 5000), filas("2", "YERBA ROSAMONTE 500G", 2000, tamano=500))
        self.assertEqual(candidatos(ind), [])

    def test_sin_tacc_solo_por_sin_tacc(self):
        def fideo(ident, nombre, precio):
            return filas(ident, nombre, precio, categoria="Fideos", tamano=500)

        ind = indice(fideo("1", "FIDEOS SPAGHETTI SIN TACC", 3000), fideo("2", "FIDEOS SPAGHETTI", 1000),
                     fideo("3", "FIDEOS SPAGHETTI SIN TACC OTRA", 2000))
        self.assertEqual(candidatos(ind), ["3"])

    def test_la_forma_y_el_sabor_no_cambian(self):
        def fideo(ident, nombre, precio):
            return filas(ident, nombre, precio, categoria="Fideos", tamano=500)

        ind = indice(fideo("1", "FIDEOS TALLARIN", 3000), fideo("2", "FIDEOS SPAGHETTI", 1000))
        self.assertEqual(candidatos(ind), [])
        yogur = lambda i, n, p: filas(i, n, p, categoria="Yogur", tamano=190)
        ind = indice(yogur("1", "YOGUR FIRME VAINILLA", 3000), yogur("2", "YOGUR FIRME FRUTILLA", 1000))
        self.assertEqual(candidatos(ind), [])

    def test_descremada_no_es_entera(self):
        leche = lambda i, n, p: filas(i, n, p, categoria="Leche fluida", unidad="cc")
        ind = indice(leche("1", "LECHE ENTERA", 3000), leche("2", "LECHE DESC", 1000), leche("3", "LECHE ENT OTRA", 2000))
        self.assertEqual(candidatos(ind), ["3"])

    def test_sin_saber_que_es_no_se_ofrece(self):
        vino = lambda i, p: filas(i, "MALBEC RESERVA", p, categoria="Vinos y licores", unidad="cc", tamano=750)
        self.assertEqual(candidatos(indice(vino("1", 9000), vino("2", 3000))), [])
        cola = lambda i, n, p: filas(i, n, p, categoria="Gaseosas", unidad="cc", tamano=2250)
        ind = indice(cola("1", "PEPSI COLA", 4000), cola("2", "SPRITE", 1000), cola("3", "MANAOS COLA", 2000))
        self.assertEqual(candidatos(ind), ["3"])

    def test_los_panales_piden_el_talle(self):
        panal = lambda i, n, p: filas(i, n, p, categoria="Panales", unidad="unidad", tamano=40)
        ind = indice(panal("1", "PAÑALES XG", 9000), panal("2", "PAÑALES M", 1000), panal("3", "PAÑAL XG OTRO", 5000))
        self.assertEqual(candidatos(ind), ["3"])

    def test_solo_mas_barato_y_con_precio_en_la_cadena_pedida(self):
        ind = indice(filas("1", "YERBA A", 5000), filas("2", "YERBA B", 6000),
                     filas("3", "YERBA C", 1000, cadena="Jumbo"), filas("4", "YERBA D", 4000))
        self.assertEqual(candidatos(ind), ["4"])

    def test_hasta_tres_de_mas_barato_a_menos(self):
        ind = indice(filas("1", "YERBA A", 5000), *[filas(str(n), f"YERBA {n}", n * 1000) for n in (4, 2, 3)],
                     filas("9", "YERBA E", 4500))
        self.assertEqual(candidatos(ind), ["2", "3", "4"])

    def test_cincuenta_productos_en_menos_de_300_ms(self):
        # 15 tamaños bien separados de 200 yerbas: el grupo mas grande del dato real ronda eso.
        ind = indice(*[filas(str(n), f"YERBA NUMERO {n}", 1000 + n, tamano=2 ** (n // 200)) for n in range(3000)])
        parecidos.parecidos(ind, ["1"], ["Dia"])  # agrupar se hace una vez por indice
        antes = time.perf_counter()
        parecidos.parecidos(ind, [str(n) for n in range(2950, 3000)], ["Dia"])
        self.assertLess(time.perf_counter() - antes, 0.3)


class TestPedidoDeParecidos(unittest.TestCase):
    def test_no_consulta_bigquery(self):
        ind = indice(filas("1", "YERBA A", 5000), filas("2", "YERBA B", 4000))
        with mock.patch.object(main, "_indice_mismo_producto", return_value=ind), \
                mock.patch.object(main.cliente_bq, "query", side_effect=AssertionError("consulto")):
            r = TestClient(main.app).post("/api/mismo-producto/parecidos", json={"ids": ["1"], "cadenas": ["Dia"]})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["productos"][0]["parecidos"][0]["precios"], {"Dia": 4000})

    def test_hasta_cincuenta_codigos(self):
        r = TestClient(main.app).post("/api/mismo-producto/parecidos", json={"ids": ["1"] * 51, "cadenas": ["Dia"]})
        self.assertEqual(r.status_code, 422)


if __name__ == "__main__":
    unittest.main()
