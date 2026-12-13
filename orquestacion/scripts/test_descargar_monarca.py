"""
Pruebas de la descarga de Monarca (openspec sumar-monarca), sin red.

    cd orquestacion/scripts && python -m unittest test_descargar_monarca -v

Los productos imitan la respuesta real de /api/products/search del 03-12-2026.
"""

import csv
import json
import tempfile
import unittest
from datetime import date, datetime
from pathlib import Path

import descargar_monarca as dm

AHORA = datetime(2026, 12, 3, 12, 0, tzinfo=dm.HORA_ARGENTINA)
SUCURSALES = [("1", "1"), ("1", "2"), ("1", "3"), ("1", "4")]


def promo(tipo, unit, total, desde="02/12/2026 22:15:00", hasta="13/12/2026 22:15:59", content="PROMO"):
    return {"type": tipo, "fromDate": desde, "dateTo": hasta, "unitPrice": unit, "totalPrice": total,
            "content": content, "description": "X"}


def producto(barcode="7793704000911", price=2699, presentation="500grs", promotions=(),
             description="YERBA SUAVE", brand="PLAYADITO"):
    return {"id": 1, "barcode": barcode, "price": price, "presentation": presentation,
            "description": description, "brand": brand, "promotions": list(promotions)}


class TestEan(unittest.TestCase):
    def test_productos_que_quedan_afuera(self):
        # Spec: ESPARRAGOS con 819, bolsa con 0000000917799, pesable con 2...
        for codigo in ["819", "0000000917799", "2000123000004", "", None, "77937040009"]:
            self.assertFalse(dm.es_ean_de_fabricante(codigo), codigo)

    def test_ean_valido(self):
        self.assertTrue(dm.es_ean_de_fabricante("7793704000911"))
        self.assertTrue(dm.es_ean_de_fabricante("77900010"))


class TestPresentacion(unittest.TestCase):
    def test_gramos(self):
        self.assertEqual(dm.presentacion_sepa("500grs"), ("500", "GR"))

    def test_litros_con_espacio_y_coma(self):
        self.assertEqual(dm.presentacion_sepa(" 1,5lts"), ("1.5", "LT"))

    def test_otras(self):
        self.assertEqual(dm.presentacion_sepa("1kg"), ("1", "KG"))
        self.assertEqual(dm.presentacion_sepa("900ml"), ("900", "ML"))
        self.assertEqual(dm.presentacion_sepa("2lt"), ("2", "LT"))

    def test_sin_reconocer_queda_1_uni(self):
        for texto in ["6uds", "50mts", "", None, "pack x3", "0grs"]:
            self.assertEqual(dm.presentacion_sepa(texto), ("1", "UNI"), texto)


class TestPromos(unittest.TestCase):
    def test_porcentaje_simple(self):
        p = producto(price=16990, promotions=[promo("PERCENTAGE_OFF", "12742.50", "12742.50",
                                                    content="PRODUCTO EN PROMO 25% DE DESCUENTO")])
        self.assertEqual(dm.promos_vigentes(p, AHORA), [(12742.5, "PRODUCTO EN PROMO 25% DE DESCUENTO")])

    def test_nxm(self):
        p = producto(price=2899, promotions=[promo("NXM", "1932.67", "5798.00",
                                                   content="COMPRA 3 PRODUCTOS IGUALES Y SOLO PAGAS 2")])
        self.assertEqual(dm.promos_vigentes(p, AHORA), [(1932.67, "COMPRA 3 PRODUCTOS IGUALES Y SOLO PAGAS 2")])

    def test_segunda_al_50(self):
        p = producto(price=2890, promotions=[promo("PERCENTAGE_N_OFF", "2167.50", "4335.00")])
        self.assertEqual(dm.promos_vigentes(p, AHORA)[0][0], 2167.5)

    def test_pxq_usa_el_total(self):
        # En PXQ unitPrice es el de lista y el precio especial es totalPrice.
        p = producto(price=24999, promotions=[promo("PXQ", "24999.00", "17900.00")])
        self.assertEqual(dm.promos_vigentes(p, AHORA)[0][0], 17900.0)

    def test_vencida_y_futura_quedan_afuera(self):
        p = producto(promotions=[
            promo("PERCENTAGE_OFF", "2000", "2000", desde="01/12/2026 00:00:00", hasta="02/12/2026 23:59:59"),
            promo("PERCENTAGE_OFF", "2000", "2000", desde="05/12/2026 00:00:00", hasta="06/12/2026 23:59:59"),
        ])
        self.assertEqual(dm.promos_vigentes(p, AHORA), [])

    def test_promo_que_no_baja_el_precio_no_cuenta(self):
        p = producto(price=2699, promotions=[promo("PERCENTAGE_OFF", "2699", "2699")])
        self.assertEqual(dm.promos_vigentes(p, AHORA), [])

    def test_hasta_dos_en_orden(self):
        p = producto(price=3000, promotions=[promo("PERCENTAGE_OFF", str(v), str(v)) for v in (2500, 2400, 2300)])
        self.assertEqual([x[0] for x in dm.promos_vigentes(p, AHORA)], [2500.0, 2400.0])


class TestConvertir(unittest.TestCase):
    def test_catalogo_en_4_sucursales(self):
        productos = [producto(), producto(barcode="819"), producto(barcode="7790070433114", price=1711, presentation="1kg")]
        filas = dm.convertir(productos, SUCURSALES, AHORA)
        self.assertEqual(len(filas), 8)
        yerba = [f for f in filas if f["id_producto"] == "7793704000911"]
        self.assertEqual([f["id_sucursal"] for f in yerba], ["1", "2", "3", "4"])
        self.assertEqual({f["productos_precio_lista"] for f in yerba}, {"2699"})
        f = yerba[0]
        self.assertEqual((f["productos_cantidad_presentacion"], f["productos_unidad_medida_presentacion"]), ("500", "GR"))
        self.assertEqual((f["id_comercio"], f["productos_marca"], f["cadena_online"]), ("9001", "PLAYADITO", "monarca"))
        self.assertEqual(f["productos_precio_unitario_promo1"], "")
        self.assertEqual(f["descargado_en"], "2026-12-03 15:00:00")
        self.assertEqual(list(f), dm.COLUMNAS)

    def test_codigo_repetido_entra_una_vez(self):
        filas = dm.convertir([producto(), producto(price=9999)], SUCURSALES, AHORA)
        self.assertEqual({f["productos_precio_lista"] for f in filas}, {"2699"})

    def test_precio_con_decimales(self):
        filas = dm.convertir([producto(price=1234.5)], SUCURSALES, AHORA)
        self.assertEqual(filas[0]["productos_precio_lista"], "1234.5")


class TestHuella(unittest.TestCase):
    def filas(self, productos, ahora=AHORA):
        return dm.convertir(productos, SUCURSALES, ahora)

    def test_igual_salvo_la_hora_de_descarga_y_el_orden(self):
        a = [producto(), producto(barcode="7790070433114")]
        despues = AHORA.replace(hour=18)
        self.assertEqual(dm.huella(self.filas(a)), dm.huella(self.filas(a[::-1], despues)))

    def test_cambia_con_un_precio_o_una_promo(self):
        base = dm.huella(self.filas([producto()]))
        self.assertNotEqual(base, dm.huella(self.filas([producto(price=2700)])))
        con_promo = producto(promotions=[promo("PERCENTAGE_OFF", "2000", "2000")])
        self.assertNotEqual(base, dm.huella(self.filas([con_promo])))


class TestValidar(unittest.TestCase):
    def catalogo(self, n):
        return [producto(barcode=f"779{i:010d}") for i in range(n)]

    def test_completo(self):
        self.assertEqual(dm.validar(self.catalogo(10), 10, ultima_buena=10), 10)

    def test_primera_vez_sin_referencia(self):
        self.assertEqual(dm.validar(self.catalogo(3), 3, ultima_buena=None), 3)

    def test_la_api_devuelve_la_mitad(self):
        with self.assertRaisesRegex(dm.CatalogoInvalido, "trae 34 .* trajo 70"):
            dm.validar(self.catalogo(34), 34, ultima_buena=70)

    def test_la_api_cambio_de_forma(self):
        cat = self.catalogo(5)
        for p in cat:
            del p["barcode"]
        with self.assertRaisesRegex(dm.CatalogoInvalido, "'barcode'"):
            dm.validar(cat, 5, ultima_buena=5)

    def test_total_distinto_de_lo_bajado(self):
        with self.assertRaisesRegex(dm.CatalogoInvalido, "declara 9"):
            dm.validar(self.catalogo(5), 9, ultima_buena=None)


class SesionFalsa:
    """Imita requests.Session con paginas armadas."""

    def __init__(self, paginas):
        self.paginas = paginas

    def get(self, url, params=None, **_):
        datos = self.paginas[params["page"]]

        class R:
            def raise_for_status(self):
                pass

            def json(self):
                return datos
        return R()


def pagina(contenido, total, paginas):
    return {"products": {"content": contenido, "totalElements": total, "totalPages": paginas}}


class TestCorrer(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())

    def test_dos_paginas_escriben_el_csv_y_la_ultima_buena(self):
        sesion = SesionFalsa([pagina([producto()], 2, 2), pagina([producto(barcode="7790070433114")], 2, 2)])
        codigo = dm.correr(date(2026, 12, 3), carpeta=self.tmp, sesion=sesion, ahora=AHORA, pausa=0)
        self.assertEqual(codigo, dm.SALIDA_OK)
        with open(self.tmp / "productos.csv", encoding="utf-8") as f:
            self.assertEqual(len(list(csv.DictReader(f))), 8)
        self.assertEqual(json.loads((self.tmp / "ultima_buena.json").read_text())["con_ean"], 2)
        self.assertTrue((self.tmp / "2026-12-03" / "pagina_1.json").exists())
        self.assertEqual(len((self.tmp / "huella.txt").read_text()), 64)

    def test_incompleto_no_deja_csv(self):
        (self.tmp / "productos.csv").write_text("viejo")
        (self.tmp / "ultima_buena.json").write_text(json.dumps({"con_ean": 100}))
        sesion = SesionFalsa([pagina([producto()], 1, 1)])
        codigo = dm.correr(date(2026, 12, 3), carpeta=self.tmp, sesion=sesion, ahora=AHORA, pausa=0)
        self.assertEqual(codigo, dm.SALIDA_INVALIDA)
        self.assertFalse((self.tmp / "productos.csv").exists())
        self.assertFalse((self.tmp / "huella.txt").exists())
        self.assertIn("100", (self.tmp / "motivo.txt").read_text(encoding="utf-8"))
        self.assertEqual(json.loads((self.tmp / "ultima_buena.json").read_text())["con_ean"], 100)

    def test_respuesta_sin_products(self):
        codigo = dm.correr(date(2026, 12, 3), carpeta=self.tmp, sesion=SesionFalsa([{"error": "x"}]), ahora=AHORA, pausa=0)
        self.assertEqual(codigo, dm.SALIDA_INVALIDA)

    def test_borra_crudos_de_mas_de_7_dias(self):
        (self.tmp / "2026-11-20").mkdir()
        (self.tmp / "2026-12-01").mkdir()
        dm.borrar_crudos_viejos(self.tmp, hoy=date(2026, 12, 3))
        self.assertFalse((self.tmp / "2026-11-20").exists())
        self.assertTrue((self.tmp / "2026-12-01").exists())


class TestSeed(unittest.TestCase):
    def test_sucursales_del_seed(self):
        self.assertEqual(dm.leer_sucursales(), SUCURSALES)


if __name__ == "__main__":
    unittest.main()
