"""
El aviso de promo bancaria (openspec aviso-de-promo-bancaria), sin red ni BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_avisos_promos -v
"""

import base64
import io
import json
import os
import subprocess
import sys
import unittest
from contextlib import redirect_stdout
from datetime import datetime, timedelta
from pathlib import Path
from unittest import mock
from zoneinfo import ZoneInfo

from fastapi.testclient import TestClient

import almacen
import avisos_promos as ap
import cuenta
import main
import promos_bancarias

CASOS = json.loads((Path(__file__).parent / "fixtures" / "aviso_de_promo.json").read_text(encoding="utf-8"))
ARGENTINA = ZoneInfo("America/Argentina/Buenos_Aires")
MARTES_9 = datetime(2027, 1, 5, 9, 0, tzinfo=ARGENTINA)
DIRECCION = "https://web.push.apple.com/QHxyz-direccion-larga-1"
CLAVES = {"p256dh": "B" * 87, "auth": "a" * 22}
TAREA = "tarea@proyecto.iam.gserviceaccount.com"


class LaRegla(unittest.TestCase):
    def test_casos_compartidos_con_la_app(self):
        for caso in CASOS["casos"]:
            with self.subTest(caso["nombre"]):
                e = ap.elegir_promo(caso["promos"], caso["preferencias"], caso["hoy"], caso["ultimo_aviso"])
                visto = e and {"id": e["promo"]["id"], "fecha": e["fecha"], "cadena": e["cadena"]}
                self.assertEqual(visto, caso["esperado"])

    def test_cada_super_se_escribe_como_en_pantalla(self):
        for cadena, nombre in CASOS["nombres"].items():
            self.assertEqual(ap.nombre_cadena(cadena), nombre)


def promo(id="coto-martes", dias=("martes",), porcentaje=25, **cambios):
    base = {
        "id": id, "entidad": "MODO", "cadenas": ["Coto"], "dias": list(dias), "porcentaje": porcentaje,
        "medio": "qr", "tipo": "reintegro", "canal": "sucursal", "segmento": None, "rubros": None, "tope": None,
        "vigente_desde": "2027-01-01", "vigente_hasta": "2027-01-31", "revisada": "2027-01-02",
        "fuente": "https://www.coto.com.ar/descuentos",
    }
    base.update(cambios)
    return base


class Base(unittest.TestCase):
    modo = "1"

    def setUp(self):
        self.al = almacen.AlmacenMemoria()
        cuenta.usar_almacen(self.al)
        self.promos = [promo(), promo("jubilados", ["jueves"], 10, segmento="jubilados", entidad="Cuenta DNI")]
        self.momento = MARTES_9
        self.enviados = []
        self.respuesta = 201
        entorno = {
            "AVISOS_PROMOS": self.modo, "AVISOS_VAPID_PUBLICA": "publica", "AVISOS_IDENTIDAD": TAREA,
            "AVISOS_AUDIENCIA": "https://sitio/api/avisos/enviar",
        }
        parches = [
            mock.patch.dict(os.environ, entorno),
            mock.patch.object(ap, "ahora", lambda: self.momento),
            mock.patch.object(ap.promos_bancarias, "leer", lambda *a: self.promos),
            mock.patch.object(ap, "enviador", self._enviar),
            mock.patch.object(ap, "verificador", self._verificar),
        ]
        for p in parches:
            p.start()
            self.addCleanup(p.stop)
        ap.guardados_por_hora.reiniciar()
        ap.consultas_por_hora.reiniciar()
        self.cliente = TestClient(main.api)

    def _enviar(self, suscripcion, datos, ttl):
        self.enviados.append((suscripcion, json.loads(datos), ttl))
        if isinstance(self.respuesta, Exception):
            raise self.respuesta
        return self.respuesta

    def _verificar(self, token):
        if token != "bueno":
            if token == "otro":
                return {"email": "cualquiera@gmail.com", "email_verified": True}
            raise ValueError("firma")
        return {"email": TAREA, "email_verified": True}

    def guardar(self, direccion=DIRECCION, ip="1.1.1.1", **cambios):
        cuerpo = {"direccion": direccion, "claves": CLAVES, "bancos": ["MODO"], "segmentos": [], "cadenas": ["Coto", "Dia"], "dia": None}
        cuerpo.update(cambios)
        return self.cliente.post("/avisos/guardar", json=cuerpo, headers={"x-forwarded-for": ip})

    def disparar(self, token="bueno"):
        encabezados = {"authorization": f"Bearer {token}"} if token else {}
        return self.cliente.post("/avisos/enviar", headers=encabezados)

    def guardados(self):
        return self.al.volcado().get(ap.COLECCION, {})

    def contador(self):
        return (self.al.get(*ap.CONTADOR) or {}).get("cantidad", 0)


class Guardar(Base):
    def test_guardar_y_borrar(self):
        self.assertEqual(self.guardar().status_code, 200)
        self.assertEqual(len(self.guardados()), 1)
        self.assertEqual(self.contador(), 1)
        # Guardar de nuevo el mismo telefono no ocupa otro lugar.
        self.guardar(dia="sabado")
        self.assertEqual(self.contador(), 1)
        self.assertEqual(self.cliente.post("/avisos/borrar", json={"direccion": DIRECCION}).json(), {"borrado": True})
        self.assertEqual(self.guardados(), {})
        self.assertEqual(self.contador(), 0)

    def test_direccion_ajena_o_http(self):
        for direccion in (
            "https://example.com/avisame",
            "http://fcm.googleapis.com/fcm/send/x",
            "https://fcm.googleapis.com.malo.com/x",
            "https://malopush.apple.com/x",
            "https://fcm.googleapis.com:8080/x",
            "https://usuario@fcm.googleapis.com/x",
            "https://malo.com\\@fcm.googleapis.com/x",
            "https://127.0.0.1/x",
        ):
            with self.subTest(direccion):
                self.assertEqual(self.guardar(direccion).status_code, 422)
        self.assertEqual(self.guardados(), {})

    def test_los_cuatro_servicios_valen(self):
        for direccion in (
            "https://fcm.googleapis.com/fcm/send/abc",
            "https://web.push.apple.com/abc",
            "https://updates.push.services.mozilla.com/wpush/v2/abc",
            "https://wns2-par02p.notify.windows.com/w/?token=abc",
        ):
            with self.subTest(direccion):
                self.assertTrue(ap.direccion_valida(direccion))

    def test_banco_inventado_y_dia_inventado(self):
        self.assertEqual(self.guardar(bancos=["Banco de Nadie"]).status_code, 422)
        self.assertEqual(self.guardar(segmentos=["astronautas"]).status_code, 422)
        self.assertEqual(self.guardar(dia="feriado").status_code, 422)
        self.assertEqual(self.guardados(), {})

    def test_un_banco_ya_guardado_sigue_valiendo_sin_promos(self):
        self.guardar()
        self.promos = []
        self.assertEqual(self.guardar(cadenas=["Dia"]).status_code, 200)

    def test_tope_lleno(self):
        with mock.patch.dict(ap.TOPE_TELEFONOS, {"prendido": 1}):
            self.assertEqual(self.guardar().status_code, 200)
            r = self.guardar("https://web.push.apple.com/otro")
            self.assertEqual((r.status_code, r.json()["detail"]["motivo"]), (429, "lleno"))
            # El que ya estaba puede cambiar lo suyo.
            self.assertEqual(self.guardar(dia="lunes").status_code, 200)

    def test_tope_de_pedidos_por_conexion(self):
        for _ in range(ap.TOPE_GUARDAR_POR_HORA):
            self.assertEqual(self.guardar().status_code, 200)
        self.assertEqual(self.guardar().status_code, 429)
        self.assertEqual(self.guardar(ip="2.2.2.2").status_code, 200)

    def test_reemplaza_la_direccion_perdida_sin_olvidar_el_ultimo_aviso(self):
        self.guardar()
        self.disparar()
        r = self.guardar("https://web.push.apple.com/nueva", reemplaza=DIRECCION)
        self.assertEqual(r.json()["ultimo_aviso"], "2027-01-05")
        self.assertEqual([d["direccion"] for d in self.guardados().values()], ["https://web.push.apple.com/nueva"])
        self.assertEqual(self.contador(), 1)

    def test_mio_dice_el_ultimo_aviso_y_renueva_una_vez_por_semana(self):
        self.guardar()
        mio = lambda: self.cliente.post("/avisos/mio", json={"direccion": DIRECCION}).json()
        self.assertEqual(mio(), {"existe": True, "ultimo_aviso": None})
        renovado = lambda: next(iter(self.guardados().values()))["renovado"]
        self.momento = MARTES_9 + timedelta(days=6)
        mio()
        self.assertEqual(renovado(), "2027-01-05")
        self.momento = MARTES_9 + timedelta(days=7)
        mio()
        self.assertEqual(renovado(), "2027-01-12")
        self.assertEqual(self.cliente.post("/avisos/mio", json={"direccion": "https://web.push.apple.com/x"}).json()["existe"], False)


class Lo_que_queda_guardado(Base):
    def test_solo_lo_minimo_y_nada_de_zona_ip_ni_cuenta(self):
        self.guardar(ip="203.0.113.7")
        [doc] = self.guardados().values()
        self.assertEqual(set(doc), {"direccion", "p256dh", "auth", "bancos", "segmentos", "cadenas", "dia", "ultimo_aviso", "renovado"})
        todo = json.dumps(self.al.volcado())
        for prohibido in ("203.0.113.7", "Palermo", "zona", "uid", "latitud"):
            self.assertNotIn(prohibido, todo)
        # Un campo de mas (la zona) se rechaza en vez de guardarse.
        self.assertEqual(self.guardar(zona="Palermo").status_code, 422)

    def test_los_registros_no_muestran_direccion_claves_ni_bancos(self):
        salida = io.StringIO()
        with redirect_stdout(salida):
            self.guardar()
            self.respuesta = RuntimeError(f"fallo al mandar a {DIRECCION} con {CLAVES['auth']}")
            self.disparar()
            self.respuesta = 500
            self.disparar()
        registro = salida.getvalue()
        self.assertIn("avisos:", registro)
        for secreto in (DIRECCION, CLAVES["auth"], CLAVES["p256dh"], "MODO"):
            self.assertNotIn(secreto, registro)


class Envio(Base):
    def test_llega_el_martes_y_vence_a_la_noche(self):
        self.guardar()
        r = self.disparar()
        self.assertEqual(r.json(), {"enviados": 1, "sin_aviso": 0, "borrados": 0, "fallidos": 0})
        [(suscripcion, datos, ttl)] = self.enviados
        self.assertEqual(suscripcion, {"endpoint": DIRECCION, "keys": CLAVES})
        self.assertEqual(datos["titulo"], "Hoy, 25 % en Coto con MODO")
        self.assertEqual(datos["url"], "/?aviso=coto-martes&dia=2027-01-05")
        self.assertEqual(ttl, 15 * 3600)

    def test_dos_corridas_mandan_uno(self):
        self.guardar()
        self.disparar()
        self.momento = MARTES_9 + timedelta(minutes=30)
        self.assertEqual(self.disparar().json()["enviados"], 0)
        self.assertEqual(len(self.enviados), 1)

    def test_dos_a_la_vez_mandan_uno(self):
        """Las dos leyeron el documento antes de que ninguna marque."""
        self.guardar()
        [(id_doc, doc)] = self.al.query(ap.COLECCION)
        promos = ap._promos()
        resultados = [ap._avisar_uno(self.al, id_doc, dict(doc), promos, MARTES_9) for _ in range(2)]
        self.assertEqual(resultados, ["enviados", "sin_aviso"])
        self.assertEqual(len(self.enviados), 1)

    def test_falla_pasajera_se_reintenta_a_las_nueve_y_media(self):
        self.guardar()
        self.respuesta = 503
        self.assertEqual(self.disparar().json()["fallidos"], 1)
        self.respuesta = 201
        self.momento = MARTES_9 + timedelta(minutes=30)
        self.assertEqual(self.disparar().json()["enviados"], 1)

    def test_lo_que_no_se_entrego_el_martes_no_llega_el_miercoles(self):
        self.guardar()
        self.respuesta = 503
        self.disparar()
        self.respuesta = 201
        self.momento = MARTES_9 + timedelta(days=1)
        self.assertEqual(self.disparar().json()["enviados"], 0)

    def test_uno_por_semana(self):
        self.promos = [promo(dias=promos_bancarias.DIAS)]
        self.guardar()
        for i in range(13):
            self.momento = MARTES_9 + timedelta(days=i)
            self.disparar()
        self.assertEqual([d["url"][-10:] for _, d, _ in self.enviados], ["2027-01-05", "2027-01-11", "2027-01-17"])

    def test_ya_no_existe_se_borra(self):
        for codigo in (404, 410):
            with self.subTest(codigo):
                self.guardar()
                self.respuesta = codigo
                self.assertEqual(self.disparar().json()["borrados"], 1)
                self.assertEqual(self.guardados(), {})
                self.assertEqual(self.contador(), 0)

    def test_180_dias_sin_abrir_se_borra(self):
        self.guardar()
        self.momento = MARTES_9 + timedelta(days=181)
        self.assertEqual(self.disparar().json()["borrados"], 1)
        self.assertEqual((self.guardados(), self.enviados), ({}, []))

    def test_faltan_las_promos_del_mes(self):
        self.guardar()
        self.promos = [promo(vigente_desde="2026-12-01", vigente_hasta="2026-12-31", revisada="2026-12-30")]
        self.assertEqual(self.disparar().json(), {"enviados": 0, "sin_aviso": 1, "borrados": 0, "fallidos": 0})

    def test_sin_token_o_con_uno_ajeno(self):
        self.guardar()
        for token in (None, "cualquiera", "otro"):
            with self.subTest(token):
                self.assertEqual(self.disparar(token).status_code, 401)
        self.assertEqual(self.enviados, [])

    def test_sin_identidad_configurada_no_entra_nadie(self):
        with mock.patch.dict(os.environ, {"AVISOS_IDENTIDAD": ""}):
            self.assertEqual(self.disparar().status_code, 401)

    def test_no_consulta_bigquery(self):
        self.guardar()
        with mock.patch.object(main.cliente_bq, "query", side_effect=AssertionError("BigQuery")):
            self.assertEqual(self.disparar().json()["enviados"], 1)

    def test_no_sigue_redirecciones(self):
        sesion = ap._sesion_sin_redirecciones()
        with mock.patch("requests.Session.request") as pedido:
            sesion.post("https://fcm.googleapis.com/x", allow_redirects=True)
        self.assertFalse(pedido.call_args.kwargs["allow_redirects"])

    def test_pywebpush_cifra_firma_y_devuelve_el_estado(self):
        """El envio de verdad, sin red: solo se reemplaza el pedido HTTP."""
        from cryptography.hazmat.primitives import serialization
        from cryptography.hazmat.primitives.asymmetric import ec

        b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=").decode()
        def publica(clave):
            return clave.public_key().public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)
        servidor, telefono = ec.generate_private_key(ec.SECP256R1()), ec.generate_private_key(ec.SECP256R1())
        privada = b64(servidor.private_numbers().private_value.to_bytes(32, "big"))
        sus = {"endpoint": DIRECCION, "keys": {"p256dh": b64(publica(telefono)), "auth": b64(os.urandom(16))}}
        entorno = {"AVISOS_VAPID_PRIVADA": privada, "AVISOS_VAPID_SUB": "https://sitio.example"}
        for estado_http, esperado in ((201, 201), (410, 410), (302, 302)):
            with self.subTest(estado_http), mock.patch.dict(os.environ, entorno), mock.patch("requests.Session.request") as pedido:
                pedido.return_value = mock.Mock(status_code=estado_http, reason="x", text="")
                self.assertEqual(ap._enviar_con_webpush(sus, "{}", 60), esperado)
                self.assertTrue(pedido.call_args.kwargs["headers"]["authorization"].startswith("vapid "))


class Apagado(Base):
    modo = ""

    def test_apagado(self):
        self.assertEqual(self.cliente.get("/avisos/estado").json(), {"activo": False, "prueba": False, "clave_publica": None})
        r = self.guardar()
        self.assertEqual((r.status_code, r.json()["detail"]), (404, {"activo": False}))
        self.assertEqual(self.cliente.post("/avisos/mio", json={"direccion": DIRECCION}).status_code, 404)
        self.assertEqual(self.disparar().status_code, 404)

    def test_borrar_sigue_andando(self):
        with mock.patch.dict(os.environ, {"AVISOS_PROMOS": "1"}):
            self.guardar()
        self.assertEqual(self.cliente.post("/avisos/borrar", json={"direccion": DIRECCION}).status_code, 200)
        self.assertEqual(self.guardados(), {})


class EnPrueba(Base):
    modo = "prueba"

    def test_se_ofrece_como_prueba_con_diez_lugares(self):
        self.assertEqual(self.cliente.get("/avisos/estado").json(), {"activo": False, "prueba": True, "clave_publica": "publica"})
        for i in range(10):
            self.assertEqual(self.guardar(f"https://web.push.apple.com/{i}").status_code, 200)
        self.assertEqual(self.guardar("https://web.push.apple.com/11").status_code, 429)


class Arranque(unittest.TestCase):
    def test_no_importa_pywebpush(self):
        r = subprocess.run(
            [sys.executable, "-c", "import sys, main; sys.exit('pywebpush' in sys.modules)"],
            cwd=Path(__file__).parent, env={**os.environ, "SIN_BIGQUERY": "1"}, capture_output=True, text=True,
        )
        self.assertEqual(r.returncode, 0, r.stderr)

    def test_las_promos_que_todavia_no_empezaron_van_aparte(self):
        hoy = MARTES_9.date()
        r = promos_bancarias.vigentes([promo(), promo("despues", vigente_desde="2027-01-10"), promo("lejos", vigente_desde="2027-01-19")], hoy)
        self.assertEqual([p["id"] for p in r["promos"]], ["coto-martes"])
        self.assertEqual([p["id"] for p in r["proximas"]], ["despues"])


if __name__ == "__main__":
    unittest.main()
