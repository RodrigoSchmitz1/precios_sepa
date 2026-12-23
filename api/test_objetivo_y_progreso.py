"""
Peso y perfil de Fitness en la cuenta (openspec objetivo-y-progreso), con el
almacen en memoria y tokens falsos: sin red ni BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_objetivo_y_progreso -v
"""

import datetime
import unittest
from unittest import mock

import cuenta
from test_cuentas import Base


def peso(mes="2026-12", dias=None):
    return {"id": f"pe-{mes}", "tipo": "peso", "datos": {"mes": mes, "dias": dias if dias is not None else {f"{mes}-14": 79.5, f"{mes}-15": 79.8}}}


def perfil(**cambios):
    datos = {"sexo": "hombre", "nacimiento": 1996, "altura": 180, "actividad": 2, "objetivo": "bajar", "peso_meta": 75}
    datos.update(cambios)
    return {"id": "pf", "tipo": "perfil_fitness", "datos": datos}


def actividad(mes="2026-12", **cambios):
    entrada = {"id": "a1", "fecha": f"{mes}-14", "que": "correr", "minutos": 30, "ritmo": 360, "kg": 80}
    entrada.update(cambios)
    return {"id": f"ac-{mes}", "tipo": "actividad", "datos": {"mes": mes, "entradas": [entrada]}}


class TestObjetivoYProgreso(Base):
    def setUp(self):
        super().setUp()
        self.hoy = mock.patch.object(cuenta, "hoy_utc", lambda: datetime.date(2026, 12, 15))
        self.hoy.start()
        self.addCleanup(self.hoy.stop)

    def rechaza(self, registro):
        r = self.subir("ro", "p_ro", registro)
        self.assertEqual((r.status_code, r.json()["detail"]["motivo"]), (422, "dato_invalido"), registro)
        self.assertEqual(r.json()["detail"]["id"], registro["id"])

    def test_se_sube_y_se_baja_en_el_espacio_personal(self):
        self.entrar("ro")
        r = self.subir("ro", "p_ro", peso(), peso("2026-11", {"2026-11-30": 80.2}), perfil())
        self.assertEqual((r.status_code, r.json()["aceptados"]), (200, 3), r.text)
        bajado = {x["id"]: x for x in self.cambios("ro", "p_ro").json()["registros"]}
        self.assertEqual(set(bajado), {"pe-2026-12", "pe-2026-11", "pf"})
        self.assertEqual(bajado["pe-2026-12"]["datos"]["dias"]["2026-12-15"], 79.8)

    def test_en_un_hogar_nadie_lo_ve(self):
        id_hogar = self.hogar_de_dos()
        for r in (peso(), perfil()):
            res = self.subir("ro", id_hogar, r)
            self.assertEqual((res.status_code, res.json()["detail"]["motivo"]), (422, "dato_invalido"), r["id"])
        self.assertEqual(self.cambios("so", id_hogar).json()["registros"], [])

    def test_caminatas_y_corridas(self):
        self.entrar("ro")
        r = self.subir("ro", "p_ro", actividad(), actividad("2026-11", que="caminar", ritmo=720))
        self.assertEqual((r.status_code, r.json()["aceptados"]), (200, 2), r.text)
        for cambios in ({"ritmo": 100}, {"que": "nadar"}, {"minutos": 0}, {"minutos": 30.5}, {"kg": 5}, {"fecha": "2026-12-30"}, {"extra": 1}):
            self.rechaza(actividad(**cambios))

    def test_pesos_imposibles(self):
        self.entrar("ro")
        for kg in (29.9, 300.1, 0, -80, True, "80", None):
            self.rechaza(peso(dias={"2026-12-15": kg}))
        self.assertEqual(self.cambios("ro", "p_ro").json()["registros"], [])

    def test_los_limites_del_peso_entran(self):
        self.entrar("ro")
        self.assertEqual(self.subir("ro", "p_ro", peso(dias={"2026-12-01": 30, "2026-12-02": 300})).status_code, 200)

    def test_un_dia_fuera_de_su_mes_o_futuro_o_inexistente(self):
        self.entrar("ro")
        self.rechaza(peso(dias={"2026-11-30": 80}))
        self.rechaza(peso(dias={"2026-12-30": 80}))
        self.rechaza(peso(dias={"2026-12-32": 80}))
        self.rechaza(peso(dias={}))
        self.rechaza({"id": "pe-2026-11", "tipo": "peso", "datos": {"mes": "2026-12", "dias": {"2026-12-01": 80}}})
        self.rechaza(peso(mes="2026-13", dias={"2026-13-01": 80}))
        self.rechaza({"id": "pe-2026-12", "tipo": "peso", "datos": {"mes": "2026-12", "dias": {"2026-12-01": 80}, "extra": 1}})

    def test_perfil_valido_y_limites(self):
        self.entrar("ro")
        self.assertEqual(self.subir("ro", "p_ro", perfil(altura=100, nacimiento=1900)).status_code, 200)
        self.assertEqual(self.subir("ro", "p_ro", perfil(altura=250.0, nacimiento=2026, embarazo_lactancia=True, peso_meta=300)).status_code, 200)

    def test_perfil_imposible(self):
        self.entrar("ro")
        for cambio in (
            {"altura": 99}, {"altura": 251}, {"altura": True}, {"nacimiento": 1899}, {"nacimiento": 2027}, {"nacimiento": "1990"},
            {"sexo": "otro"}, {"actividad": 5}, {"actividad": -1}, {"actividad": 2.5}, {"objetivo": "engordar"},
            {"peso_meta": 29}, {"peso_meta": 301}, {"embarazo_lactancia": "si"}, {"extra": 1},
        ):
            self.rechaza(perfil(**cambio))

    def test_perfil_incompleto_o_con_otro_id(self):
        self.entrar("ro")
        incompleto = perfil()
        del incompleto["datos"]["altura"]
        self.rechaza(incompleto)
        otro = perfil()
        otro["id"] = "pf2"
        self.rechaza(otro)

    def test_se_puede_borrar(self):
        self.entrar("ro")
        self.subir("ro", "p_ro", peso(), perfil())
        r = self.subir("ro", "p_ro", {"id": "pe-2026-12", "tipo": "peso", "borrado": True}, {"id": "pf", "tipo": "perfil_fitness", "borrado": True})
        self.assertEqual(r.status_code, 200, r.text)
        vivos = [x for x in self.cambios("ro", "p_ro").json()["registros"] if not x.get("borrado")]
        self.assertEqual(vivos, [])


if __name__ == "__main__":
    unittest.main()
