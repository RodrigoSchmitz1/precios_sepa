"""Pruebas sin red de ultimos_de_ausentes.py (openspec ultimo-precio-de-un-super-ausente)."""

import contextlib
import csv
import gzip
import io
import tempfile
import unittest
import zipfile
from datetime import date
from pathlib import Path
from unittest import mock

from google.cloud.exceptions import NotFound

import ingesta_backfill
import ultimos_de_ausentes as ausentes

FECHA = date(2026, 12, 19)
AYER = date(2026, 12, 31)
COLUMNAS_ZIP = ["id_comercio", "id_bandera", "id_sucursal", "id_producto", "productos_ean",
                "productos_descripcion", "productos_precio_lista", "productos_leyenda_promo1"]


def armar_zip(carpeta):
    interno = io.BytesIO()
    filas = ["|".join(COLUMNAS_ZIP),
             "12|1|40|779|1|YERBA 500 G|3000|DEL 03/12/2026 AL 28/02/2027",
             "12|2|41|779|1|DE OTRA BANDERA|3000|",
             "Ultima actualizacion: 2026-12-19"]
    with zipfile.ZipFile(interno, "w") as z:
        z.writestr("productos.csv", "\n".join(filas))
    ruta = Path(carpeta) / "sepa_2026-12-19.zip"
    with zipfile.ZipFile(ruta, "w") as z:
        z.writestr("2026-12-19/sepa_1_comercio-sepa-12_2026-12-19_09-05-10.zip", interno.getvalue())
        z.writestr("2026-12-19/sepa_1_comercio-sepa-120_2026-12-19_09-05-10.zip", b"no es de coto")
    return ruta


class ClienteFalso:
    def __init__(self, filas_ausentes, cargadas=None):
        self.ausentes, self.cargadas, self.subidas = filas_ausentes, cargadas, []

    def list_rows(self, tabla, selected_fields=None):
        if tabla == ausentes.TABLA_AUSENTES:
            return self.ausentes
        if self.cargadas is None:
            raise NotFound("sin tabla")
        return [{"cadena": c, "fecha_datos": f} for c, f in self.cargadas]

    def load_table_from_file(self, archivo, tabla, job_config):
        with gzip.open(archivo, "rt", encoding="utf-8", newline="") as f:
            self.subidas.append(list(csv.DictReader(f, delimiter="|")))
        return mock.Mock(output_rows=len(self.subidas[-1]))

    def get_table(self, tabla):
        return mock.Mock(expires=None)


def fila(cadena="Coto", ultimo=FECHA, fecha_datos=AYER):
    return {"cadena": cadena, "ultimo_precio": ultimo, "fecha_datos": fecha_datos}


class UltimosDeAusentes(unittest.TestCase):
    def setUp(self):
        self.carpeta = tempfile.TemporaryDirectory()
        self.addCleanup(self.carpeta.cleanup)
        self.salida = io.StringIO()

    def procesar(self, cliente, **kw):
        with contextlib.redirect_stdout(self.salida):
            return ausentes.procesar(cliente, carpeta=self.carpeta.name, **kw)

    def test_sube_solo_las_filas_de_esa_cadena(self):
        armar_zip(self.carpeta.name)
        cliente = ClienteFalso([fila()])
        self.assertEqual(self.procesar(cliente), [("Coto", FECHA)])
        [filas] = cliente.subidas
        self.assertEqual([f["productos_descripcion"] for f in filas], ["YERBA 500 G"])
        self.assertEqual((filas[0]["cadena"], filas[0]["fecha_datos"]), ("Coto", "2026-12-19"))
        self.assertEqual(filas[0]["productos_marca"], "")

    def test_sin_zip_lo_dice_y_no_carga(self):
        cliente = ClienteFalso([fila()])
        self.assertEqual(self.procesar(cliente), [])
        self.assertEqual(cliente.subidas, [])
        self.assertIn("sin los ultimos precios de Coto", self.salida.getvalue())

    def test_lo_ya_cargado_no_se_vuelve_a_subir(self):
        armar_zip(self.carpeta.name)
        cliente = ClienteFalso([fila()], cargadas=[("Coto", FECHA)])
        self.assertEqual(self.procesar(cliente), [])
        self.assertEqual(cliente.subidas, [])

    def test_solo_las_ausentes_de_la_ultima_corrida(self):
        filas = [fila(), fila("Comodin", date(2026, 11, 1), date(2026, 11, 20))]
        self.assertEqual(ausentes.ausentes_actuales(filas), [("Coto", FECHA)])

    def test_simular_no_escribe(self):
        armar_zip(self.carpeta.name)
        cliente = ClienteFalso([fila()])
        self.assertEqual(self.procesar(cliente, simular=True), [])
        self.assertEqual(cliente.subidas, [])

    def test_una_falla_no_corta_la_carga_del_dia(self):
        with mock.patch.object(ingesta_backfill, "correr_codigo", return_value=1), \
                contextlib.redirect_stdout(self.salida):
            self.assertFalse(ingesta_backfill.ultimos_precios_de_ausentes())
        self.assertIn("ATENCION", self.salida.getvalue())
        with mock.patch.object(ingesta_backfill, "correr_codigo", side_effect=OSError("disco")), \
                contextlib.redirect_stdout(self.salida):
            self.assertFalse(ingesta_backfill.ultimos_precios_de_ausentes())


if __name__ == "__main__":
    unittest.main()
