"""
Puntos de Changuito (openspec puntos-changuito), con el almacen en memoria,
tokens falsos y un indice de productos falso: sin red ni BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_puntos -v
"""

import os
import re
import unittest
from datetime import date
from unittest import mock

from fastapi.testclient import TestClient

import almacen
import cuenta
import espacio
import main
import puntos
from test_cuentas import h, verificador_falso

HOY = date(2026, 12, 21)
INDICE = {
    "7790001": {"descripcion": "Gaseosa cola 2,25 L", "marca": "Cola Co", "categoria": "Bebidas"},
    "7790002": {"descripcion": "Jugo naranja 1 L", "marca": "cola  co", "categoria": "Bebidas"},
    "7790003": {"descripcion": "Fideos 500 g", "marca": "Don Pasta", "categoria": "Almacén"},
    "7790004": {"descripcion": "Pan lactal", "marca": "Sin marca", "categoria": "Panificados"},
    "7790005": {"descripcion": "Yerba 1 kg", "marca": "Mate Ñandú", "categoria": "Almacén"},
}


def ticket(lineas, comprobante="0001-00000001", cae="71234567890123", fecha="2026-12-20", total=None, **extra):
    return {"cuit": "30-12345678-9", "comprobante": comprobante, "cae": cae, "cae_vencimiento": "2026-12-30", "fecha": fecha,
            "total": total if total is not None else sum(i for _, i in lineas),
            "lineas": [{"id_producto": p, "importe": i} for p, i in lineas], **extra}


class PuntosBase(unittest.TestCase):
    def setUp(self):
        self.entorno = mock.patch.dict(os.environ, {"CUENTAS_ACTIVAS": "1", "PUNTOS_ACTIVOS": "1", "CUENTAS_ALMACEN": "memoria"})
        self.entorno.start()
        self.al = almacen.AlmacenMemoria()
        cuenta.usar_almacen(self.al)
        cuenta.pedidos.reiniciar()
        cuenta.uso.reiniciar()
        self.verificador = mock.patch.object(cuenta, "verificador", verificador_falso)
        self.verificador.start()
        self.indice = mock.patch.object(puntos, "proveedor_indice", lambda: INDICE)
        self.indice.start()
        self.fecha = mock.patch.object(puntos, "hoy", lambda: HOY)
        self.fecha.start()
        self.cliente = TestClient(main.app)

    def tearDown(self):
        for m in (self.fecha, self.indice, self.verificador, self.entorno):
            m.stop()

    def post(self, ruta, quien, **cuerpo):
        return self.cliente.post(f"/api{ruta}", json=cuerpo or None, headers=h(quien))

    def entrar(self, uid):
        self.assertEqual(self.post("/cuenta/entrar", uid).status_code, 200)

    def sumar(self, uid, t):
        r = self.post("/puntos/ticket", uid, **t)
        self.assertEqual(r.status_code, 200, r.text)
        return r.json()

    def saldo(self, uid):
        return self.post("/puntos", uid).json()["saldo"]


class TestReglas(unittest.TestCase):
    def test_marca_normalizada(self):
        self.assertEqual(puntos.normalizar_marca("  Mate  Ñandú "), "MATE NANDU")
        for malo in (None, "", "Sin marca", "S/M", 5):
            self.assertIsNone(puntos.normalizar_marca(malo))

    def test_los_productos_de_una_marca_suman_a_la_marca(self):
        m = puntos.agrupar_por_marca(ticket([("7790001", 2000), ("7790002", 1500)])["lineas"], INDICE, 3500)
        self.assertEqual(list(m), ["COLA CO"])
        self.assertEqual({k: v["pesos"] for k, v in m["COLA CO"]["productos"].items()}, {"7790001": 2000.0, "7790002": 1500.0})

    def test_lineas_sin_producto_o_sin_marca_no_suman(self):
        lineas = [{"id_producto": None, "importe": 900}, {"id_producto": "9999", "importe": 900},
                  {"id_producto": "7790004", "importe": 900}, {"id_producto": "7790003", "importe": 1000}]
        self.assertEqual(list(puntos.agrupar_por_marca(lineas, INDICE, 3700)), ["DON PASTA"])

    def test_importes_que_pasan_del_total_no_suman(self):
        self.assertEqual(puntos.agrupar_por_marca(ticket([("7790001", 9000)])["lineas"], INDICE, 1000), {})

    def test_el_resto_no_se_pierde(self):
        self.assertEqual(puntos.puntos_base(800, 1400), 1)
        self.assertEqual(puntos.puntos_base(0, 999), 0)
        self.assertEqual(puntos.puntos_base(0, 5400), 5)

    def test_validar_ticket(self):
        v = lambda **c: puntos.validar_ticket({**ticket([("7790001", 1000)]), **c}, HOY)
        self.assertIsNone(v())
        self.assertEqual(v(comprobante=""), "sin_comprobante")
        self.assertEqual(v(cuit="123"), "sin_comprobante")
        self.assertEqual(v(cae="123"), "cae_invalido")
        self.assertEqual(v(cae="11111111111111"), "cae_invalido")
        self.assertEqual(v(cae_vencimiento="2026-12-01"), "cae_invalido")
        self.assertEqual(v(fecha="2026-12-22"), "fecha_futura")
        self.assertEqual(v(fecha="2026-11-20"), "ticket_viejo")
        self.assertIsNone(v(fecha="2026-11-21"))  # 30 dias justos todavia suma
        self.assertEqual(v(fecha=None), "sin_fecha")

    def test_fundador_hasta_el_cierre_inclusive(self):
        self.assertTrue(puntos.es_fundador_a_la_fecha("2026-12", HOY, None))
        self.assertTrue(puntos.es_fundador_a_la_fecha("2026-12", HOY, "2026-12-21"))
        self.assertFalse(puntos.es_fundador_a_la_fecha("2026-12", HOY, "2026-12-20"))
        self.assertFalse(puntos.es_fundador_a_la_fecha(None, HOY, None))

    def test_la_fecha_de_cierre_es_la_misma_que_en_el_telefono(self):
        ruta = os.path.join(os.path.dirname(__file__), "..", "frontend", "src", "utils", "tuMes.ts")
        with open(ruta, encoding="utf-8") as f:
            m = re.search(r"FECHA_CIERRE_FUNDADORES: string \| null = (null|\"[\d-]+\")", f.read())
        self.assertEqual(m.group(1), "null" if puntos.FECHA_CIERRE_FUNDADORES is None else f'"{puntos.FECHA_CIERRE_FUNDADORES}"')

    def test_el_nombre_esta_en_un_solo_lugar(self):
        self.assertIn("valor en dinero", puntos.texto_del_canje())
        self.assertEqual(puntos.constantes_para_la_pagina()["nombre"], puntos.NOMBRE_PUNTOS)


class TestLibro(PuntosBase):
    def test_apagado_no_suma_ni_devuelve_saldo(self):
        self.entrar("ro")
        with mock.patch.dict(os.environ, {"PUNTOS_ACTIVOS": "0"}):
            self.assertEqual(self.post("/puntos/ticket", "ro", **ticket([("7790001", 5000)])).json(), {"activo": False})
            self.assertEqual(self.post("/puntos", "ro").json(), {"activo": False})
            self.assertEqual(self.cliente.get("/api/puntos/estado").json(), {"activo": False})
        self.assertNotIn("puntos", self.al.volcado())

    def test_sin_sesion_no_suma(self):
        r = self.cliente.post("/api/puntos/ticket", json=ticket([("7790001", 5000)]))
        self.assertEqual(r.status_code, 401)

    def test_varias_marcas_y_resto(self):
        self.entrar("ro")
        r = self.sumar("ro", ticket([("7790001", 2000), ("7790002", 3400), ("7790003", 2300)]))
        self.assertEqual((r["suma"], r["puntos"]), (True, 7))
        libro = self.post("/puntos", "ro").json()
        self.assertEqual(libro["saldo"], 7)
        por_marca = {m["marca"]: m for m in libro["marcas"]}
        self.assertEqual((por_marca["COLA CO"]["puntos"], por_marca["COLA CO"]["resto"]), (5, 400.0))
        self.assertEqual((por_marca["DON PASTA"]["puntos"], por_marca["DON PASTA"]["resto"]), (2, 300.0))
        self.assertEqual([p["nombre"] for p in por_marca["COLA CO"]["productos"]], ["Jugo naranja 1 L", "Gaseosa cola 2,25 L"])
        # El resto se junta con el ticket siguiente.
        r = self.sumar("ro", ticket([("7790001", 600)], comprobante="0001-00000002", cae="71234567890124"))
        self.assertEqual(r["puntos"], 1)

    def test_compra_grande_sin_tope(self):
        self.entrar("ro")
        self.assertEqual(self.sumar("ro", ticket([("7790001", 250_000)]))["puntos"], 250)

    def test_varios_tickets_el_mismo_dia_suman_completos(self):
        self.entrar("ro")
        for n in range(5):
            self.sumar("ro", ticket([("7790001", 10_000)], comprobante=f"0001-0000010{n}", cae=f"7123456789012{n}"))
        self.assertEqual(self.saldo("ro"), 50)

    def test_el_mismo_ticket_cuenta_una_vez_aunque_lo_suban_dos(self):
        self.entrar("ro"), self.entrar("so")
        self.assertEqual(self.sumar("ro", ticket([("7790001", 5000)]))["puntos"], 5)
        for quien in ("ro", "so"):
            r = self.sumar(quien, ticket([("7790001", 5000)], cae="79999999999991"))
            self.assertEqual((r["suma"], r["motivo"]), (False, "repetido"))
        self.assertEqual((self.saldo("ro"), self.saldo("so")), (5, 0))

    def test_el_mismo_cae_con_otro_comprobante_no_suma(self):
        self.entrar("ro")
        self.sumar("ro", ticket([("7790001", 5000)]))
        r = self.sumar("ro", ticket([("7790001", 5000)], comprobante="0001-00000099"))
        self.assertEqual(r["motivo"], "repetido")

    def test_ticket_que_no_sirve_dice_por_que(self):
        self.entrar("ro")
        for cambio, motivo in (({"cae": ""}, "cae_invalido"), ({"fecha": "2026-10-01"}, "ticket_viejo"), ({"comprobante": ""}, "sin_comprobante")):
            r = self.sumar("ro", {**ticket([("7790001", 5000)]), **cambio})
            self.assertEqual((r["suma"], r["motivo"]), (False, motivo))
            self.assertTrue(r["mensaje"])
        self.assertEqual(self.saldo("ro"), 0)

    def test_ticket_sin_marcas(self):
        self.entrar("ro")
        self.assertEqual(self.sumar("ro", ticket([("7790004", 5000)]))["motivo"], "sin_marcas")

    def test_menos_de_mil_pesos_no_suma_pero_acumula(self):
        self.entrar("ro")
        self.assertEqual(self.sumar("ro", ticket([("7790003", 700)]))["motivo"], "sin_pesos")
        self.assertEqual(self.sumar("ro", ticket([("7790003", 400)], comprobante="0001-00000005", cae="71234567890125"))["puntos"], 1)

    def test_el_cliente_no_elige_marcas_ni_puntos(self):
        self.entrar("ro")
        r = self.post("/puntos/ticket", "ro", **ticket([("7790001", 2000)]), puntos=500, marca="X")
        self.assertEqual(r.json()["puntos"], 2)

    def test_fundador_suma_el_doble_y_despues_del_cierre_no(self):
        self.entrar("ro")
        self.subir_fundador("ro")
        self.assertEqual(self.sumar("ro", ticket([("7790001", 5000)]))["puntos"], 10)
        with mock.patch.object(puntos, "FECHA_CIERRE_FUNDADORES", "2026-12-01"):
            r = self.sumar("ro", ticket([("7790001", 5000)], comprobante="0001-00000007", cae="71234567890127"))
        self.assertEqual(r["puntos"], 5)
        movs = self.post("/puntos", "ro").json()["movimientos"]
        self.assertEqual([m["doble"] for m in movs], [False, True])

    def subir_fundador(self, uid):
        r = self.post("/espacio/subir", uid, espacio=cuenta.espacio_personal(uid),
                      registros=[{"id": "fundador", "tipo": "fundador", "datos": {"desde": "2026-12"}}])
        self.assertEqual(r.status_code, 200, r.text)

    def test_no_se_usa_bigquery(self):
        self.entrar("ro")
        with mock.patch.object(main, "leer_tabla", side_effect=AssertionError("BigQuery")):
            self.sumar("ro", ticket([("7790001", 5000)]))
            self.post("/puntos", "ro")

    def test_al_borrar_la_cuenta_se_borra_el_libro_pero_el_ticket_no_vuelve_a_sumar(self):
        self.entrar("ro"), self.entrar("so")
        self.sumar("ro", ticket([("7790001", 5000)]))
        with mock.patch.object(cuenta, "borrar_usuario_firebase"):
            self.assertEqual(self.post("/cuenta/borrar", "ro").json()["borrada"], True)
        vol = self.al.volcado()
        self.assertNotIn("ro", vol.get("puntos", {}))
        self.assertEqual(vol.get("puntos/ro/marcas", {}), {})
        self.assertEqual(self.sumar("so", ticket([("7790001", 5000)]))["motivo"], "repetido")

    def test_no_se_guarda_cuit_ni_comprobante(self):
        self.entrar("ro")
        self.sumar("ro", ticket([("7790001", 5000)], comprobante="0001-00000042"))
        volcado = str(self.al.volcado())
        for dato in ("0001-00000042", "30-12345678-9", "30123456789", "71234567890123"):
            self.assertNotIn(dato, volcado)


class TestInvitacion(PuntosBase):
    def invitar(self, quien="ro", invitada="so"):
        self.entrar(quien)
        self.post("/hogar/crear", quien, sumar_anteriores=False)
        codigo = self.post("/hogar/invitar", quien).json()["codigo"]
        self.entrar(invitada)
        r = self.post("/hogar/unirse", invitada, codigo=codigo, sumar_anteriores=False)
        self.assertEqual(r.status_code, 200, r.text)

    def test_quien_invita_suma_20_con_el_primer_ticket_de_la_invitada(self):
        self.invitar()
        self.assertEqual(self.saldo("ro"), 0)  # aceptar la invitacion sola no suma
        self.sumar("so", ticket([("7790001", 2000)]))
        self.assertEqual((self.saldo("ro"), self.saldo("so")), (20, 2))
        movs = self.post("/puntos", "ro").json()["movimientos"]
        self.assertEqual(movs[0]["motivo"], "invitacion")

    def test_el_segundo_ticket_no_vuelve_a_sumar_al_que_invita(self):
        self.invitar()
        self.sumar("so", ticket([("7790001", 2000)]))
        self.sumar("so", ticket([("7790001", 2000)], comprobante="0001-00000003", cae="71234567890133"))
        self.assertEqual(self.saldo("ro"), 20)

    def test_una_cuenta_que_ya_existia_no_da_el_premio(self):
        self.entrar("so")
        self.invitar()
        self.sumar("so", ticket([("7790001", 2000)]))
        self.assertEqual(self.saldo("ro"), 0)

    def test_fundador_que_invita_suma_el_doble(self):
        self.invitar()
        PuntosBase.post(self, "/espacio/subir", "ro", espacio=cuenta.espacio_personal("ro"),
                        registros=[{"id": "fundador", "tipo": "fundador", "datos": {"desde": "2026-12"}}])
        self.sumar("so", ticket([("7790001", 2000)]))
        self.assertEqual(self.saldo("ro"), 40)

    def test_un_ticket_que_no_sirve_no_da_el_premio(self):
        self.invitar()
        self.sumar("so", {**ticket([("7790001", 2000)]), "cae": ""})
        self.assertEqual(self.saldo("ro"), 0)


if __name__ == "__main__":
    unittest.main()
