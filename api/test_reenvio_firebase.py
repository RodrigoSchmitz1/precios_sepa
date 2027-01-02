"""
Tests del reenvio de /__/auth/ a Firebase, sin red: el pedido de salida se
reemplaza.

    cd api && SIN_BIGQUERY=1 python -m unittest test_reenvio_firebase -v
"""

import asyncio
import io
import unittest
import urllib.error
from email.message import Message
from unittest import mock

from fastapi.testclient import TestClient

import entrada
import main
import reenvio_firebase as reenvio


def encabezados(**valores) -> Message:
    m = Message()
    for nombre, valor in valores.items():
        m[nombre.replace("_", "-")] = valor
    return m


class Respuesta(io.BytesIO):
    def __init__(self, cuerpo=b"ok", estado=200, cabeceras=None):
        super().__init__(cuerpo)
        self.status = estado
        self.headers = cabeceras or encabezados(content_type="text/html")


class TestReenvio(unittest.TestCase):
    def setUp(self):
        self.cliente = TestClient(main.app)
        self.respuesta = Respuesta()
        parche = mock.patch.object(reenvio._abridor, "open", side_effect=lambda *a, **k: self.respuesta)
        self.abrir = parche.start()
        self.addCleanup(parche.stop)

    def salida(self):
        return self.abrir.call_args.args[0]

    def test_get_va_al_firebaseapp_del_proyecto_con_su_consulta(self):
        r = self.cliente.get("/__/auth/handler?apiKey=a&next=https%3A%2F%2Fotro.com")
        self.assertEqual((r.status_code, r.text), (200, "ok"))
        self.assertEqual(self.salida().full_url, reenvio.DESTINO + "/__/auth/handler?apiKey=a&next=https%3A%2F%2Fotro.com")
        self.assertEqual(self.salida().get_method(), "GET")

    def test_post_lleva_el_cuerpo(self):
        self.cliente.post("/__/auth/handler", content=b"id_token=x", headers={"content-type": "application/x-www-form-urlencoded"})
        self.assertEqual((self.salida().get_method(), self.salida().data), ("POST", b"id_token=x"))
        self.assertEqual(self.salida().get_header("Content-type"), "application/x-www-form-urlencoded")

    def test_init_json_solo_por_get(self):
        self.cliente.get("/__/firebase/init.json")
        self.assertEqual(self.salida().full_url, reenvio.DESTINO + "/__/firebase/init.json")
        self.abrir.reset_mock()
        self.assertEqual(self.cliente.post("/__/firebase/init.json").status_code, 405)
        self.abrir.assert_not_called()

    def test_no_salen_cookies_ni_authorization_ni_host(self):
        self.cliente.get("/__/auth/handler", headers={"cookie": "s=1", "authorization": "Bearer x", "x-otro": "1"})
        self.assertLessEqual({n.lower() for n in self.salida().headers}, {"accept", "accept-language", "content-type", "user-agent"})

    def test_no_vuelven_cookies(self):
        self.respuesta = Respuesta(cabeceras=encabezados(content_type="text/html", set_cookie="a=1"))
        self.assertNotIn("set-cookie", self.cliente.get("/__/auth/handler").headers)

    def test_no_acepta_otros_destinos(self):
        for ruta in (
            "/__/auth/%2e%2e/%2e%2e/otro",
            "/__/auth/..%2Fotro",
            "/__/auth//otro.com/x",
            "/__/auth/%40otro.com",
            "/__/auth/https:%2F%2Fotro.com",
            "/__/auth/a%5Cb",
            "/__/auth/a%0Ab",
            "/__/auth/",
        ):
            with self.subTest(ruta=ruta):
                self.cliente.get(ruta)
                for llamada in self.abrir.call_args_list:
                    self.assertTrue(llamada.args[0].full_url.startswith(reenvio.DESTINO + "/__/auth/"))
                self.abrir.assert_not_called()

    def test_una_redireccion_del_destino_no_se_sigue(self):
        self.assertIsNone(reenvio._SinSeguir().redirect_request(None, None, 302, "", {}, "https://otro.com"))
        self.abrir.side_effect = urllib.error.HTTPError("u", 302, "Found", encabezados(location="https://accounts.google.com/x"), io.BytesIO())
        r = self.cliente.get("/__/auth/handler", follow_redirects=False)
        self.assertEqual((r.status_code, r.headers["location"]), (302, "https://accounts.google.com/x"))

    def test_limite_de_tamano_de_ida_y_de_vuelta(self):
        r = self.cliente.post("/__/auth/handler", content=b"x" * (reenvio.MAXIMO_PEDIDO + 1))
        self.assertEqual(r.status_code, 413)
        self.abrir.assert_not_called()
        self.respuesta = Respuesta(b"x" * (reenvio.MAXIMO_RESPUESTA + 1))
        self.assertEqual(self.cliente.get("/__/auth/handler.js").status_code, 502)

    def test_limite_de_tiempo(self):
        async def nunca(*a, **k):
            await asyncio.sleep(5)

        with mock.patch.object(reenvio, "SEGUNDOS_EN_TOTAL", 0.05), mock.patch.object(reenvio.asyncio, "to_thread", nunca):
            self.assertEqual(self.cliente.get("/__/auth/handler").status_code, 502)

    def test_mientras_carga_la_api_no_se_sirve_la_pagina(self):
        self.assertIn("/__", entrada._DE_LA_API)


if __name__ == "__main__":
    unittest.main()
