"""La foto del plato (openspec foto-del-plato), sin red ni BigQuery.

    cd api && SIN_BIGQUERY=1 venv/Scripts/python.exe -m unittest test_foto_del_plato -v
"""

import base64
import os
import unittest
from unittest import mock

os.environ.setdefault("SIN_BIGQUERY", "1")

from fastapi.testclient import TestClient

import foto_del_plato as p
import main

FOTO = base64.b64encode(b"\xff\xd8\xff no importa").decode()
ITEMS = p.catalogo()


class Catalogo(unittest.TestCase):
    def test_trae_cortes_frescos_y_platos_con_su_tipo(self):
        claves = {i["clave"] for i in ITEMS}
        self.assertIn("plato:milanesa-de-carne-frita", claves)
        self.assertIn("fresco:banana", claves)
        self.assertTrue(any(c.startswith("corte:") for c in claves))
        self.assertGreater(len(ITEMS), 90)

    def test_el_prompt_lista_las_claves_y_pide_estimar_solo_lo_que_falta(self):
        prompt = p.armar_prompt(ITEMS)
        self.assertIn("plato:pure-de-papas: Puré de papas", prompt)
        self.assertIn("SOLO si clave es null", prompt)
        self.assertIn("NO escribas por100", prompt)

    def test_hay_muchos_platos(self):
        self.assertGreaterEqual(len([i for i in ITEMS if i["clave"].startswith("plato:")]), 80)


class Limpieza(unittest.TestCase):
    def parte(self, **campos):
        return {"clave": "plato:fideos-cocidos", "nombre": "Fideos", "estado": "cocido", "gramos": 200, "confianza": "alta", **campos}

    def limpiar(self, *partes, **resto):
        return p.limpiar_plato({"hay_comida": True, "partes": list(partes), **resto}, ITEMS)

    def test_clave_desconocida_queda_sin_valores_con_su_nombre(self):
        r = self.limpiar(self.parte(clave="plato:inventado", nombre="Salsa criolla"))
        self.assertEqual(r["partes"][0]["clave"], None)
        self.assertEqual(r["partes"][0]["nombre"], "Salsa criolla")
        self.assertNotIn("estimado", r["partes"][0])

    def test_clave_desconocida_con_valores_estimados_que_cierran_se_registra(self):
        por100 = {"kcal": 45, "proteinas": 1, "hidratos": 6, "grasas": 2, "azucar": 99}
        r = self.limpiar(self.parte(clave=None, nombre="Locro", por100=por100, confianza="alta"))
        parte = r["partes"][0]
        self.assertEqual(parte["estimado"], {"kcal": 45, "proteinas": 1, "hidratos": 6, "grasas": 2})
        self.assertEqual(parte["confianza"], "media")  # sin catalogo nunca es "alta"

    def test_estimados_que_no_cierran_o_incompletos_quedan_sin_valores(self):
        for por100 in (
            {"kcal": 900, "proteinas": 50, "hidratos": 50, "grasas": 50},   # suma mas de 100 g
            {"kcal": 10, "proteinas": 20, "hidratos": 0, "grasas": 10},     # no cierra la cuenta
            {"kcal": 45, "proteinas": 1, "hidratos": 6},                    # falta un campo
            {"kcal": -5, "proteinas": 1, "hidratos": 6, "grasas": 2},
            {"kcal": "mucho", "proteinas": 1, "hidratos": 6, "grasas": 2},
            "basura",
        ):
            with self.subTest(por100=por100):
                parte = self.limpiar(self.parte(clave=None, nombre="Locro", por100=por100))["partes"][0]
                self.assertNotIn("estimado", parte)

    def test_una_clave_del_catalogo_ignora_el_por100_del_modelo(self):
        r = self.limpiar(self.parte(por100={"kcal": 45, "proteinas": 1, "hidratos": 6, "grasas": 2}))
        self.assertNotIn("estimado", r["partes"][0])

    def test_clave_conocida_toma_el_nombre_de_nuestra_base(self):
        r = self.limpiar(self.parte(nombre="algo que dijo el modelo"))
        self.assertEqual(r["partes"][0]["nombre"], "Fideos cocidos")

    def test_gramos_entre_5_y_1000(self):
        r = self.limpiar(self.parte(gramos=2), self.parte(gramos=5000), self.parte(gramos=180.6))
        self.assertEqual([x["gramos"] for x in r["partes"]], [5, 1000, 181])

    def test_gramos_ilegibles_descartan_la_parte(self):
        r = self.limpiar(self.parte(gramos="mucho"), self.parte(gramos=-3), self.parte(gramos=None))
        self.assertEqual(r, {"hay_comida": False, "partes": []})

    def test_hasta_8_partes(self):
        r = self.limpiar(*[self.parte() for _ in range(12)])
        self.assertEqual(len(r["partes"]), 8)

    def test_solo_campos_conocidos(self):
        r = self.limpiar(self.parte(kcal=9999, receta="secreta"), calorias=1, fabricante="Calle Falsa 123")
        self.assertEqual(set(r), {"hay_comida", "partes"})
        self.assertEqual(set(r["partes"][0]), {"clave", "nombre", "estado", "gramos", "confianza"})  # sin estimado: la clave es del catalogo
        self.assertNotIn("Calle", str(r))

    def test_estado_solo_si_el_alimento_lo_tiene(self):
        # Un plato no es crudo ni cocido; un corte con cocido, si.
        self.assertIsNone(self.limpiar(self.parte())["partes"][0]["estado"])
        corte = next(i for i in ITEMS if i["clave"].startswith("corte:") and "cocido" in i["estados"])
        r = self.limpiar(self.parte(clave=corte["clave"], estado="cocido"), self.parte(clave=corte["clave"], estado="raro"))
        self.assertEqual([x["estado"] for x in r["partes"]], ["cocido", "crudo"])

    def test_confianza_desconocida_es_baja(self):
        self.assertEqual(self.limpiar(self.parte(confianza="segurisimo"))["partes"][0]["confianza"], "baja")

    def test_sin_comida_o_basura(self):
        self.assertEqual(p.limpiar_plato({"hay_comida": False, "partes": [self.parte()]}, ITEMS), {"hay_comida": False, "partes": []})
        for basura in ("basura", None, [], {"partes": "x"}, {}):
            self.assertEqual(p.limpiar_plato(basura, ITEMS), {"hay_comida": False, "partes": []})


class Endpoint(unittest.TestCase):
    def setUp(self):
        parche = mock.patch.object(main, "_topes_tickets", main.tickets.Topes())
        parche.start()
        self.addCleanup(parche.stop)
        self.cliente = TestClient(main.app)

    def _leer(self, falsa="milanesa", activo="1", foto=FOTO):
        entorno = {"FOTOS_DE_TICKETS": activo, "PLATO_FALSO": falsa}
        with mock.patch.dict(os.environ, entorno):
            os.environ.pop("K_SERVICE", None)
            with mock.patch.object(main, "_cliente_gemini_tickets", side_effect=AssertionError("sin Gemini")):
                return self.cliente.post("/api/nutricion/leer-plato", json={"foto": foto})

    def test_milanesa_con_pure(self):
        r = self._leer("milanesa")
        self.assertEqual(r.status_code, 200)
        j = r.json()
        self.assertTrue(j["hay_comida"])
        self.assertEqual([(x["clave"], x["gramos"]) for x in j["partes"]],
                         [("plato:milanesa-de-carne-frita", 150), ("plato:pure-de-papas", 200)])

    def test_texto_de_mas_no_sale_ni_hay_valores_del_modelo(self):
        r = self._leer("milanesa")
        self.assertNotIn("Calle Falsa", r.text)
        self.assertNotIn("9999", r.text)
        self.assertNotIn("estimado", r.text)

    def test_parte_desconocida_se_registra_con_valores_estimados(self):
        partes = self._leer("desconocido").json()["partes"]
        self.assertEqual(partes[1]["clave"], None)
        self.assertEqual(partes[1]["nombre"], "Salsa criolla")
        self.assertEqual(partes[1]["estimado"]["kcal"], 45)
        self.assertNotIn("estimado", partes[0])

    def test_parte_desconocida_sin_estimacion_que_sirva(self):
        parte = self._leer("sin-estimar").json()["partes"][0]
        self.assertEqual(parte["nombre"], "Locro")
        self.assertNotIn("estimado", parte)

    def test_foto_sin_comida(self):
        self.assertEqual(self._leer("vacio").json(), {"hay_comida": False, "partes": []})

    def test_interruptor_apagado(self):
        r = self._leer(activo="0")
        self.assertEqual(r.status_code, 503)
        self.assertIn("a mano", r.json()["detail"])

    def test_foto_demasiado_grande_o_rota(self):
        self.assertEqual(self._leer(foto="A" * (main.tickets.MAXIMO_BYTES_POR_FOTO * 2)).status_code, 413)
        self.assertEqual(self._leer(foto="no es base64!").status_code, 422)

    def test_tope_por_ip(self):
        main._topes_tickets = main.tickets.Topes(por_hora_por_ip=1)
        self.assertEqual(self._leer().status_code, 200)
        self.assertEqual(self._leer().status_code, 429)

    def test_tope_del_dia_se_comparte_con_las_tablas(self):
        main._topes_tickets = main.tickets.Topes(por_dia=1)
        self.assertEqual(self._leer().status_code, 200)
        r = self._leer()
        self.assertEqual(r.status_code, 503)
        self.assertIn("a mano", r.json()["detail"])

    def test_no_consulta_bigquery(self):
        with mock.patch.object(main.cliente_bq, "query", side_effect=AssertionError("consulto BigQuery")):
            self.assertEqual(self._leer().status_code, 200)


if __name__ == "__main__":
    unittest.main()
