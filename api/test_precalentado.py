"""
Tests del precalentado del arranque (openspec arranque-en-frio-rapido), sin
BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_precalentado -v
"""

import threading
import time
import unittest
from unittest import mock

from fastapi.testclient import TestClient

import main

CARGAS = ("_cargar_indice_mapa", "_cargar_indice_mismo_producto", "_cargar_indice_sucursales")
ORDEN = [
    "mart_mapa_sucursales",
    "mart_mapa_promos",
    "mart_cambio_precio",
    "mart_mismo_producto",
    "mart_precio_categoria_sucursal",
]


class TestPrecalentado(unittest.TestCase):
    def setUp(self):
        self.leidas = []
        self.falla = None
        self.abrir = threading.Event()

        def leer_tabla(tabla, campos=None):
            nombre = tabla.rsplit(".", 1)[-1]
            self.leidas.append(nombre)
            self.abrir.wait(5)
            if nombre == self.falla:
                self.falla = None
                raise RuntimeError("sin red")
            time.sleep(0.02)
            return iter(())

        falsos = [
            mock.patch.object(main, "leer_tabla", leer_tabla),
            mock.patch.object(main.mapa_promos, "armar_indice", lambda s, p: (list(s), list(p), object())),
            mock.patch.object(main.mapa_promos, "lugares", lambda indice, con_cadenas=False: []),
            mock.patch.object(main.mapa_promos, "vidriera", lambda indice, hoy: {"total": 0}),
            mock.patch.object(main.mapa_promos, "cadenas_del_pais", lambda indice, hoy: {}),
            mock.patch.object(main.mismo_producto, "armar_cambios", lambda filas: dict.fromkeys(filas)),
            mock.patch.object(main.mismo_producto, "armar_indice", lambda filas, cambios: list(filas)),
            mock.patch.object(main.precios_por_sucursal, "armar_indice", lambda filas: list(filas)),
        ]
        for falso in falsos:
            falso.start()
            self.addCleanup(falso.stop)
        self.addCleanup(self._olvidar)
        self._olvidar()

    def _olvidar(self):
        for carga in CARGAS:
            main._cache.pop((carga, (), ()), None)
        main._vidriera_nacional.clear()
        main._zonas_armadas.clear()
        main._turnos.clear()

    def _pedir_a_la_vez(self, pedidos):
        hilos = [threading.Thread(target=pedido, daemon=True) for pedido in pedidos]
        for hilo in hilos:
            hilo.start()
        return hilos

    def _terminar(self, hilos):
        self.abrir.set()
        for hilo in hilos:
            hilo.join(5)
            self.assertFalse(hilo.is_alive(), "quedo esperando")

    def test_cada_mart_se_lee_una_vez_y_en_orden_aunque_los_pedidos_lleguen_al_reves(self):
        precalentado = main._arrancar_precalentado()
        pedidos = self._pedir_a_la_vez([
            main._indice_sucursales,
            main._indice_mismo_producto,
            main._vidriera_nacional_al_dia,
            main.obtener_zonas,
            main._indice_mapa,
            main._indice_mismo_producto,
        ])
        self._terminar([precalentado, *pedidos])
        # Las dos del mapa se leen a la vez: entre ellas no hay orden.
        self.assertEqual(sorted(self.leidas[:2]), sorted(ORDEN[:2]))
        self.assertEqual(self.leidas[2:], ORDEN[2:])

    def test_si_una_carga_falla_el_pedido_que_la_necesita_la_reintenta(self):
        self.falla = "mart_mismo_producto"
        precalentado = main._arrancar_precalentado()
        pedidos = self._pedir_a_la_vez([main._indice_mismo_producto])
        self._terminar([precalentado, *pedidos])
        self.assertEqual(self.leidas.count("mart_mismo_producto"), 2)
        self.assertIn("mart_precio_categoria_sucursal", self.leidas)

    def test_lo_que_no_usa_los_indices_responde_durante_la_carga(self):
        cliente = TestClient(main.app)
        precalentado = main._arrancar_precalentado()
        try:
            empezo = time.perf_counter()
            self.assertEqual(cliente.get("/api/health").status_code, 200)
            cliente.get("/")  # en local no hay frontend compilado: alcanza con que conteste
            self.assertLess(time.perf_counter() - empezo, 0.5)
            self.assertTrue(precalentado.is_alive())
        finally:
            self._terminar([precalentado])


if __name__ == "__main__":
    unittest.main()
