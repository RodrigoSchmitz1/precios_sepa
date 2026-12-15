"""
Mis comidas en la cuenta (openspec comidas-en-la-cuenta), con el almacen en
memoria y tokens falsos: sin red ni BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_comidas_en_la_cuenta -v
"""

import json
import unittest
from unittest import mock

import cuenta
from test_cuentas import Base, gasto, reg

POLLO = {"kcal": 165, "proteinas": 31, "hidratos": 0, "grasas": 3.6}


def anotacion(id_="a1", gramos=200, **extra):
    return {"id": id_, "nombre": "Pollo", "origen": "corte", "gramos": gramos, "por100": dict(POLLO), **extra}


def dia(fecha="2026-12-14", anotaciones=None):
    datos = {"fecha": fecha, "anotaciones": anotaciones if anotaciones is not None else [anotacion()]}
    return {"id": f"cd-{fecha}", "tipo": "comidas_dia", "datos": datos}


def propio(id_="p1"):
    return {"id": f"pp-{id_}", "tipo": "producto_propio", "datos": {"id": id_, "nombre": "Mi barra", "tabla": dict(POLLO)}}


def guardada(id_="g1"):
    return {"id": f"cg-{id_}", "tipo": "comida_guardada", "datos": {"id": id_, "nombre": "Almuerzo", "partes": [anotacion()]}}


METAS = {"id": "cm", "tipo": "comidas_metas", "datos": {"kcal": 2000, "proteinas": 120}}


class TestComidasEnLaCuenta(Base):
    def setUp(self):
        super().setUp()
        self.hoy = mock.patch.object(cuenta, "hoy_utc", lambda: __import__("datetime").date(2026, 12, 15))
        self.hoy.start()
        self.addCleanup(self.hoy.stop)

    def test_subir_y_bajar_todo_en_el_espacio_personal(self):
        self.entrar("ro")
        r = self.subir("ro", "p_ro", dia(), dia("2026-12-13"), METAS, propio(), guardada())
        self.assertEqual((r.status_code, r.json()["aceptados"]), (200, 5), r.text)
        bajado = {x["id"]: x for x in self.cambios("ro", "p_ro").json()["registros"]}
        self.assertEqual(set(bajado), {"cd-2026-12-14", "cd-2026-12-13", "cm", "pp-p1", "cg-g1"})
        self.assertEqual(bajado["cd-2026-12-14"]["datos"]["anotaciones"][0]["gramos"], 200)

    def test_tus_porciones_se_guardan_y_se_validan(self):
        # openspec foto-del-plato-precisa
        self.entrar("ro")
        bien = {"id": "cp", "tipo": "comidas_porciones", "datos": {"razones": {"plato:pure-de-papas": [1.3, 1.25, 1.35]}}}
        self.assertEqual(self.subir("ro", "p_ro", bien).status_code, 200)
        self.assertEqual([x["id"] for x in self.cambios("ro", "p_ro").json()["registros"]], ["cp"])
        malos = [
            {"razones": {"plato:pure": []}},                               # sin razones
            {"razones": {"plato:pure": [1] * 11}},                         # mas de 10
            {"razones": {"plato:pure": [50]}},                             # imposible
            {"razones": {"plato:pure": ["mucho"]}},
            {"razones": "basura"},
            {"razones": {}, "otro": 1},
        ]
        for datos in malos:
            res = self.subir("ro", "p_ro", {"id": "cp", "tipo": "comidas_porciones", "datos": datos})
            self.assertEqual(res.status_code, 422, datos)
        res = self.subir("ro", "p_ro", {"id": "otro", "tipo": "comidas_porciones", "datos": bien["datos"]})
        self.assertEqual(res.status_code, 422)

    def test_tus_porciones_no_van_a_un_hogar(self):
        id_hogar = self.hogar_de_dos()
        res = self.subir("ro", id_hogar, {"id": "cp", "tipo": "comidas_porciones", "datos": {"razones": {"x": [1]}}})
        self.assertEqual(res.status_code, 422)

    def test_en_un_hogar_se_rechaza_y_no_se_guarda_nada(self):
        id_hogar = self.hogar_de_dos()
        for r in (dia(), METAS, propio(), guardada()):
            res = self.subir("ro", id_hogar, r)
            self.assertEqual((res.status_code, res.json()["detail"]["motivo"]), (422, "dato_invalido"), r["id"])
            self.assertEqual(res.json()["detail"]["id"], r["id"])
        self.assertEqual(self.cambios("so", id_hogar).json()["registros"], [])

    def test_la_marca_desde_foto_se_respalda_y_otra_no(self):
        # openspec foto-del-plato: "desde: foto" es parte de la anotacion.
        self.entrar("ro")
        r = self.subir("ro", "p_ro", dia(anotaciones=[anotacion(desde="foto")]))
        self.assertEqual(r.status_code, 200, r.text)
        bajado = {x["id"]: x for x in self.cambios("ro", "p_ro").json()["registros"]}
        self.assertEqual(bajado["cd-2026-12-14"]["datos"]["anotaciones"][0]["desde"], "foto")
        r = self.subir("ro", "p_ro", dia("2026-12-12", [anotacion(origen="estimado", desde="foto")]))
        self.assertEqual(r.status_code, 200, r.text)
        r = self.subir("ro", "p_ro", dia("2026-12-13", [anotacion(desde="otra")]))
        self.assertEqual(r.status_code, 422)

    def test_gramos_imposibles(self):
        self.entrar("ro")
        for gramos in (90000, 0, -5, True, "200"):
            r = self.subir("ro", "p_ro", dia(anotaciones=[anotacion(gramos=gramos)]))
            self.assertEqual((r.status_code, r.json()["detail"]["id"]), (422, "cd-2026-12-14"), gramos)
        self.assertEqual(self.cambios("ro", "p_ro").json()["registros"], [])

    def test_tabla_que_no_cierra(self):
        self.entrar("ro")
        mala = anotacion(por100={"kcal": 900, "proteinas": 1, "hidratos": 0, "grasas": 1})
        self.assertEqual(self.subir("ro", "p_ro", dia(anotaciones=[mala])).status_code, 422)
        self.assertEqual(self.subir("ro", "p_ro", {**propio(), "datos": {**propio()["datos"], "tabla": mala["por100"]}}).status_code, 422)
        self.assertEqual(self.subir("ro", "p_ro", {**guardada(), "datos": {**guardada()["datos"], "partes": [mala]}}).status_code, 422)

    def test_formato_del_dia(self):
        self.entrar("ro")
        casos = [
            dia(fecha="2026-12-17"),  # mas de un dia en el futuro
            dia(fecha="2026-13-01"),
            dia(anotaciones=[]),
            dia(anotaciones=[anotacion(str(i)) for i in range(61)]),
            dia(anotaciones=[anotacion(momento="brunch")]),
            dia(anotaciones=[anotacion("x"), anotacion("x")]),
            {**dia(), "id": "cd-2026-12-10"},  # el id no es la fecha
        ]
        for caso in casos:
            self.assertEqual(self.subir("ro", "p_ro", caso).status_code, 422, caso["id"])
        # Un dia de manana (por la hora del telefono) si entra.
        self.assertEqual(self.subir("ro", "p_ro", dia(fecha="2026-12-16")).status_code, 200)

    def test_tope_de_registros_de_comidas(self):
        self.entrar("ro")
        with mock.patch.dict(cuenta.TOPES["registros_comidas_por_espacio"], {"valor": 2}):
            self.subir("ro", "p_ro", dia("2026-12-01"), dia("2026-12-02"))
            r = self.subir("ro", "p_ro", dia("2026-12-03"))
            self.assertEqual(r.status_code, 200)
            self.assertEqual(r.json()["rechazados"], ["cd-2026-12-03"])
            self.assertEqual(r.json()["mensaje"], cuenta.TOPES["registros_comidas_por_espacio"]["mensaje"])
            # Editar uno que ya esta, o borrar y reemplazar, si se puede.
            self.assertNotIn("rechazados", self.subir("ro", "p_ro", dia("2026-12-01", [anotacion(gramos=50)])).json())
            self.subir("ro", "p_ro", {"id": "cd-2026-12-02", "tipo": "comidas_dia", "borrado": True})
            self.assertNotIn("rechazados", self.subir("ro", "p_ro", dia("2026-12-03")).json())

    def test_el_tope_de_comidas_no_toca_a_los_gastos(self):
        self.entrar("ro")
        with mock.patch.dict(cuenta.TOPES["registros_comidas_por_espacio"], {"valor": 1}):
            self.subir("ro", "p_ro", dia())
            self.assertEqual(self.subir("ro", "p_ro", reg(gasto("g1"))).json()["aceptados"], 1)

    def test_borrar_un_dia_deja_lapida_y_otro_telefono_lo_ve(self):
        self.entrar("ro")
        self.subir("ro", "p_ro", dia())
        v = self.cambios("ro", "p_ro").json()["espacio"]["version"]
        self.subir("ro", "p_ro", {"id": "cd-2026-12-14", "tipo": "comidas_dia", "borrado": True})
        nuevos = self.cambios("ro", "p_ro", desde=v).json()["registros"]
        self.assertEqual([(x["id"], x["borrado"]) for x in nuevos], [("cd-2026-12-14", True)])

    def test_otra_persona_no_lee_las_comidas(self):
        self.entrar("ro")
        self.entrar("so")
        self.subir("ro", "p_ro", dia())
        self.assertEqual(self.cambios("so", "p_ro").status_code, 403)
        self.assertEqual(self.subir("so", "p_ro", dia()).status_code, 403)

    def test_borrar_la_cuenta_borra_las_comidas(self):
        self.entrar("ro")
        self.subir("ro", "p_ro", dia(), METAS, propio(), guardada())
        self.post("/cuenta/estudios", "ro", acepta=True, version=cuenta.VERSION_TEXTO_ESTUDIOS)
        self.assertTrue(self.post("/cuenta/borrar", "ro").json()["borrada"])
        todo = json.dumps(self.al.volcado(), default=str, ensure_ascii=False)
        for rastro in ("cd-2026-12-14", "Mi barra", "Almuerzo", "Pollo"):
            self.assertNotIn(rastro, todo)


if __name__ == "__main__":
    unittest.main()
