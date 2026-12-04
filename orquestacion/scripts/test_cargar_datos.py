"""
Tests de la reparacion de renglones partidos (2026-11-23), sin BigQuery.

    cd orquestacion/scripts && python -m unittest test_cargar_datos -v
"""

import os
import tempfile
import unittest
from unittest import mock
import sys
import types

# cargar_datos importa google.cloud al cargarse; para probar una funcion pura
# alcanza con reemplazarlo si no esta instalado.
try:
    import google.cloud.bigquery  # noqa: F401
except ImportError:  # pragma: no cover
    google = types.ModuleType("google")
    cloud = types.ModuleType("google.cloud")
    cloud.bigquery = types.ModuleType("google.cloud.bigquery")
    excepciones = types.ModuleType("google.cloud.exceptions")
    excepciones.NotFound = Exception
    sys.modules.update({"google": google, "google.cloud": cloud, "google.cloud.bigquery": cloud.bigquery,
                        "google.cloud.exceptions": excepciones})

import gzip

from datetime import date

from cargar_datos import (SALIDA_FALLO_MAYORISTAS, cargar_productos_mayoristas, carpetas_de_comercios, comercios_repetidos, columnas_mayoristas, consulta_reconstruccion,
                          escribir_csv_mayoristas, escribir_csv_productos, parsear_argumentos, reparar_renglones)

ENCABEZADO = b"id_comercio|id_sucursal|nombre|latitud|observaciones|barrio|provincia"


def archivo(contenido: bytes) -> str:
    f = tempfile.NamedTemporaryFile(delete=False, suffix=".csv")
    f.write(contenido)
    f.close()
    return f.name


def leer(ruta: str) -> list[bytes]:
    with open(ruta, "rb") as f:
        return f.read().split(b"\n")


class TestRepararRenglones(unittest.TestCase):
    def test_une_un_renglon_partido_en_observaciones(self):
        ruta = archivo(ENCABEZADO + b"\r\n"
                       b"6|1|Maxi Comodin|-24.24|abre a las 8\r\n"
                       b"y cierra a las 22|Centro|AR-Y\r\n"
                       b"6|2|Comodin 2|-24.19||Norte|AR-Y\r\n")
        reparado = reparar_renglones(ruta)
        self.assertNotEqual(reparado, ruta)
        lineas = [l for l in leer(reparado) if l.strip()]
        self.assertEqual(len(lineas), 3)
        self.assertEqual(lineas[1].count(b"|"), 6)
        self.assertIn(b"abre a las 8 y cierra a las 22|Centro|AR-Y", lineas[1])
        self.assertTrue(lineas[2].startswith(b"6|2|"))
        os.remove(reparado)
        os.remove(ruta)

    def test_sin_renglones_partidos_devuelve_el_mismo_archivo(self):
        ruta = archivo(ENCABEZADO + b"\n6|1|A|-24.2||Centro|AR-Y\n6|2|B|-24.1||Norte|AR-Y\n")
        self.assertEqual(reparar_renglones(ruta), ruta)
        os.remove(ruta)

    def test_no_une_la_fila_final_de_metadata(self):
        ruta = archivo(ENCABEZADO + b"\n6|1|A|-24.2||Centro|AR-Y\n\xdaltima actualizaci\xf3n: 2026-11-21\n")
        self.assertEqual(reparar_renglones(ruta), ruta)
        os.remove(ruta)

    def test_no_pasa_de_la_cantidad_de_campos(self):
        # Un renglon corto seguido de uno completo no se unen: quedarian con mas campos.
        ruta = archivo(ENCABEZADO + b"\n6|1|A\n6|2|B|-24.1||Norte|AR-Y\n")
        self.assertEqual(reparar_renglones(ruta), ruta)
        os.remove(ruta)

    def test_respeta_la_codificacion(self):
        ruta = archivo(ENCABEZADO + b"\n6|1|Comod\xedn|-24.2|nota\nsigue|Centro|AR-Y\n")
        reparado = reparar_renglones(ruta)
        self.assertIn(b"Comod\xedn|-24.2|nota sigue|Centro|AR-Y", leer(reparado)[1])
        os.remove(reparado)
        os.remove(ruta)


COLUMNAS = ["id_comercio", "id_sucursal", "id_producto", "productos_marca", "productos_precio_lista",
            "productos_leyenda_promo2", "fecha_datos"]


def productos(nombre: str, contenido: str) -> str:
    carpeta = tempfile.mkdtemp()
    ruta = os.path.join(carpeta, nombre)
    with open(ruta, "w", encoding="utf-8") as f:
        f.write(contenido)
    return ruta


def armar(archivos):
    salida = os.path.join(tempfile.mkdtemp(), "salida.csv.gz")
    escritas, descartadas, vacias = escribir_csv_productos(archivos, date(2026, 11, 21), COLUMNAS, salida)
    with gzip.open(salida, "rt", encoding="utf-8") as f:
        return escritas, f.read().splitlines()


class TestColumnasDeProductos(unittest.TestCase):
    def test_columna_opcional_que_falta_queda_vacia(self):
        a = productos("a.csv", "id_comercio|id_sucursal|id_producto|productos_marca|productos_precio_lista|productos_leyenda_promo2\n"
                               "2|1|779|Marca|100|2x1\n")
        b = productos("b.csv", "id_comercio|id_sucursal|id_producto|productos_marca|productos_precio_lista\n20|5|780|Otra|200\n")
        escritas, lineas = armar([a, b])
        self.assertEqual(escritas, 2)
        self.assertEqual(lineas[2], "20|5|780|Otra|200||2026-11-21")

    def test_nombres_con_espacios_o_mayusculas(self):
        a = productos("a.csv", " ID_Comercio |id_sucursal|id_producto|productos_marca|Productos_Precio_Lista |productos_leyenda_promo2\n"
                               "47|1|781|M|300|\n")
        escritas, lineas = armar([a])
        self.assertEqual(lineas[1], "47|1|781|M|300||2026-11-21")

    def test_sin_una_obligatoria_se_saltea_solo_ese_comercio(self):
        a = productos("a.csv", "id_comercio|id_sucursal|id_producto|productos_marca|productos_precio_lista|productos_leyenda_promo2\n"
                               "2|1|779|Marca|100|\n")
        b = productos("b.csv", "id_comercio|id_sucursal|id_producto|productos_marca\n20|5|780|Otra\n")
        escritas, lineas = armar([a, b])
        self.assertEqual(escritas, 1)
        self.assertEqual(len(lineas), 2)


# Encabezado real de SEPA mayoristas (Maxiconsumo, 2026-11-25), con BOM.
ENCABEZADO_MAYORISTA = (
    "﻿id_comercio|id_bandera|id_sucursal|id_producto|productos_ean|id_dun_14|productos_descripcion|"
    "productos_marca|precio_unitario_bulto_por_unidad_venta_con_iva|precio_unitario_bulto_por_unidad_venta_sin_iva|"
    "unidad_venta|precio_bulto_con_iva|precio_bulto_sin_iva|productos_precio_unitario_con_iva_promo1|"
    "productos_precio_unitario_sin_iva_promo1|productos_leyenda_promo1|productos_precio_unitario_con_iva_promo2|"
    "productos_precio_unitario_sin_iva_promo2|productos_leyenda_promo2"
)


def armar_mayoristas(archivos):
    salida = os.path.join(tempfile.mkdtemp(), "salida.csv.gz")
    escritas, descartadas, vacias = escribir_csv_mayoristas(archivos, date(2026, 11, 25), salida)
    with gzip.open(salida, "rt", encoding="utf-8") as f:
        lineas = f.read().splitlines()
    encabezado = lineas[0].split("|")
    return escritas, descartadas, [dict(zip(encabezado, l.split("|"))) for l in lineas[1:]]


class TestProductosMayoristas(unittest.TestCase):
    def test_bulto_de_12(self):
        a = productos("productos.csv", ENCABEZADO_MAYORISTA + "\r\n"
                      "63|1|1|4005900130785|1|17319470075600|ANT.FEM NIVEA ROL.PRO.CAR 50 ml|NIVEA|1979.87|1636.26|12|"
                      "23758.44|19635.12||||||\r\n")
        escritas, _, filas = armar_mayoristas([a])
        self.assertEqual(escritas, 1)
        fila = filas[0]
        self.assertEqual(fila["productos_precio_lista"], "1979.87")
        self.assertEqual(fila["unidades_bulto"], "12")
        self.assertEqual(fila["precio_bulto"], "23758.44")
        self.assertEqual(fila["precio_unitario_sin_iva"], "1636.26")
        self.assertEqual(fila["id_dun_14"], "17319470075600")
        # Sin gramos en la fuente: "1 UNI" para que stg_productos lea el tamaño de la descripcion.
        self.assertEqual((fila["productos_cantidad_presentacion"], fila["productos_unidad_medida_presentacion"]),
                         ("1", "UNI"))
        self.assertEqual(fila["fecha_datos"], "2026-11-25")
        self.assertEqual(list(fila), columnas_mayoristas() + ["fecha_datos"])

    def test_venta_por_unidad(self):
        a = productos("productos.csv", ENCABEZADO_MAYORISTA + "\n"
                      "61|1|1|7794000006012|1|17794000006012|KETCHUP FANACOA|Sin marca|14900|12314.05|1|14900|12314.05||||||\n")
        _, _, filas = armar_mayoristas([a])
        self.assertEqual(filas[0]["productos_precio_lista"], filas[0]["precio_bulto"])

    def test_promo_en_cero_es_sin_promo_y_la_leyenda_en_blanco_queda_vacia(self):
        # La Agricola Regional publica 0.00 y una leyenda de un espacio en todos sus productos.
        a = productos("productos.csv", ENCABEZADO_MAYORISTA + "\n"
                      "70|1|1|7790900015909|1|07790900015909|ABSORBE OLORES|IBERIA|7250.00|5991.74|1|7250.00|5991.74|"
                      "0.00|0.00| |0.00|0.00| \n")
        _, _, filas = armar_mayoristas([a])
        fila = filas[0]
        for columna in ("productos_precio_unitario_promo1", "promo1_sin_iva", "productos_leyenda_promo1",
                        "productos_precio_unitario_promo2", "promo2_sin_iva", "productos_leyenda_promo2"):
            self.assertEqual(fila[columna], "", columna)

    def test_promo_de_verdad_se_conserva(self):
        a = productos("productos.csv", ENCABEZADO_MAYORISTA + "\n"
                      "64|1|2|7790001|1|1779|GALLETITAS|MARCA|1000|826.45|6|6000|4958.68|900|743.80|LLEVANDO 2|||\n")
        _, _, filas = armar_mayoristas([a])
        self.assertEqual(filas[0]["productos_precio_unitario_promo1"], "900")
        self.assertEqual(filas[0]["productos_leyenda_promo1"], "LLEVANDO 2")

    def test_el_pie_de_archivo_sin_salto_de_linea_no_entra(self):
        a = productos("productos.csv", ENCABEZADO_MAYORISTA + "\n"
                      "63|1|1|7793253005863|1|17805025697286|LAVAND. AYUDIN|AYUDIN|3719.88|3074.28|15|55798.20|46114.20||||||\n"
                      "\nÚltima actualización: 2026-11-24T20:40:06-03:00")
        escritas, descartadas, filas = armar_mayoristas([a])
        self.assertEqual((escritas, descartadas), (1, 1))

    def test_un_comercio_con_el_esquema_minorista_se_saltea(self):
        # El comercio 68: esquema minorista y sin filas; no corta la carga de los demas.
        a = productos("productos.csv", "id_comercio|id_bandera|id_sucursal|id_producto|productos_precio_lista\n")
        b = productos("productos.csv", ENCABEZADO_MAYORISTA + "\n"
                      "66|1|1|0000000081744|1|81744|FW canopla|FW|10647.99|8799.99|48|511103.52|422399.52||||||\n")
        escritas, _, filas = armar_mayoristas([a, b])
        self.assertEqual(escritas, 1)
        self.assertEqual(filas[0]["id_comercio"], "66")


class TestDimensionesConLosDosDatasets(unittest.TestCase):
    def test_entran_las_carpetas_de_mayoristas_que_hay_en_disco(self):
        base = tempfile.mkdtemp()
        for carpeta in ("mayorista61", "mayorista70", "mayorista_x", "sepa10"):
            os.makedirs(os.path.join(base, carpeta))
        carpetas = carpetas_de_comercios(base)
        self.assertIn(("sepa10", "10"), carpetas)
        self.assertEqual([c for c in carpetas if c[0].startswith("mayorista")],
                         [("mayorista61", "61"), ("mayorista70", "70")])

    def test_un_mayorista_con_numero_de_minorista_no_entra_y_la_carga_falla(self):
        base = tempfile.mkdtemp()
        for carpeta in ("mayorista10", "mayorista61"):
            os.makedirs(os.path.join(base, carpeta))
        self.assertEqual(comercios_repetidos(base), ["10"])
        self.assertNotIn(("mayorista10", "10"), carpetas_de_comercios(base))
        self.assertIn(("mayorista61", "61"), carpetas_de_comercios(base))
        with self.assertRaisesRegex(RuntimeError, "numero de minorista"):
            cargar_productos_mayoristas(None, date(2026, 11, 25), base=base)

    def test_solo_mayoristas_deja_afuera_las_carpetas_de_minoristas(self):
        # En una carga --solo-mayoristas, un sepaN/ en disco es de otra fecha.
        base = tempfile.mkdtemp()
        for carpeta in ("mayorista61", "sepa10"):
            os.makedirs(os.path.join(base, carpeta))
        self.assertEqual(carpetas_de_comercios(base, solo_mayoristas=True), [("mayorista61", "61")])

    def test_la_dimension_de_solo_mayoristas_no_pisa_la_foto_anterior(self):
        # 03-12-2026: los mayoristas que entraban por --solo-mayoristas quedaban
        # sin comercio ni sucursales. Ahora se suman, sin volver a copiar la foto
        # de ayer (borraria los cambios del dia) y sin tocar a los minoristas.
        import cargar_datos
        base = tempfile.mkdtemp()
        for carpeta in ("mayorista61", "sepa10"):
            os.makedirs(os.path.join(base, carpeta))
            with open(os.path.join(base, carpeta, "comercio.csv"), "w") as f:
                f.write("id_comercio|id_bandera\n1|1\n")
        cliente = mock.MagicMock()
        cliente.load_table_from_file.return_value.output_rows = 1
        with mock.patch.object(cargar_datos, "preservar_foto_anterior") as foto, \
             mock.patch.object(cargar_datos, "existe_tabla", return_value=True), \
             mock.patch.object(cargar_datos, "config_carga"), \
             mock.patch.object(cargar_datos.bigquery, "WriteDisposition", create=True), \
             mock.patch.object(cargar_datos.bigquery, "QueryJobConfig", create=True), \
             mock.patch.object(cargar_datos.bigquery, "ArrayQueryParameter", create=True) as presentes:
            cargar_datos.cargar_dimension(cliente, "comercio", base=base, solo_mayoristas=True)
        foto.assert_not_called()
        self.assertEqual(cliente.load_table_from_file.call_count, 1)
        self.assertEqual(presentes.call_args.args, ("presentes", "STRING", ["61"]))

    def test_la_carga_solo_mayoristas_suma_las_dos_dimensiones(self):
        import cargar_datos
        with mock.patch.object(cargar_datos.bigquery, "Client", create=True), \
             mock.patch.object(cargar_datos, "cargar_productos_mayoristas", return_value=1), \
             mock.patch.object(cargar_datos, "cargar_dimension") as dimension:
            self.assertEqual(cargar_datos.main(["--fecha", "2026-12-02", "--solo-mayoristas"]), 0)
            self.assertEqual([(c.args[1], c.kwargs) for c in dimension.call_args_list],
                             [("sucursales", {"solo_mayoristas": True, "fecha": date(2026, 12, 2)}),
                              ("comercio", {"solo_mayoristas": True, "fecha": date(2026, 12, 2)})])
            dimension.reset_mock()
            # Una carga de validacion a otra tabla no toca las dimensiones de prod.
            cargar_datos.main(["--fecha", "2026-12-02", "--solo-mayoristas", "--destino-mayoristas", "p.d.t"])
            dimension.assert_not_called()

    def test_una_sucursal_cerrada_ese_dia_se_conserva(self):
        # 03-12-2026: Cooperativa Obrera publica los domingos solo las abiertas.
        consulta = consulta_reconstruccion("p.sepa.sucursales", "p.sepa.sucursales_landing", "domingo")
        self.assertIn("LOWER(TRIM(d.sucursales_domingo_horario_atencion)) = 'cerrado'", consulta)
        # Solo si hoy no vino: la que vino se reemplaza por la fila nueva.
        self.assertIn("NOT EXISTS", consulta)
        self.assertIn("l.id_sucursal = d.id_sucursal", consulta)
        # Sigue conservando los comercios que no vinieron y descartando la metadata.
        self.assertIn("d.id_comercio NOT IN UNNEST(@presentes)", consulta)
        self.assertIn("REGEXP_CONTAINS(d.id_comercio, r'^[0-9]+$')", consulta)

    def test_sin_dia_no_hay_regla_de_cerradas_y_un_dia_raro_falla(self):
        self.assertNotIn("horario_atencion", consulta_reconstruccion("p.sepa.comercio", "p.sepa.comercio_landing"))
        with self.assertRaises(ValueError):
            consulta_reconstruccion("p.sepa.sucursales", "p.sepa.sucursales_landing", "domingo; DROP")

    def test_la_regla_de_cerradas_usa_el_dia_de_la_fecha_y_solo_en_sucursales(self):
        import cargar_datos
        base = tempfile.mkdtemp()
        os.makedirs(os.path.join(base, "sepa13"))
        for tabla in ("sucursales", "comercio"):
            with open(os.path.join(base, "sepa13", f"{tabla}.csv"), "w") as f:
                f.write("id_comercio|id_bandera\n13|1\n")
        consultas = {}
        for tabla in ("sucursales", "comercio"):
            cliente = mock.MagicMock()
            cliente.load_table_from_file.return_value.output_rows = 1
            with mock.patch.object(cargar_datos, "COMERCIOS", ["sepa13"]),                  mock.patch.object(cargar_datos, "preservar_foto_anterior"),                  mock.patch.object(cargar_datos, "existe_tabla", return_value=True),                  mock.patch.object(cargar_datos, "config_carga"),                  mock.patch.object(cargar_datos.bigquery, "WriteDisposition", create=True),                  mock.patch.object(cargar_datos.bigquery, "QueryJobConfig", create=True),                  mock.patch.object(cargar_datos.bigquery, "ArrayQueryParameter", create=True):
                cargar_datos.cargar_dimension(cliente, tabla, base=base, fecha=date(2026, 11, 29))
            consultas[tabla] = cliente.query.call_args_list[0].args[0]
        self.assertIn("sucursales_domingo_horario_atencion", consultas["sucursales"])  # 29-11 fue domingo
        self.assertNotIn("horario_atencion", consultas["comercio"])

    def test_la_reconstruccion_conserva_todo_comercio_numerico_que_no_vino(self):
        # No una lista fija: con la de minoristas, cargar un dataset borraria al otro.
        consulta = consulta_reconstruccion("p.sepa.sucursales", "p.sepa.sucursales_landing")
        self.assertIn("NOT IN UNNEST(@presentes)", consulta)
        self.assertIn("REGEXP_CONTAINS(d.id_comercio, r'^[0-9]+$')", consulta)
        self.assertNotIn("@ausentes", consulta)


class TestArgumentos(unittest.TestCase):
    def test_solo_mayoristas(self):
        fecha, args = parsear_argumentos(["--fecha", "2026-11-24", "--solo-mayoristas"])
        self.assertEqual(fecha, date(2026, 11, 24))
        self.assertTrue(args.solo_mayoristas)

    def test_por_defecto_carga_todo(self):
        _, args = parsear_argumentos(["--fecha", "2026-11-24"])
        self.assertFalse(args.solo_mayoristas)
        self.assertNotEqual(SALIDA_FALLO_MAYORISTAS, 1)

    def test_ingesta_backfill_lee_el_mismo_codigo_de_falla_de_mayoristas(self):
        # ingesta_backfill lo copia en vez de importarlo; si cambia uno solo,
        # una falla de mayoristas se leeria como falla de minoristas.
        import ingesta_backfill
        self.assertEqual(ingesta_backfill.SALIDA_FALLO_MAYORISTAS, SALIDA_FALLO_MAYORISTAS)


if __name__ == "__main__":
    unittest.main()


class TestTiendasOnline(unittest.TestCase):
    """openspec sumar-monarca: lo que deja descargar_monarca.py llega igual al formato de carga."""

    def setUp(self):
        self.base = tempfile.mkdtemp()

    def test_csv_de_monarca_al_formato_de_carga(self):
        import csv as _csv
        import descargar_monarca as dm
        from datetime import datetime
        from cargar_datos import COLUMNAS_PRODUCTOS, escribir_csv_tiendas_online
        filas = dm.convertir([{"barcode": "7793704000911", "price": 2699, "presentation": "500grs",
                               "description": "YERBA SUAVE", "brand": "PLAYADITO", "promotions": []}],
                             [("1", "1"), ("1", "2")], datetime(2026, 12, 3, 12, tzinfo=dm.HORA_ARGENTINA))
        os.makedirs(os.path.join(self.base, "tiendas_online", "monarca"))
        origen = os.path.join(self.base, "tiendas_online", "monarca", "productos.csv")
        dm.escribir_csv(filas, __import__("pathlib").Path(origen))
        ruta = os.path.join(self.base, "salida.csv.gz")
        self.assertEqual(escribir_csv_tiendas_online([origen], date(2026, 12, 3), ruta), 2)
        with gzip.open(ruta, "rt", encoding="utf-8") as f:
            leidas = list(_csv.DictReader(f, delimiter="|"))
        self.assertEqual(list(leidas[0]), COLUMNAS_PRODUCTOS + ["cadena_online", "descargado_en", "fecha_datos"])
        self.assertEqual((leidas[1]["id_sucursal"], leidas[1]["productos_precio_lista"], leidas[1]["fecha_datos"]),
                         ("2", "2699", "2026-12-03"))

    def test_sepa_con_numero_de_tienda_online(self):
        from cargar_datos import comercios_fuera_de_rango
        os.makedirs(os.path.join(self.base, "mayorista61"))
        self.assertEqual(comercios_fuera_de_rango(self.base), [])
        os.makedirs(os.path.join(self.base, "mayorista9001"))
        self.assertEqual(comercios_fuera_de_rango(self.base), ["9001"])

    def test_sin_descarga_no_carga_nada(self):
        from cargar_datos import cargar_productos_tiendas_online
        cliente = mock.Mock()
        self.assertIsNone(cargar_productos_tiendas_online(cliente, date(2026, 12, 3), base=self.base))
        cliente.load_table_from_file.assert_not_called()

    def test_argumento(self):
        fecha, args = parsear_argumentos(["--fecha", "2026-12-03", "--tiendas-online"])
        self.assertTrue(args.tiendas_online)
