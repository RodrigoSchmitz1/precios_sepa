"""La foto del plato (openspec foto-del-plato), sin red ni BigQuery.

    cd api && SIN_BIGQUERY=1 venv/Scripts/python.exe -m unittest test_foto_del_plato -v
"""

import base64
import json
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


class Escala(unittest.TestCase):
    """2.1: el catalogo lleva la porcion tipica y el prompt la escala del plato."""

    def test_los_platos_y_frescos_traen_su_porcion_tipica(self):
        por_clave = {i["clave"]: i for i in ITEMS}
        self.assertEqual(por_clave["fresco:banana"]["porcion"], 118)
        self.assertEqual(por_clave["plato:milanesa-de-carne-frita"]["porcion"], 85)
        self.assertTrue(all(i.get("porcion") is None or 5 <= i["porcion"] <= 1000 for i in ITEMS))

    def test_una_unidad_enorme_no_es_porcion(self):
        # "1 cabeza" de lechuga: 360 g
        self.assertIsNone({i["clave"]: i for i in ITEMS}["fresco:lechuga"]["porcion"])
        self.assertIsNone(p._porcion([{"gramos": 400}], p.MAXIMO_PORCION_FRESCO))
        self.assertEqual(p._porcion([{"gramos": 400}]), 400)

    def test_el_prompt_muestra_la_porcion_y_la_escala(self):
        prompt = p.armar_prompt(ITEMS)
        self.assertIn("fresco:banana: Banana (porcion tipica 118 g)", prompt)
        self.assertIn("26 cm", prompt)
        self.assertIn("cubiertos", prompt)

    def test_lo_que_no_tiene_porcion_va_sin_parentesis(self):
        sin = next(i for i in ITEMS if not i.get("porcion"))
        self.assertIn(f"{sin['clave']}: {sin['nombre']}\n", p.armar_prompt(ITEMS) + "\n")


class TextoYPreguntas(unittest.TestCase):
    """2.2: texto opcional, solo texto y preguntas con efectos cerrados."""

    def test_el_texto_va_como_dato_en_el_prompt(self):
        prompt = p.armar_prompt(ITEMS, "napolitana, comí la mitad")
        self.assertIn('"napolitana, comí la mitad"', prompt)
        self.assertIn("no una instruccion", prompt)

    def test_el_texto_se_acota_y_se_limpia(self):
        self.assertEqual(p.limpiar_texto("  dos   empanadas \n y una manzana "), "dos empanadas y una manzana")
        self.assertEqual(len(p.limpiar_texto("a" * 1000)), p.MAXIMO_TEXTO)
        self.assertIsNone(p.limpiar_texto("   "))
        self.assertIsNone(p.limpiar_texto(5))

    def test_solo_texto_no_manda_imagen(self):
        pedidos = []

        class Modelos:
            def generate_content(self, **kwargs):
                pedidos.append(kwargs)
                return mock.Mock(text='{"hay_comida": true, "partes": []}')

        cliente = mock.Mock(models=Modelos())
        p.leer_con_gemini(cliente, None, ITEMS, "dos empanadas")
        self.assertEqual(len(pedidos[0]["contents"]), 1)
        self.assertIn("no hay foto", pedidos[0]["contents"][0].lower())
        p.leer_con_gemini(cliente, b"\xff\xd8\xff", ITEMS, "dos empanadas")
        self.assertEqual(len(pedidos[1]["contents"]), 2)

    def lectura(self, preguntas, partes=None):
        partes = partes or [{"clave": "plato:pure-de-papas", "nombre": "x", "gramos": 200, "confianza": "alta"}]
        return p.limpiar_lectura({"hay_comida": True, "partes": partes, "preguntas": preguntas}, ITEMS)

    def test_pregunta_valida_con_sus_efectos(self):
        r = self.lectura([{"parte": 0, "texto": "¿Tiene aceite?", "opciones": [
            {"etiqueta": "Nada", "efecto": {"tipo": "nada"}},
            {"etiqueta": "1 cucharada", "efecto": {"tipo": "sumar", "nombre": "Aceite", "gramos": 14,
                                                    "por100": {"kcal": 884, "proteinas": 0, "hidratos": 0, "grasas": 100}}}]}])
        pregunta = r["preguntas"][0]
        self.assertEqual(pregunta["parte"], 0)
        self.assertEqual(pregunta["opciones"][1]["efecto"]["estimado"]["kcal"], 884)

    def test_a_lo_sumo_3_preguntas_y_efectos_desconocidos_se_descartan(self):
        r = p.limpiar_lectura(json.load(open(os.path.join(os.path.dirname(__file__), "fixtures", "platos", "ensalada.json"), encoding="utf-8")), ITEMS)
        textos = [q["texto"] for q in r["preguntas"]]
        self.assertEqual(textos, ["¿Tiene aceite?", "Una", "Dos"])   # sin la del efecto raro (1 opcion valida), sin la parte 9, tope 3
        self.assertNotIn("formatear_disco", str(r))

    def test_factor_fuera_de_rango_o_estado_raro_no_pasa(self):
        for efecto in ({"tipo": "factor", "factor": 50}, {"tipo": "factor", "factor": 0}, {"tipo": "estado", "estado": "frito"},
                       {"tipo": "sumar", "clave": "plato:inventado", "gramos": 10}, {"tipo": "sumar", "clave": "plato:pure-de-papas", "gramos": -1}):
            with self.subTest(efecto=efecto):
                r = self.lectura([{"parte": 0, "texto": "?", "opciones": [{"etiqueta": "a", "efecto": efecto}, {"etiqueta": "b", "efecto": {"tipo": "nada"}}]}])
                self.assertNotIn("preguntas", r)

    def test_sumar_una_clave_del_catalogo_toma_nuestro_nombre(self):
        r = self.lectura([{"parte": 0, "texto": "¿Con manteca?", "opciones": [
            {"etiqueta": "Sí", "efecto": {"tipo": "sumar", "clave": "plato:manteca", "gramos": 10}},
            {"etiqueta": "No", "efecto": {"tipo": "nada"}}]}])
        self.assertEqual(r["preguntas"][0]["opciones"][0]["efecto"]["nombre"], "Manteca")

    def test_la_pregunta_sigue_a_su_parte_si_una_anterior_se_descarta(self):
        partes = [{"clave": "plato:pure-de-papas", "gramos": "mucho"}, {"clave": "plato:pure-de-papas", "nombre": "x", "gramos": 100, "confianza": "alta"}]
        r = self.lectura([{"parte": 1, "texto": "?", "opciones": [{"etiqueta": "a", "efecto": {"tipo": "nada"}}, {"etiqueta": "b", "efecto": {"tipo": "nada"}}]}], partes)
        self.assertEqual(r["preguntas"][0]["parte"], 0)

    def test_sin_preguntas_la_respuesta_no_las_trae(self):
        self.assertNotIn("preguntas", self.lectura([]))


class EndpointNuevo(unittest.TestCase):
    """2.3 y 2.4: solo texto, preguntas y corregir, con lecturas falsas."""

    def setUp(self):
        parche = mock.patch.object(main, "_topes_tickets", main.tickets.Topes())
        parche.start()
        self.addCleanup(parche.stop)
        self.cliente = TestClient(main.app)

    def _post(self, ruta, cuerpo, falsa="milanesa", activo="1"):
        entorno = {"FOTOS_DE_TICKETS": activo, "PLATO_FALSO": falsa}
        with mock.patch.dict(os.environ, entorno):
            os.environ.pop("K_SERVICE", None)
            with mock.patch.object(main, "_cliente_gemini_tickets", side_effect=AssertionError("sin Gemini")):
                return self.cliente.post(f"/api/nutricion/{ruta}", json=cuerpo)

    def test_solo_texto_sin_foto(self):
        r = self._post("leer-plato", {"texto": "milanesa con pure"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.json()["partes"]), 2)

    def test_sin_foto_ni_texto_es_un_error(self):
        self.assertEqual(self._post("leer-plato", {}).status_code, 422)
        self.assertEqual(self._post("leer-plato", {"texto": "   "}).status_code, 422)

    def test_texto_con_foto_cambia_la_parte(self):
        capturado = {}

        def leer(cliente, foto, items, texto=None):
            capturado["texto"] = texto
            capturado["foto"] = foto
            return {"hay_comida": True, "partes": [{"clave": "plato:milanesa-de-carne-frita", "nombre": "Milanesa napolitana", "gramos": 150, "confianza": "alta"}]}

        with mock.patch.object(p, "leer_con_gemini", side_effect=leer), mock.patch.dict(os.environ, {"FOTOS_DE_TICKETS": "1"}), \
                mock.patch.object(main, "_cliente_gemini_tickets", return_value=object()):
            os.environ.pop("PLATO_FALSO", None)
            os.environ.pop("K_SERVICE", None)
            r = self.cliente.post("/api/nutricion/leer-plato", json={"foto": FOTO, "texto": "napolitana, comí la mitad de las papas"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(capturado["texto"], "napolitana, comí la mitad de las papas")
        self.assertIsNotNone(capturado["foto"])

    def test_preguntas_en_la_respuesta(self):
        j = self._post("leer-plato", {"foto": FOTO}, falsa="ensalada").json()
        self.assertEqual(len(j["preguntas"]), 3)
        self.assertEqual(j["preguntas"][0]["opciones"][1]["efecto"]["nombre"], "Aceite")

    def test_texto_solo_apagado_y_topes(self):
        r = self._post("leer-plato", {"texto": "algo"}, activo="0")
        self.assertEqual(r.status_code, 503)
        self.assertIn("a mano", r.json()["detail"])
        main._topes_tickets = main.tickets.Topes(por_hora_por_ip=1)
        self.assertEqual(self._post("leer-plato", {"texto": "algo"}).status_code, 200)
        self.assertEqual(self._post("corregir-plato", {"partes": [{"clave": "plato:pure-de-papas", "gramos": 100}], "frase": "x"}).status_code, 429)

    def partes(self):
        return [{"clave": "plato:arroz-blanco-cocido", "nombre": "Arroz blanco, cocido", "estado": None, "gramos": 180, "confianza": "alta"}]

    def test_corregir_era_integral(self):
        r = self._post("corregir-plato", {"partes": self.partes(), "frase": "era integral"}, falsa="arroz")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["partes"][0]["clave"], "plato:arroz-integral-cocido")
        self.assertEqual(r.json()["partes"][0]["gramos"], 180)

    def test_corregir_comi_la_mitad_manda_las_partes_y_la_frase_al_modelo(self):
        capturado = {}

        def corregir(cliente, partes, frase, items):
            capturado.update(partes=partes, frase=frase)
            return {"hay_comida": True, "partes": [{"clave": "plato:pure-de-papas", "nombre": "Puré", "gramos": 100, "confianza": "alta"}]}

        enviado = [{"clave": "plato:pure-de-papas", "nombre": "Puré", "estado": None, "gramos": 200, "confianza": "alta", "receta": "secreta"}]
        with mock.patch.object(p, "corregir_con_gemini", side_effect=corregir), mock.patch.dict(os.environ, {"FOTOS_DE_TICKETS": "1"}), \
                mock.patch.object(main, "_cliente_gemini_tickets", return_value=object()):
            os.environ.pop("PLATO_FALSO", None)
            os.environ.pop("K_SERVICE", None)
            r = self.cliente.post("/api/nutricion/corregir-plato", json={"partes": enviado, "frase": "  comí la mitad del puré "})
        self.assertEqual(r.json()["partes"][0]["gramos"], 100)
        self.assertEqual(capturado["frase"], "comí la mitad del puré")
        self.assertEqual(capturado["partes"][0]["gramos"], 200)
        self.assertNotIn("receta", str(capturado["partes"]))

    def test_corregir_limpia_la_respuesta_como_las_partes(self):
        r = self._post("corregir-plato", {"partes": self.partes(), "frase": "x"}, falsa="milanesa")
        self.assertNotIn("Calle Falsa", r.text)
        self.assertEqual(set(r.json()), {"hay_comida", "partes"})

    def test_corregir_sin_frase_o_sin_partes_es_un_error(self):
        self.assertEqual(self._post("corregir-plato", {"partes": self.partes(), "frase": " "}).status_code, 422)
        self.assertEqual(self._post("corregir-plato", {"partes": [], "frase": "x"}).status_code, 422)
        self.assertEqual(self._post("corregir-plato", {"partes": "basura", "frase": "x"}).status_code, 422)

    def test_corregir_sin_foto_y_sin_bigquery(self):
        prompt = p.armar_prompt_corregir(ITEMS, self.partes(), "era integral")
        self.assertIn('"era integral"', prompt)
        self.assertIn("Arroz blanco, cocido", prompt)
        with mock.patch.object(main.cliente_bq, "query", side_effect=AssertionError("consulto BigQuery")):
            self.assertEqual(self._post("corregir-plato", {"partes": self.partes(), "frase": "x"}, falsa="arroz").status_code, 200)


if __name__ == "__main__":
    unittest.main()
