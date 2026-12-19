"""
El ayudante de Fitness en la cuenta (openspec ayudante-fitness), con el almacen
en memoria y tokens falsos: sin red ni BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_ayudante_en_la_cuenta -v
"""

import unittest

from test_cuentas import Base


def ayudante(**cambios):
    datos = {"mascota": "coneja", "apodo": "Pocha", "silenciados": ["verduras"], "vistos": {"verduras": "2026-12-15"}, "foco": {"semana": "2026-12-14", "habito": "proteina-desayuno"}}
    datos.update(cambios)
    return {"id": "ay", "tipo": "ayudante", "datos": datos}


class TestAyudanteEnLaCuenta(Base):
    def rechaza(self, registro):
        r = self.subir("ro", "p_ro", registro)
        self.assertEqual((r.status_code, r.json()["detail"]["motivo"]), (422, "dato_invalido"), registro)

    def test_se_sube_y_se_baja_en_el_espacio_personal(self):
        self.entrar("ro")
        r = self.subir("ro", "p_ro", ayudante())
        self.assertEqual((r.status_code, r.json()["aceptados"]), (200, 1), r.text)
        bajado = {x["id"]: x for x in self.cambios("ro", "p_ro").json()["registros"]}
        self.assertEqual(bajado["ay"]["datos"]["apodo"], "Pocha")

    def test_en_un_hogar_no_va(self):
        id_hogar = self.hogar_de_dos()
        res = self.subir("ro", id_hogar, ayudante())
        self.assertEqual((res.status_code, res.json()["detail"]["motivo"]), (422, "dato_invalido"))

    def test_solo_un_registro_y_con_el_id_ay(self):
        self.entrar("ro")
        self.rechaza({**ayudante(), "id": "otro"})

    def test_valores_que_no_sirven(self):
        self.entrar("ro")
        for malo in (
            {"mascota": "dragon"},
            {"apodo": "x" * 21},
            {"apodo": "<b>Pocha</b>"},
            {"apodo": 5},
            {"silenciados": ["a"] * 51},
            {"silenciados": [3]},
            {"silenciados": [""]},
            {"vistos": {"a": "mal"}},
            {"vistos": {f"c{i}": "2026-12-01" for i in range(61)}},
            {"foco": {"semana": "2026-12-14", "habito": "otro"}},
            {"foco": {"semana": "lunes", "habito": None}},
            {"foco": {"semana": "2026-12-14"}},
            {"extra": 1},
        ):
            self.rechaza(ayudante(**malo))
        self.assertEqual(self.cambios("ro", "p_ro").json()["registros"], [])

    def test_sin_foco_ni_mascota_entra(self):
        self.entrar("ro")
        self.assertEqual(self.subir("ro", "p_ro", {"id": "ay", "tipo": "ayudante", "datos": {"silenciados": []}}).status_code, 200)
        self.assertEqual(self.subir("ro", "p_ro", ayudante(foco={"semana": "2026-12-14", "habito": None}, mascota="ninguna", apodo="")).status_code, 200)


if __name__ == "__main__":
    unittest.main()
