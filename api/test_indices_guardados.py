"""
Tests de los indices guardados ya armados (openspec
mismo-producto-rapido-en-frio), sin red ni BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_indices_guardados -v
"""

import io
import os
import unittest
import urllib.error
from contextlib import redirect_stdout
from datetime import datetime, timezone
from unittest import mock

import indices_guardados
import main
import mismo_producto
import vidriera_guardada


class Almacen:
    """Lo que responde urlopen: el token y un bucket en memoria."""

    def __init__(self):
        self.objetos, self.falla = {}, None

    def __call__(self, url, encabezados, cuerpo=None, espera=None):
        if url.startswith("http://metadata"):
            return b'{"access_token": "t"}'
        if self.falla:
            raise self.falla
        if cuerpo is not None:
            self.objetos[url.split("name=")[1]] = cuerpo
            return b"{}"
        nombre = url.split("/o/")[1].split("?")[0]
        if nombre not in self.objetos:
            raise urllib.error.HTTPError(url, 404, "no esta", {}, None)
        return self.objetos[nombre]


def fila(cadena, precio):
    return {
        "id_producto": "7790", "descripcion": "Café torrado 500 g", "marca": "La Virginia", "categoria": "Cafe",
        "cadenas": 2, "empresas": 2, "precio_mas_bajo": 100.0, "precio_mas_alto": 120.0, "diferencia_pct": 20.0,
        "fecha_datos": "2026-12-13", "cadena": cadena, "precio_mediano": precio, "precio_minimo": precio,
        "precio_maximo": precio, "sucursales": 3, "cantidad_normalizada": 0.5, "unidad_normalizada": "kg",
    }


CAMBIO = {"id_producto": "7790", "cadena": "Dia", "precio_anterior": 90.0, "fecha_cambio": "2026-12-10",
          "cambio_pct": 11.0}


class MismoProducto(unittest.TestCase):
    def setUp(self):
        self.almacen = Almacen()
        self.fecha = datetime(2026, 12, 13, 12, tzinfo=timezone.utc)
        self.lecturas = 0
        self.cambios = [CAMBIO]
        cliente = mock.Mock()
        cliente.get_table.side_effect = lambda tabla: mock.Mock(modified=self.fecha)
        cliente.query.side_effect = AssertionError("no tiene que consultar")
        self.cliente = cliente
        for parche in (
            mock.patch.dict(os.environ, {"BUCKET_VIDRIERA": "b", "K_REVISION": "r1"}),
            mock.patch.object(vidriera_guardada, "_pedir", self.almacen),
            mock.patch.object(main, "cliente_bq", cliente),
            mock.patch.object(main, "leer_tabla", self.leer_tabla),
            mock.patch.dict(main._cache, clear=True),
            mock.patch.dict(main._fechas_en_memoria, clear=True),
            mock.patch.dict(main._turnos, clear=True),
        ):
            parche.start()
            self.addCleanup(parche.stop)

    def leer_tabla(self, tabla, campos=None):
        if tabla.endswith("mart_cambio_precio"):
            return iter(self.cambios)
        self.lecturas += 1
        return iter([fila("Dia", 100.0), fila("Vea", 120.0)])

    def instancia_nueva(self):
        main._cache.clear()
        with redirect_stdout(io.StringIO()) as salida:
            indice = main._indice_mismo_producto()
        return indice, salida.getvalue()

    def test_la_segunda_instancia_carga_lo_guardado_y_responde_igual(self):
        armado, _ = self.instancia_nueva()
        cargado, _ = self.instancia_nueva()
        self.assertEqual(self.lecturas, 1)
        self.assertEqual(cargado, armado)
        self.assertEqual(mismo_producto.detalle(cargado, "7790"), mismo_producto.detalle(armado, "7790"))
        self.assertEqual(mismo_producto.buscar(cargado, "cafe"), mismo_producto.buscar(armado, "cafe"))

    def test_con_datos_nuevos_arma_de_nuevo(self):
        self.instancia_nueva()
        self.fecha = datetime(2026, 12, 14, 12, tzinfo=timezone.utc)
        self.instancia_nueva()
        self.instancia_nueva()
        self.assertEqual(self.lecturas, 2)

    def test_un_objeto_danado_o_el_almacen_caido_arman_y_avisan(self):
        self.instancia_nueva()
        for nombre in self.almacen.objetos:
            self.almacen.objetos[nombre] = b"roto"
        indice, salida = self.instancia_nueva()
        self.assertIn("7790", indice)
        self.assertIn("No se pudo leer el indice guardado", salida)
        self.almacen.falla = TimeoutError("sin respuesta")
        indice, salida = self.instancia_nueva()
        self.assertIn("7790", indice)
        self.assertIn("No se pudo guardar el indice", salida)

    def test_sin_bucket_no_pide_nada(self):
        del os.environ["BUCKET_VIDRIERA"]
        self.instancia_nueva()
        self.instancia_nueva()
        self.assertEqual(self.lecturas, 2)
        self.assertEqual(self.almacen.objetos, {})
        self.cliente.get_table.assert_not_called()

    def test_sin_cambios_de_precio_no_se_guarda(self):
        self.cambios = []
        self.instancia_nueva()
        self.assertEqual(self.almacen.objetos, {})

    def test_el_pedido_del_pipeline_renueva_una_instancia_con_datos_viejos(self):
        with mock.patch.object(main, "_indice_sucursales", lambda: {}), redirect_stdout(io.StringIO()):
            main.renovar_indices()
            main.renovar_indices()
            self.assertEqual(self.lecturas, 1)
            self.fecha = datetime(2026, 12, 14, 12, tzinfo=timezone.utc)
            main._fechas_en_memoria["sucursales"] = [self.fecha.isoformat()]
            self.assertEqual(main.renovar_indices(), {"al_dia": True})
        self.assertEqual(self.lecturas, 2)


class Modulo(unittest.TestCase):
    def test_conserva_conjuntos_y_tuplas(self):
        almacen = Almacen()
        with mock.patch.dict(os.environ, {"BUCKET_VIDRIERA": "b"}), \
                mock.patch.object(vidriera_guardada, "_pedir", almacen):
            valor = {"a": {("x", 1)}, "b": ("y", 2.5), "c": None}
            indices_guardados.guardar("n", ["f"], valor)
            self.assertEqual(indices_guardados.leer("n", ["f"]), valor)
            self.assertIsNone(indices_guardados.leer("n", ["otra"]))


if __name__ == "__main__":
    unittest.main()
