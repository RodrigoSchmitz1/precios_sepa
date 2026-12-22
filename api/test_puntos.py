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
    return {"cuit": "30-12345678-1", "comprobante": comprobante, "cae": cae, "cae_vencimiento": "2026-12-30", "fecha": fecha,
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
        # Cierre ya pasado: los valores base se prueban sin el doble; los tests de fundador lo abren.
        self.cierre = mock.patch.object(puntos, "FECHA_CIERRE_FUNDADORES", "2026-12-01")
        self.cierre.start()
        self.cliente = TestClient(main.app)

    def tearDown(self):
        for m in (self.cierre, self.fecha, self.indice, self.verificador, self.entorno):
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
        for malo in (None, "", "Sin marca", "S/M", "S/D", 5):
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

    def test_fundador_hasta_el_cierre(self):
        self.assertTrue(puntos.es_fundador_a_la_fecha(True, HOY, None))
        self.assertTrue(puntos.es_fundador_a_la_fecha(True, HOY, "2026-12-22"))
        self.assertFalse(puntos.es_fundador_a_la_fecha(True, HOY, "2026-12-21"))  # igual que el cartel: "antes" del cierre
        self.assertFalse(puntos.es_fundador_a_la_fecha(True, HOY, "2026-12-20"))
        self.assertFalse(puntos.es_fundador_a_la_fecha(False, HOY, None))

    def test_la_fecha_de_cierre_es_la_misma_que_en_el_telefono(self):
        ruta = os.path.join(os.path.dirname(__file__), "..", "frontend", "src", "utils", "tuMes.ts")
        with open(ruta, encoding="utf-8") as f:
            m = re.search(r"FECHA_CIERRE_FUNDADORES: string \| null = (null|\"[\d-]+\")", f.read())
        self.assertEqual(m.group(1), "null" if puntos.FECHA_CIERRE_FUNDADORES is None else f'"{puntos.FECHA_CIERRE_FUNDADORES}"')

    def test_marcas_con_puntuacion_o_sufijos_son_la_misma(self):
        for escrita in ("Cola Co", "COLA-CO", "Cola Co S.A.", "cola co SRL", "Cola.Co"):
            self.assertEqual(puntos.normalizar_marca(escrita), "COLA CO", escrita)
        for generica in ("Marca Propia", "OTROS", "varios", "Marca propia S.A."):
            self.assertIsNone(puntos.normalizar_marca(generica), generica)

    def test_la_razon_social_no_es_parte_de_la_marca_aunque_vaya_en_el_medio(self):
        # Nombres reales del indice de Mismo producto: antes quedaban "S A C I F I A" y partian la marca en dos.
        casos = {
            "MOLINO CAÑUELAS S.A.C.I.F.I.A. ACEITES": "MOLINO CANUELAS",
            "MOLINO CAÑUELAS S.A.C.I.F.I.A.": "MOLINO CANUELAS",
            "LEDESMA S.A.A.I. BOIXADOS": "LEDESMA",
            "YURITY S.A.(ENE&EME)": "YURITY",
            "SIENA SA (PLASUTIL)": "SIENA",
            "CHAMMAS S.R.L. (LYVIAN SF.)": "CHAMMAS",
            "CERVECERIA Y MALTERIA QUILMES SAIC Y G.": "CERVECERIA Y MALTERIA QUILMES",
            "UNILEVER DE ARG.S.A. ( BPC )": "UNILEVER DE ARG",
            "FECOVITA COOP.LTDA.(RESERO)": "FECOVITA COOP",
            "NUTRIPET S.A.U.": "NUTRIPET",
            "O.B.": "OB",
        }
        for escrita, esperada in casos.items():
            self.assertEqual(puntos.normalizar_marca(escrita), esperada, escrita)
        # Las dos formas de Molino Cañuelas son la misma marca, y una marca que empieza con una sigla no se corta.
        self.assertEqual(puntos.normalizar_marca("Molino Cañuelas"), puntos.normalizar_marca("MOLINO CAÑUELAS S.A.C.I.F.I.A. ACEITES"))
        for intacta in ("SA PINTO", "SAN JORGE", "LA SERENISIMA", "BAGLEY"):
            self.assertEqual(puntos.normalizar_marca(intacta), intacta, intacta)

    def test_el_mismo_comprobante_escrito_distinto_es_la_misma_clave(self):
        claves = {puntos.clave_ticket("30-12345678-1", c) for c in ("0001-00000001", "000100000001", "1-1", " 0001 - 00000001 ")}
        self.assertEqual(len(claves), 1)
        self.assertNotEqual(puntos.clave_ticket("30-12345678-1", "1-2"), puntos.clave_ticket("30-12345678-1", "1-1"))

    def test_el_cuit_tiene_que_tener_digito_verificador_valido(self):
        v = lambda cuit: puntos.validar_ticket({**ticket([("7790001", 1000)]), "cuit": cuit}, HOY)
        self.assertIsNone(v("30-12345678-1"))
        self.assertEqual(v("30-12345678-9"), "sin_comprobante")

    def test_hace_falta_un_total_razonable(self):
        v = lambda **c: puntos.validar_ticket({**ticket([("7790001", 1000)]), **c}, HOY)
        self.assertEqual(v(total=None), "sin_total")
        self.assertEqual(v(total=0), "sin_total")
        self.assertEqual(v(total=puntos.MAXIMO_TOTAL_TICKET + 1), "total_inusual")

    def test_los_descuentos_entran_en_la_cuenta_del_total(self):
        lineas = ticket([("7790001", 10_000)])["lineas"]
        self.assertEqual(puntos.agrupar_por_marca(lineas, INDICE, 8000), {})
        self.assertEqual(list(puntos.agrupar_por_marca(lineas, INDICE, 8000, descuentos=2000)), ["COLA CO"])

    def test_el_mensaje_usa_el_valor_del_punto_vigente(self):
        with mock.patch.object(puntos, "PESOS_POR_PUNTO", 2_000):
            self.assertIn("2.000", puntos.mensaje_de("sin_pesos"))

    def test_una_cuenta_sin_fecha_de_alta_no_es_fundadora_si_hay_cierre(self):
        with mock.patch.object(puntos, "FECHA_CIERRE_FUNDADORES", "2027-01-01"):
            self.assertFalse(puntos._es_fundador({"hogar": None}, HOY))
            self.assertTrue(puntos._es_fundador({"creado": 1_798_000_000_000}, HOY))  # 2026-12
        with mock.patch.object(puntos, "FECHA_CIERRE_FUNDADORES", None):
            self.assertTrue(puntos._es_fundador({"hogar": None}, HOY))

    def test_numeros_no_finitos_o_descuentos_inventados_no_suman(self):
        nan, inf = float("nan"), float("inf")
        v = lambda **c: puntos.validar_ticket({**ticket([("7790001", 1000)]), **c}, HOY)
        self.assertEqual(v(total=nan), "sin_total")
        self.assertEqual(v(total=inf), "sin_total")
        lineas = ticket([("7790001", 10_000)])["lineas"]
        self.assertEqual(puntos.agrupar_por_marca(lineas, INDICE, 1000, descuentos=1e12), {})  # mas descuento que total
        self.assertEqual(puntos.agrupar_por_marca(lineas, INDICE, 8000, descuentos=nan), {})
        self.assertEqual(puntos.agrupar_por_marca([{"id_producto": "7790001", "importe": nan}], INDICE, 5000), {})
        self.assertEqual(puntos.agrupar_por_marca([{"id_producto": "7790001", "importe": inf}], INDICE, 5000), {})

    def test_el_tipo_de_comprobante_y_el_ampersand_no_parten_claves_ni_marcas(self):
        self.assertEqual(puntos.clave_ticket("30-12345678-1", "B0001-00000013"), puntos.clave_ticket("30-12345678-1", "0001-00000013"))
        self.assertEqual(puntos.normalizar_marca("P&G"), puntos.normalizar_marca("P Y G"))
        self.assertEqual(puntos.normalizar_marca("Procter & Gamble"), "PROCTER Y GAMBLE")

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

    def test_un_token_sin_cuenta_no_suma_ni_deja_rastro(self):
        r = self.post("/puntos/ticket", "ro", **ticket([("7790001", 5000)]))
        self.assertEqual((r.status_code, r.json()["detail"]["motivo"]), (409, "sin_cuenta"))
        self.assertEqual(self.post("/puntos", "ro").status_code, 409)
        self.assertNotIn("puntos", self.al.volcado())

    def test_una_cuenta_que_se_esta_borrando_no_suma(self):
        self.entrar("ro")
        cuenta_ro = self.al.get("cuentas", "ro")
        self.al.set("cuentas", "ro", {**cuenta_ro, "borrando": True})
        r = self.post("/puntos/ticket", "ro", **ticket([("7790001", 5000)]))
        self.assertEqual((r.status_code, r.json()["detail"]["motivo"]), (410, "borrando"))
        self.assertNotIn("puntos", self.al.volcado())

    def test_el_doble_no_depende_de_lo_que_declare_el_telefono(self):
        # Sin subir ningun registro "fundador": con el cierre abierto, el servidor decide.
        self.entrar("ro")
        with mock.patch.object(puntos, "FECHA_CIERRE_FUNDADORES", None):
            self.assertEqual(self.sumar("ro", ticket([("7790001", 5000)]))["puntos"], 10)

    def test_un_registro_fundador_inventado_no_da_el_doble_si_el_cierre_paso(self):
        self.entrar("ro")
        self.subir_fundador("ro")
        self.assertEqual(self.sumar("ro", ticket([("7790001", 5000)]))["puntos"], 5)

    def test_ticket_con_descuentos_suma(self):
        self.entrar("ro")
        t = {**ticket([("7790001", 10_000)]), "total": 8000}
        self.assertEqual(self.sumar("ro", t)["motivo"], "importes_no_cierran")
        r = self.sumar("ro", {**t, "descuentos": 2000})
        self.assertEqual(r["puntos"], 10)

    def test_un_pedido_con_descuentos_gigantes_o_nan_no_suma_ni_da_500(self):
        self.entrar("ro")
        raro = {**ticket([("7790001", 10 ** 12)]), "total": 1000, "descuentos": 10 ** 12}
        self.assertFalse(self.sumar("ro", raro)["suma"])
        r = self.cliente.post("/api/puntos/ticket", content='{"cuit":"30123456781","comprobante":"0001-00000009","cae":"71234567890199","fecha":"2026-12-20",'
                              '"total":NaN,"lineas":[{"id_producto":"7790001","importe":NaN}]}', headers={**h("ro"), "Content-Type": "application/json"})
        self.assertEqual(r.status_code, 200, r.text)
        self.assertFalse(r.json()["suma"])
        self.assertEqual(self.saldo("ro"), 0)

    def test_sin_total_no_suma(self):
        self.entrar("ro")
        r = self.sumar("ro", {**ticket([("7790001", 9_999_999)]), "total": None})
        self.assertEqual((r["suma"], r["motivo"]), (False, "sin_total"))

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

    def test_el_resto_siempre_es_menor_que_el_valor_de_un_punto(self):
        # Con importes de fracciones raras el resto no puede llegar a 1.000: la pantalla diria "faltan $ 0".
        self.entrar("ro")
        self.sumar("ro", ticket([("7790001", 1999.996)]))
        marca = self.post("/puntos", "ro").json()["marcas"][0]
        self.assertGreaterEqual(marca["resto"], 0)
        self.assertLess(marca["resto"], puntos.PESOS_POR_PUNTO)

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
        with mock.patch.object(puntos, "FECHA_CIERRE_FUNDADORES", None):
            self.assertEqual(self.sumar("ro", ticket([("7790001", 5000)]))["puntos"], 10)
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
        for dato in ("0001-00000042", "30-12345678-1", "30123456781", "71234567890123"):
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
        with mock.patch.object(puntos, "FECHA_CIERRE_FUNDADORES", None):
            self.sumar("so", ticket([("7790001", 2000)]))
        self.assertEqual(self.saldo("ro"), 40)

    def test_con_dos_invitaciones_usadas_paga_la_mas_vieja(self):
        self.entrar("ro"), self.entrar("ca"), self.entrar("so")
        cuenta_so = self.al.get("cuentas", "so")
        self.al.set("cuentas", "so", {**cuenta_so, "creado": 5_000})
        # La mas nueva se guarda primero: sin orden explicito, gana por azar.
        self.al.set("invitaciones", "b" * 64, {"creada_por": "ca", "creada": 1_000, "usada_por": "so", "usada_en": 3_000})
        self.al.set("invitaciones", "a" * 64, {"creada_por": "ro", "creada": 1_000, "usada_por": "so", "usada_en": 2_000})
        self.sumar("so", ticket([("7790001", 2000)]))
        self.assertEqual((self.saldo("ro"), self.saldo("ca")), (20, 0))

    def test_un_ticket_que_no_sirve_no_da_el_premio(self):
        self.invitar()
        self.sumar("so", {**ticket([("7790001", 2000)]), "cae": ""})
        self.assertEqual(self.saldo("ro"), 0)


if __name__ == "__main__":
    unittest.main()
