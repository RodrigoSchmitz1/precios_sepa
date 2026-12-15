"""
Tablas nutricionales cargadas por usuarios (openspec registro-de-comidas), con el
almacen en memoria y tokens falsos.

    cd api && SIN_BIGQUERY=1 python -m unittest test_tablas_usuarios -v
"""

import os
import unittest
from unittest import mock

import cuenta
import nutricion
import tablas_usuarios
from test_cuentas import Base, h

YOGUR = "7790000000017"
TABLA = {"kcal": 95, "proteinas": 3.1, "hidratos": 14, "grasas": 3}
OTRA = {"kcal": 950, "proteinas": 31, "hidratos": 60, "grasas": 65}


class BaseTablas(Base):
    def setUp(self):
        super().setUp()
        for parche in (mock.patch.dict(os.environ, {"TABLAS_DE_USUARIOS_ACTIVAS": "1"}),
                       mock.patch.object(nutricion, "DATOS", {"fecha": None, "tablas": {}})):
            parche.start()
            self.addCleanup(parche.stop)
        tablas_usuarios.reiniciar()

    def compartir(self, quien, codigo=YOGUR, tabla=None):
        if self.al.get("cuentas", quien) is None:
            self.entrar(quien)
        return self.post("/tablas-de-usuarios", quien, codigo=codigo, tabla=tabla or TABLA)

    def ver(self, codigo=YOGUR):
        return self.cliente.get(f"/api/tablas-de-usuarios/{codigo}")


class TestCompartir(BaseTablas):
    def test_apagado_responde_404(self):
        with mock.patch.dict(os.environ, {"TABLAS_DE_USUARIOS_ACTIVAS": ""}):
            self.assertEqual(self.ver().status_code, 404)
            r = self.cliente.post("/api/tablas-de-usuarios", json={"codigo": YOGUR, "tabla": TABLA}, headers=h("ro"))
            self.assertEqual(r.status_code, 404)

    def test_sin_sesion_no_se_guarda(self):
        self.assertEqual(self.post("/tablas-de-usuarios", codigo=YOGUR, tabla=TABLA).status_code, 401)
        self.assertNotIn(f"tablas_usuarios/{YOGUR}/cargas", self.al.volcado())

    def test_un_codigo_interno_de_la_cadena(self):
        for codigo in ("2012345000017", "02012345000017"):
            r = self.compartir("ro", codigo)
            self.assertEqual(r.status_code, 422)
            self.assertIn("se pesan", r.json()["detail"]["mensaje"])
        for codigo in ("123", "abcdefgh", "123456789012345"):
            self.assertEqual(self.compartir("ro", codigo).status_code, 422)

    def test_valores_imposibles(self):
        r = self.compartir("ro", tabla={"kcal": 480, "proteinas": 120, "hidratos": 0, "grasas": 0})
        self.assertEqual(r.status_code, 422)
        self.assertIn("100 g", r.json()["detail"]["mensaje"])
        self.assertIn("Faltan", self.compartir("ro", tabla={"kcal": 90, "proteinas": 3}).json()["detail"]["mensaje"])
        self.assertIn("no cierran", self.compartir("ro", tabla={**TABLA, "kcal": 500}).json()["detail"]["mensaje"])
        self.assertIn("números", self.compartir("ro", tabla={**TABLA, "kcal": "95"}).json()["detail"]["mensaje"])
        self.assertIn("no conocemos", self.compartir("ro", tabla={**TABLA, "nombre": 1}).json()["detail"]["mensaje"])
        self.assertNotIn(f"tablas_usuarios/{YOGUR}/cargas", self.al.volcado())

    def test_una_por_cuenta_y_codigo_sin_nombre(self):
        self.compartir("ro")
        self.assertEqual(self.compartir("ro", tabla={**TABLA, "kcal": 97}).status_code, 200)
        cargas = self.al.volcado()[f"tablas_usuarios/{YOGUR}/cargas"]
        self.assertEqual(list(cargas), ["ro"])
        self.assertEqual(sorted(cargas["ro"]), ["fecha", "tabla"])

    def test_tope_de_50_por_dia(self):
        self.entrar("ro")
        doc = self.al.get("cuentas", "ro")
        doc.update(tablas_dia=tablas_usuarios._hoy(), tablas_hoy=50)
        self.al.set("cuentas", "ro", doc)
        self.assertEqual(self.compartir("ro").status_code, 429)
        self.assertNotIn(f"tablas_usuarios/{YOGUR}/cargas", self.al.volcado())


class TestConsenso(BaseTablas):
    def test_dos_coinciden_y_una_no(self):
        self.compartir("ro")
        self.compartir("so")
        self.compartir("ca", tabla=OTRA)
        r = self.ver().json()
        self.assertEqual((r["fuente"], r["personas"], r["tabla"]["kcal"]), ("usuarios", 2, 95))

    def test_una_sola_carga(self):
        self.compartir("ro")
        self.assertEqual(self.ver().json()["personas"], 1)

    def test_los_margenes(self):
        base = TABLA
        self.assertTrue(tablas_usuarios.coinciden(base, {**base, "kcal": 104, "proteinas": 4.1}))
        self.assertFalse(tablas_usuarios.coinciden(base, {**base, "kcal": 110}))
        self.assertFalse(tablas_usuarios.coinciden(base, {**base, "grasas": 4.5}))
        self.assertTrue(tablas_usuarios.coinciden({**base, "hidratos": 50}, {**base, "hidratos": 54}))

    def test_sin_cargas(self):
        self.assertIsNone(self.ver().json()["tabla"])

    def test_open_food_facts_gana(self):
        self.compartir("ro")
        with mock.patch.object(nutricion, "DATOS", {"fecha": None, "tablas": {YOGUR: {"kcal": 60, "proteinas": 3}}}):
            r = self.ver("0" + YOGUR).json()
        self.assertEqual((r["fuente"], r["tabla"]["kcal"]), ("openfoodfacts", 60))

    def test_borrar_la_cuenta_borra_sus_tablas(self):
        self.compartir("ro")
        self.assertEqual(self.ver().json()["personas"], 1)
        self.assertEqual(self.post("/cuenta/borrar", "ro").status_code, 200)
        self.assertIsNone(self.ver().json()["tabla"])


class TestLecturasAnonimas(BaseTablas):
    def test_se_guardan_en_memoria_y_tienen_tope(self):
        self.ver()
        antes = self.al.lecturas
        self.ver()
        self.assertEqual(self.al.lecturas, antes)
        with mock.patch.object(tablas_usuarios, "MAXIMO_LECTURAS_ANONIMAS_POR_DIA", 1):
            self.assertEqual(self.ver("7790000000024").status_code, 429)


del Base

if __name__ == "__main__":
    unittest.main()
