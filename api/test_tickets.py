"""
Mis gastos: lectura de tickets, cruce con SEPA y endpoint (openspec
mis-gastos-y-barra-nueva). Sin llamar a Gemini ni a BigQuery.

    cd api && python -m unittest test_tickets -v
"""

import base64
import json
import os
import unittest
from datetime import date
from pathlib import Path
from unittest import mock

os.environ.setdefault("SIN_BIGQUERY", "1")

from fastapi.testclient import TestClient  # noqa: E402
from google.genai import errors  # noqa: E402

import main  # noqa: E402
import tickets  # noqa: E402
from mismo_producto import armar_indice  # noqa: E402

FIXTURES = Path(__file__).parent / "fixtures" / "tickets"


def fixture(nombre: str) -> dict:
    return json.loads((FIXTURES / f"{nombre}.json").read_text(encoding="utf-8"))


def fila(id_producto, descripcion, marca, categoria, cadena, precio):
    return {
        "id_producto": id_producto, "descripcion": descripcion, "marca": marca, "categoria": categoria,
        "cadena": cadena, "precio_mediano": precio, "precio_minimo": precio, "precio_maximo": precio,
        "sucursales": 10, "cadenas": 3, "empresas": 3, "precio_mas_bajo": precio, "precio_mas_alto": precio,
        "diferencia_pct": 0, "fecha_datos": "2026-11-18", "precio_creible": True,
    }


INDICE = armar_indice([
    fila("7790710334535", "YERBA MATE CON HIERBAS SERRANAS", "CBSE", "Yerba", "Carrefour", 1758),
    fila("7790150830444", "CACAO EN POLVO CHOCOLINO 180 G", "CHOCOLINO", "Cacao", "Carrefour", 1766),
    fila("7794396004522", "LECHE DESCREMADA UAT 1 L", "LA SUIPACHENSE", "Leche", "Carrefour", 1430),
    fila("7793147570187", "CERVEZA HEINEKEN LATA 473 ML X 6", "HEINEKEN", "Cerveza", "Coto", 515),
    fila("7790127000269", "ACEITUNAS VERDES 300 G", "VANOLI", "Conservas", "Coto", 39.9),
    fila("7790895012259", "GASEOSA COCA COLA ZERO 1,75 L", "COCA COLA", "Gaseosas", "Jumbo", 3100),
    fila("7790895067570", "GASEOSA COCA COLA SIN AZUCAR 2,25 L", "COCA COLA", "Gaseosas", "Dia", 3050),
    fila("7790895000997", "GASEOSA COCA COLA SABOR ORIGINAL 2,25 L", "COCA COLA", "Gaseosas", "Dia", 3300),
    fila("7790070012050", "FIDEOS SPAGHETTI 500 G", "LUCCHETTI", "Fideos", "Dia", 3080),
])

TABLA_CUIT = tickets.armar_tabla_cuit([
    {"cuit": "30687310434", "nombre_comercial": "Carrefour"},
    {"cuit": "30687310434", "nombre_comercial": "Market (Carrefour)"},
    {"cuit": "30548083156", "nombre_comercial": "Coto"},
    {"cuit": "30590360763", "nombre_comercial": "Jumbo"},
    {"cuit": "30590360763", "nombre_comercial": "Vea"},
    {"cuit": "30590360763", "nombre_comercial": "Disco"},
    {"cuit": "30685849751", "nombre_comercial": "Dia"},
])


def sin_elegir(_pendientes, _categorias):
    return {}


class TestLimpiarLectura(unittest.TestCase):
    def test_la_columna_del_iva_no_es_parte_del_nombre(self):
        def nombre(descripcion):
            linea = {"descripcion": descripcion, "importe": 100}
            return tickets.limpiar_lectura({"total": 100, "fotos": [{"lineas": [linea]}]})["lineas"][0]["descripcion"]

        self.assertEqual(nombre("PAN INTEGRAL (21,00)"), "PAN INTEGRAL")
        self.assertEqual(nombre("LECHE ENTERA (10,50)"), "LECHE ENTERA")
        for propio in ("GASEOSA COLA (1,5)", "YERBA (500)", "ACEITE (21) GIRASOL", "PACK (5)"):
            self.assertEqual(nombre(propio), propio)

    def test_solo_salen_los_campos_previstos(self):
        for nombre in ("carrefour", "coto", "jumbo", "dia"):
            with self.subTest(nombre):
                limpio = tickets.limpiar_lectura(fixture(nombre))
                texto = json.dumps(limpio)
                self.assertNotIn("12345678", texto)
                self.assertNotIn("5678", texto.replace("15678", ""))
                self.assertNotIn("INVENTADA", texto)
                self.assertEqual(set(limpio), {"legible", "tipo", "cadena", "cuit_comercio", "sucursal", "fecha",
                                               "comprobante", "cae", "cae_vencimiento", "total", "lineas", "descuentos"})

    def test_dos_fotos_superpuestas_se_unen_sin_repetir(self):
        limpio = tickets.limpiar_lectura(fixture("coto"))
        descripciones = [x["descripcion"] for x in limpio["lineas"]]
        self.assertEqual(descripciones.count("VINO MALBEC MARCUS BOT 750 CC"), 1)
        self.assertEqual(len(limpio["lineas"]), 6)
        # El descuento con importe negativo queda en positivo.
        self.assertIn({"descripcion": "40% VINOS/CHAM COMU", "importe": 69.2}, limpio["descuentos"])

    def test_lineas_iguales_dentro_de_una_foto_son_dos_compras(self):
        linea = {"descripcion": "LECHE", "cantidad": 1, "precio_unitario": 1000, "importe": 1000, "codigo": None}
        limpio = tickets.limpiar_lectura({"total": 2000, "fotos": [{"lineas": [linea, linea]}]})
        self.assertEqual(len(limpio["lineas"]), 2)

    def test_no_es_ticket(self):
        self.assertEqual(tickets.limpiar_lectura({"es_ticket": False}), {"legible": False})
        self.assertEqual(tickets.limpiar_lectura({"fotos": [{"lineas": []}]}), {"legible": False})

    def test_comprobante_sin_espacios_alrededor_del_guion(self):
        limpio = tickets.limpiar_lectura({"total": 10, "comprobante": "04712 - 00116390", "fotos": []})
        self.assertEqual(limpio["comprobante"], "04712-00116390")

    def test_fecha_invalida_queda_vacia(self):
        limpio = tickets.limpiar_lectura({"total": 10, "fecha": "2025-02-30", "fotos": []})
        self.assertIsNone(limpio["fecha"])

    def _fecha_leida(self, fecha):
        with mock.patch.object(tickets, "_hoy", return_value=date(2026, 12, 18)):
            return tickets.limpiar_lectura({"total": 10, "fecha": fecha, "fotos": []})["fecha"]

    def test_fecha_creible_queda(self):
        self.assertEqual(self._fecha_leida("2026-12-09"), "2026-12-09")
        self.assertEqual(self._fecha_leida("2026-09-12"), "2026-09-12")  # pasada: no se puede saber si esta invertida

    def test_fecha_futura_con_dia_y_mes_invertidos_se_da_vuelta(self):
        # el ticket dice 13-12-2026 y el modelo devolvio "2026-12-13"... o el 12 de diciembre leido al reves
        self.assertEqual(self._fecha_leida("2026-12-20"), None)  # futura y sin vuelta posible (no hay mes 20)
        self.assertEqual(self._fecha_leida("2026-11-12"), "2026-11-12")
        with mock.patch.object(tickets, "_hoy", return_value=date(2026, 3, 15)):
            limpio = tickets.limpiar_lectura({"total": 10, "fecha": "2026-12-03", "fotos": []})
        self.assertEqual(limpio["fecha"], "2026-03-12")  # 03-12 leido como 3 de diciembre, que todavia no llego

    def test_fecha_de_hace_años_queda_vacia(self):
        # "Fecha inicio act." o un año mal leido: la app usa la de hoy
        self.assertIsNone(self._fecha_leida("2024-12-09"))
        self.assertIsNone(self._fecha_leida("2027-01-05"))

    def test_fecha_de_mañana_se_acepta_por_la_hora(self):
        self.assertEqual(self._fecha_leida("2026-12-19"), "2026-12-19")

    def test_fecha_impresa_se_lee_dia_mes_año(self):
        self.assertEqual(self._fecha_leida("09-12-2026"), "2026-12-09")
        self.assertEqual(self._fecha_leida("10/12/2026"), "2026-12-10")
        self.assertEqual(self._fecha_leida("7/12/26"), "2026-12-07")
        self.assertEqual(self._fecha_leida("Fecha: 8/11/2026"), "2026-11-08")
        self.assertEqual(self._fecha_leida("13-12-2026 20:45:43"), "2026-12-13")
        self.assertIsNone(self._fecha_leida("12/31/2026"))  # no hay mes 31: no se adivina

    def test_reintenta_si_google_esta_saturado(self):
        cliente = mock.Mock()
        saturado = errors.ServerError(503, {"error": {"code": 503, "message": "high demand", "status": "UNAVAILABLE"}})
        cliente.models.generate_content.side_effect = [saturado, mock.Mock(text='{"total": 10}')]
        with mock.patch.object(tickets.time, "sleep") as dormir:
            self.assertEqual(tickets.leer_con_gemini(cliente, [b"foto"]), {"total": 10})
        self.assertEqual(cliente.models.generate_content.call_count, 2)
        dormir.assert_called_once()

    def test_no_reintenta_otros_errores_y_se_rinde_al_tercero(self):
        cliente = mock.Mock()
        malo = errors.ClientError(400, {"error": {"code": 400, "message": "mal", "status": "INVALID_ARGUMENT"}})
        cliente.models.generate_content.side_effect = malo
        with self.assertRaises(errors.ClientError):
            tickets.leer_con_gemini(cliente, [b"foto"])
        self.assertEqual(cliente.models.generate_content.call_count, 1)
        saturado = errors.ServerError(503, {"error": {"code": 503, "message": "high demand", "status": "UNAVAILABLE"}})
        cliente.models.generate_content.reset_mock()
        cliente.models.generate_content.side_effect = saturado
        with mock.patch.object(tickets.time, "sleep"), self.assertRaises(errors.ServerError):
            tickets.leer_con_gemini(cliente, [b"foto"])
        self.assertEqual(cliente.models.generate_content.call_count, 3)

    def test_el_pedido_pide_copiar_la_fecha(self):
        self.assertIn("COPIADA", tickets.prompt_leer(1))
        self.assertIn("inicio act", tickets.prompt_leer(1))


class TestOtrosComercios(unittest.TestCase):
    """Carniceria, kiosco, farmacia... (openspec tickets-de-otros-comercios)."""

    CAMPOS = {"tipo_comercio", "nombre", "fecha", "total", "comprobante", "rubro_sugerido"}

    def test_el_prompt_nombra_cada_tipo_de_comercio(self):
        prompt = tickets.prompt_leer(1)
        for tipo in tickets.TIPOS_DE_COMERCIO:
            self.assertIn(tipo, prompt)

    def test_carniceria(self):
        limpio = tickets.limpiar_lectura(fixture("carniceria"), TABLA_CUIT)
        self.assertEqual(set(limpio), {"legible", "tipo", "comercio"})
        self.assertEqual(limpio["tipo"], "comercio")
        comercio = limpio["comercio"]
        self.assertEqual(set(comercio), self.CAMPOS)
        self.assertEqual((comercio["tipo_comercio"], comercio["nombre"], comercio["total"], comercio["fecha"]),
                         ("carniceria", "Carnicería Don Pepe", 18400, "2026-12-12"))

    def test_captura_de_mercado_pago_no_deja_datos_del_pagador(self):
        limpio = tickets.limpiar_lectura(fixture("mercadopago"), TABLA_CUIT)
        self.assertEqual(limpio["comercio"]["nombre"], "Verdulería El Tano")
        self.assertEqual(limpio["comercio"]["total"], 9300)
        texto = json.dumps(limpio)
        for dato in ("INVENTADA", "0000003100012345678901", "inventada.mp", "99887766554"):
            self.assertNotIn(dato, texto)

    def test_sin_total_ni_nombre_es_ilegible(self):
        crudo = {"es_ticket": True, "tipo": "comercio", "nombre_comercio": None, "total": None}
        self.assertEqual(tickets.limpiar_lectura(crudo), {"legible": False})

    def test_comercio_sin_total(self):
        crudo = {"es_ticket": True, "tipo": "comercio", "nombre_comercio": "Panadería La Espiga", "total": None}
        comercio = tickets.limpiar_lectura(crudo, TABLA_CUIT)["comercio"]
        self.assertIsNone(comercio["total"])
        self.assertEqual(comercio["nombre"], "Panadería La Espiga")

    def test_nota_a_mano_sin_nombre_ni_fecha(self):
        crudo = {"es_ticket": True, "tipo": "comercio", "tipo_comercio": "verduleria", "total": 6500}
        comercio = tickets.limpiar_lectura(crudo)["comercio"]
        self.assertIsNone(comercio["nombre"])
        self.assertIsNone(comercio["fecha"])

    def test_tipo_inventado_pasa_a_otro(self):
        crudo = {"es_ticket": True, "tipo": "comercio", "tipo_comercio": "heladeria",
                 "nombre_comercio": "x" * 80, "rubro_sugerido": "y" * 80, "total": 100}
        comercio = tickets.limpiar_lectura(crudo)["comercio"]
        self.assertEqual(comercio["tipo_comercio"], "otro")
        self.assertEqual(len(comercio["nombre"]), 40)
        self.assertEqual(len(comercio["rubro_sugerido"]), 30)

    def test_una_cadena_de_sepa_es_super_aunque_el_modelo_diga_comercio(self):
        por_cuit = {**fixture("coto"), "tipo": "comercio"}
        self.assertEqual(tickets.limpiar_lectura(por_cuit, TABLA_CUIT)["tipo"], "super")
        por_nombre = {"es_ticket": True, "tipo": "comercio", "nombre_comercio": "COTO", "total": 100}
        limpio = tickets.limpiar_lectura(por_nombre, TABLA_CUIT)
        self.assertEqual((limpio["tipo"], limpio["cadena"]), ("super", "COTO"))

    def test_un_nombre_que_contiene_el_de_una_cadena_no_es_super(self):
        for nombre in ("Panadería La Media Luna", "Kiosco del Día", "Cotolengo Don Orione"):
            with self.subTest(nombre):
                crudo = {"es_ticket": True, "tipo": "comercio", "nombre_comercio": nombre, "total": 100}
                self.assertEqual(tickets.limpiar_lectura(crudo, TABLA_CUIT)["tipo"], "comercio")


class TestCadena(unittest.TestCase):
    def test_por_cuit(self):
        self.assertEqual(tickets.cadenas_del_ticket("COTO", "30548083156", TABLA_CUIT), ["Coto"])
        self.assertEqual(tickets.cadenas_del_ticket("Carrefour", "30687310434", TABLA_CUIT)[0], "Carrefour")
        self.assertIn("Market (Carrefour)", tickets.cadenas_del_ticket("Carrefour", "30687310434", TABLA_CUIT))

    def test_nombre_exacto_gana_el_empate(self):
        tabla = tickets.armar_tabla_cuit([
            {"cuit": "30687310434", "nombre_comercial": "Maxi (Carrefour)"},
            {"cuit": "30687310434", "nombre_comercial": "Carrefour"},
        ])
        self.assertEqual(tickets.cadenas_del_ticket("Carrefour", "30687310434", tabla)[0], "Carrefour")

    def test_el_nombre_elige_dentro_de_la_empresa(self):
        self.assertEqual(tickets.cadenas_del_ticket("Jumbo", "30590360763", TABLA_CUIT)[0], "Jumbo")
        self.assertEqual(tickets.cadenas_del_ticket("DISCO", "30590360763", TABLA_CUIT)[0], "Disco")

    def test_sin_cuit_por_nombre(self):
        self.assertEqual(tickets.cadenas_del_ticket("DIA", None, TABLA_CUIT), ["Dia"])
        self.assertEqual(tickets.cadenas_del_ticket("Carrefour Market", None, TABLA_CUIT)[0], "Market (Carrefour)")


class TestVincular(unittest.TestCase):
    def vincular(self, nombre, elegir=sin_elegir):
        return tickets.vincular(tickets.limpiar_lectura(fixture(nombre)), INDICE, TABLA_CUIT, elegir)

    def test_carrefour_y_jumbo_por_codigo(self):
        for nombre in ("carrefour", "jumbo"):
            with self.subTest(nombre):
                ticket = self.vincular(nombre)
                self.assertTrue(all(x["vinculo"] == "codigo" for x in ticket["lineas"]))

    def test_coto_codigo_con_cero_adelante_y_pesable(self):
        ticket = self.vincular("coto")
        por_texto = {x["descripcion"]: x for x in ticket["lineas"]}
        self.assertEqual(por_texto["CERVEZA 473 ML X 6 UNIHEINEKEN PAK"]["id_producto"], "7793147570187")
        self.assertEqual(por_texto["CERVEZA 473 ML X 6 UNIHEINEKEN PAK"]["categoria"], "Cerveza")
        self.assertEqual(por_texto["ACEITUNAS VERDES VANOLI POU 300 GRM"]["vinculo"], "codigo")
        # El pesable (empieza con 2) no se vincula por codigo ni tiene candidatos (cantidad no entera).
        self.assertEqual(por_texto["MANI SIN SAL X KG"]["vinculo"], "ninguno")

    def test_el_nombre_es_el_que_se_ve_en_el_sitio(self):
        indice = {"7793147570187": {"descripcion": "HAMB CLASICA X12", "marca": "SWIFT", "categoria": None}}
        linea = {"codigo": "7793147570187", "descripcion": "HAMB", "cantidad": 1, "precio_unitario": 1, "importe": 1}
        ticket = tickets.vincular({"lineas": [linea]}, indice, TABLA_CUIT, sin_elegir)
        self.assertEqual(ticket["lineas"][0]["nombre"], "HAMBURGUESA CLÁSICA X12")

    def test_dia_por_candidato(self):
        vistos = {}

        def elegir(pendientes, categorias):
            vistos["pendientes"] = pendientes
            coca = next(p for p in pendientes if p["descripcion"] == "GASEOSA COCA SIN AZU")
            return {"lineas": [{"n": coca["n"], "id_producto": coca["candidatos"][0]["id_producto"]},
                               {"n": 1, "id_producto": None, "categoria": "Inventada"}]}

        ticket = self.vincular("dia", elegir)
        coca = vistos["pendientes"][0]
        ids = [c["id_producto"] for c in coca["candidatos"]]
        # Mismas palabras y precio parecido en Dia; los fideos no comparten palabras.
        self.assertEqual(ids[0], "7790895067570")
        self.assertNotIn("7790070012050", ids)
        self.assertLessEqual(len(ids), tickets.CANDIDATOS_POR_LINEA)
        self.assertEqual(ticket["lineas"][0]["vinculo"], "candidato")
        self.assertEqual(ticket["lineas"][0]["categoria"], "Gaseosas")
        # Categoria fuera de la lista del sitio: queda en Otros.
        self.assertEqual(ticket["lineas"][1]["categoria"], "Otros")

    def test_no_se_acepta_un_id_que_no_era_candidato(self):
        ticket = self.vincular("dia", lambda p, c: {"lineas": [{"n": 0, "id_producto": "7790710334535"}]})
        self.assertEqual(ticket["lineas"][0]["vinculo"], "ninguno")

    def test_sin_lineas_pendientes_no_llama_al_paso_2(self):
        elegir = mock.Mock(return_value={})
        self.vincular("jumbo", elegir)
        elegir.assert_not_called()


class TestTicketDeMayorista(unittest.TestCase):
    """openspec sumar-mayoristas: los precios de un mayorista viven aparte en el
    indice; un ticket de Makro igual encuentra sus candidatos."""

    def test_candidatos_de_un_mayorista(self):
        indice = armar_indice([
            fila("7790070012050", "FIDEOS SPAGHETTI 500 G", "LUCCHETTI", "Fideos", "Dia", 1500),
            {**fila("7790070012050", "FIDEOS SPAGHETTI 500 G", "LUCCHETTI", "Fideos", "Makro", 1200),
             "formato": "mayorista", "unidades_bulto": 20, "precio_bulto": 24000},
        ])
        linea = {"descripcion": "FIDEOS LUCCHETTI SPAG", "cantidad": 20, "precio_unitario": 1210}
        self.assertEqual(
            [c["id_producto"] for c in tickets.candidatos(indice, linea, ["Makro"])], ["7790070012050"])
        # El precio de super no se toma como precio de Makro.
        self.assertEqual(tickets.candidatos(indice, {**linea, "precio_unitario": 1500}, ["Makro"]), [])


class TestTopes(unittest.TestCase):
    def test_por_ip(self):
        topes = tickets.Topes(por_hora_por_ip=2, por_dia=100)
        self.assertIsNone(topes.permitir("1.1.1.1", 0))
        self.assertIsNone(topes.permitir("1.1.1.1", 10))
        self.assertEqual(topes.permitir("1.1.1.1", 20), "ip")
        self.assertIsNone(topes.permitir("2.2.2.2", 20))
        self.assertIsNone(topes.permitir("1.1.1.1", 3700))

    def test_por_dia(self):
        topes = tickets.Topes(por_hora_por_ip=100, por_dia=2)
        topes.permitir("a", 0)
        topes.permitir("b", 1)
        self.assertEqual(topes.permitir("c", 2), "dia")


FOTO = base64.b64encode(b"\xff\xd8 foto de prueba").decode()


class TestEndpoint(unittest.TestCase):
    RUTA = "/api/gastos/leer-ticket"

    def setUp(self):
        self.cliente = TestClient(main.app, raise_server_exceptions=False)
        main._topes_tickets = tickets.Topes()
        self.parches = [
            mock.patch.dict(os.environ, {"FOTOS_DE_TICKETS": "1"}),
            mock.patch.object(main, "_indice_mismo_producto", return_value=INDICE),
            mock.patch.object(main, "_tabla_cuit", return_value=TABLA_CUIT),
            mock.patch.object(main, "_cliente_gemini_tickets", return_value=object()),
        ]
        for p in self.parches:
            p.start()

    def tearDown(self):
        for p in self.parches:
            p.stop()

    def test_lee_y_vincula(self):
        with mock.patch.object(tickets, "leer_con_gemini", return_value=fixture("jumbo")), \
             mock.patch.object(main.cliente_bq, "query", side_effect=AssertionError("consulta a BigQuery")) as query:
            respuesta = self.cliente.post(self.RUTA, json={"fotos": [FOTO]})
        self.assertEqual(respuesta.status_code, 200)
        cuerpo = respuesta.json()
        self.assertTrue(cuerpo["legible"])
        self.assertEqual(cuerpo["tipo"], "super")
        self.assertEqual(cuerpo["ticket"]["lineas"][0]["id_producto"], "7790895012259")
        self.assertEqual(cuerpo["constantes"]["cobertura_minima_comparacion"], tickets.COBERTURA_MINIMA_COMPARACION)
        self.assertNotIn("12345678", respuesta.text)
        query.assert_not_called()

    def test_otro_comercio_no_vincula_ni_llama_al_paso_elegir(self):
        for nombre in ("carniceria", "mercadopago"):
            with self.subTest(nombre), \
                 mock.patch.object(tickets, "leer_con_gemini", return_value=fixture(nombre)), \
                 mock.patch.object(tickets, "vincular", side_effect=AssertionError("no se vincula")), \
                 mock.patch.object(tickets, "elegir_con_gemini", side_effect=AssertionError("no se elige")):
                respuesta = self.cliente.post(self.RUTA, json={"fotos": [FOTO]})
                self.assertEqual(respuesta.status_code, 200)
                self.assertEqual(respuesta.json()["tipo"], "comercio")
                self.assertNotIn("INVENTADA", respuesta.text)
                self.assertNotIn("0000003100012345678901", respuesta.text)

    def test_foto_ilegible(self):
        with mock.patch.object(tickets, "leer_con_gemini", return_value={"es_ticket": False}):
            respuesta = self.cliente.post(self.RUTA, json={"fotos": [FOTO]})
        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(respuesta.json(), {"legible": False})

    def test_mas_de_tres_fotos(self):
        respuesta = self.cliente.post(self.RUTA, json={"fotos": [FOTO] * 4})
        self.assertEqual(respuesta.status_code, 422)

    def test_foto_que_no_es_base64(self):
        respuesta = self.cliente.post(self.RUTA, json={"fotos": ["esto no es base64 !!"]})
        self.assertEqual(respuesta.status_code, 422)

    def test_foto_demasiado_grande(self):
        grande = base64.b64encode(b"x" * (tickets.MAXIMO_BYTES_POR_FOTO + 1)).decode()
        respuesta = self.cliente.post(self.RUTA, json={"fotos": [grande]})
        self.assertEqual(respuesta.status_code, 413)

    def test_tope_por_ip(self):
        main._topes_tickets = tickets.Topes(por_hora_por_ip=1)
        with mock.patch.object(tickets, "leer_con_gemini", return_value=fixture("jumbo")):
            self.assertEqual(self.cliente.post(self.RUTA, json={"fotos": [FOTO]}).status_code, 200)
            respuesta = self.cliente.post(self.RUTA, json={"fotos": [FOTO]})
        self.assertEqual(respuesta.status_code, 429)
        self.assertIn("hora", respuesta.json()["detail"])

    def test_limite_de_gemini_es_503_con_mensaje(self):
        error = errors.ClientError(429, {"error": {"code": 429, "message": "x", "status": "X"}})
        with mock.patch.object(tickets, "leer_con_gemini", side_effect=error):
            respuesta = self.cliente.post(self.RUTA, json={"fotos": [FOTO]})
        self.assertEqual(respuesta.status_code, 503)
        self.assertIn("Probá de nuevo en un minuto", respuesta.json()["detail"])


class TestFotosApagadas(unittest.TestCase):
    """Sin FOTOS_DE_TICKETS=1 la API no lee fotos y la pagina lo sabe (2026-11-23)."""

    def setUp(self):
        self.cliente = TestClient(main.app, raise_server_exceptions=False)
        # El estado tambien trae los rubros (app-para-el-usuario): sin indice, vacios.
        # Parcheado para que no salga a cargarlo en segundo plano.
        parche = mock.patch.object(main, "_indice_si_esta_cargado", return_value=None)
        parche.start()
        self.addCleanup(parche.stop)

    def test_apagadas_por_defecto(self):
        with mock.patch.dict(os.environ, {}, clear=False):
            os.environ.pop("FOTOS_DE_TICKETS", None)
            self.assertIs(self.cliente.get("/api/gastos/estado").json()["fotos"], False)
            with mock.patch.object(tickets, "leer_con_gemini") as gemini:
                r = self.cliente.post("/api/gastos/leer-ticket", json={"fotos": [FOTO]})
                gemini.assert_not_called()
            self.assertEqual(r.status_code, 503)
            self.assertIn("anotar el monto", r.json()["detail"])

    def test_prendidas(self):
        with mock.patch.dict(os.environ, {"FOTOS_DE_TICKETS": "1"}):
            self.assertIs(self.cliente.get("/api/gastos/estado").json()["fotos"], True)


if __name__ == "__main__":
    unittest.main()
