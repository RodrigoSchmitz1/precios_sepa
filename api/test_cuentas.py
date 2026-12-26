"""
Cuentas, sincronizacion y hogar compartido (openspec gastos-compartidos,
seccion 3), con el almacen en memoria y tokens falsos: sin red ni BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_cuentas -v
"""

import io
import json
import logging
import os
import unittest
from unittest import mock

from fastapi.testclient import TestClient

import almacen
import cuenta
import espacio
import main

PERSONAS = {
    "ro": {"name": "Rodrigo", "email": "rodrigo@ejemplo.com"},
    "so": {"name": "Sofía", "email": "sofia@ejemplo.com"},
    "ca": {"name": "Caro", "email": "caro@ejemplo.com"},
}


def verificador_falso(token):
    if not token.startswith("tok-"):
        raise ValueError(f"token invalido {token}")
    uid = token[4:]
    proveedor = "password" if uid == "conclave" else "google.com"
    return {"sub": uid, **PERSONAS.get(uid, {"name": uid}), "firebase": {"sign_in_provider": proveedor}}


def h(uid):
    return {"Authorization": f"Bearer tok-{uid}"}


def gasto(id_, total=1000.0, fecha="2026-12-05", **extra):
    return {"id": id_, "origen": "mano", "cadena": "Coto", "cadenas_sepa": [], "sucursal": None, "fecha": fecha,
            "comprobante": None, "total": total, "lineas": [], "descuentos": [], "creado": 1, **extra}


def reg(datos, tipo="gasto"):
    return {"id": datos["id"], "tipo": tipo, "datos": datos}


class Base(unittest.TestCase):
    def setUp(self):
        self.entorno = mock.patch.dict(os.environ, {"CUENTAS_ACTIVAS": "1"})
        self.entorno.start()
        self.al = almacen.AlmacenMemoria()
        cuenta.usar_almacen(self.al)
        cuenta.limpieza = cuenta.Limpieza()
        espacio.purga = espacio.PurgaDeLapidas()
        self.verificador = mock.patch.object(cuenta, "verificador", verificador_falso)
        self.verificador.start()
        self.firebase = mock.patch.object(cuenta, "borrar_usuario_firebase")
        self.borrar_firebase = self.firebase.start()
        self.cliente = TestClient(main.app)

    def tearDown(self):
        self.firebase.stop()
        self.verificador.stop()
        self.entorno.stop()

    def post(self, ruta, quien=None, **cuerpo):
        return self.cliente.post(f"/api{ruta}", json=cuerpo or None, headers=h(quien) if quien else {})

    def entrar(self, uid):
        r = self.post("/cuenta/entrar", uid)
        self.assertEqual(r.status_code, 200, r.text)
        return r.json()

    def subir(self, uid, id_espacio, *registros):
        return self.post("/espacio/subir", uid, espacio=id_espacio, registros=list(registros))

    def cambios(self, uid, id_espacio, desde=0, **extra):
        return self.post("/espacio/cambios", uid, espacio=id_espacio, desde=desde, **extra)

    def hogar_de_dos(self, sumar=False):
        """Rodrigo crea el hogar y Sofía se suma."""
        self.entrar("ro")
        self.entrar("so")
        id_hogar = self.post("/hogar/crear", "ro", sumar_anteriores=sumar).json()["hogar"]["id"]
        codigo = self.post("/hogar/invitar", "ro").json()["codigo"]
        r = self.post("/hogar/unirse", "so", codigo=codigo, sumar_anteriores=False)
        self.assertEqual(r.status_code, 200, r.text)
        return id_hogar


class TestInterruptorYToken(Base):
    def test_apagado_responde_que_no_esta_activo(self):
        with mock.patch.dict(os.environ, {"CUENTAS_ACTIVAS": "0"}):
            self.assertEqual(self.cliente.get("/api/cuenta/estado").json()["activo"], False)
            for ruta in ("/cuenta/entrar", "/espacio/cambios", "/hogar/crear", "/cuenta/borrar"):
                r = self.post(ruta, "ro")
                self.assertEqual((r.status_code, r.json()), (404, {"detail": {"activo": False}}), ruta)
        self.assertEqual(self.al.volcado(), {})

    def test_sin_token_o_invalido_o_de_otro_proveedor(self):
        self.assertEqual(self.post("/cuenta/entrar").status_code, 401)
        r = self.cliente.post("/api/cuenta/entrar", headers={"Authorization": "Bearer vencido-123"})
        self.assertEqual((r.status_code, r.json()["detail"]["motivo"]), (401, "sin_sesion"))
        self.assertEqual(self.post("/cuenta/entrar", "conclave").status_code, 401)

    def test_no_se_registra_ni_el_token_ni_el_cuerpo(self):
        salida = io.StringIO()
        manejador = logging.StreamHandler(salida)
        raiz = logging.getLogger()
        nivel = raiz.level
        raiz.addHandler(manejador)
        raiz.setLevel(logging.DEBUG)
        try:
            self.cliente.post("/api/cuenta/entrar", headers={"Authorization": "Bearer secreto-del-token"})
            self.entrar("ro")
            self.subir("ro", "p_ro", reg(gasto("g1", descripcion="alquiler privado")))
        finally:
            raiz.removeHandler(manejador)
            raiz.setLevel(nivel)
        self.assertNotIn("secreto-del-token", salida.getvalue())
        self.assertNotIn("alquiler privado", salida.getvalue())

    def test_solo_los_uids_permitidos_en_la_prueba(self):
        with mock.patch.dict(os.environ, {"CUENTAS_ACTIVAS": "prueba", "CUENTAS_UIDS_PERMITIDOS": "ro, so"}):
            self.assertEqual(self.cliente.get("/api/cuenta/estado").json() | {"version_texto_estudios": None},
                             {"activo": False, "prueba": True, "version_texto_estudios": None})
            self.assertEqual(self.post("/cuenta/entrar", "ro").status_code, 200)
            r = self.post("/cuenta/entrar", "ca")
            self.assertEqual((r.status_code, r.json()["detail"]["motivo"]), (403, "no_habilitada"))

    def test_prueba_sin_lista_no_deja_entrar_a_nadie(self):
        with mock.patch.dict(os.environ, {"CUENTAS_ACTIVAS": "prueba", "CUENTAS_UIDS_PERMITIDOS": ""}):
            r = self.post("/cuenta/entrar", "ro")
            self.assertEqual((r.status_code, r.json()["detail"]["motivo"]), (403, "no_habilitada"))
        self.assertEqual(self.al.volcado(), {})

    def test_abiertas_dice_activo_a_todos(self):
        self.assertEqual(self.cliente.get("/api/cuenta/estado").json()["activo"], True)
        self.assertEqual(self.cliente.get("/api/cuenta/estado").json()["prueba"], False)


class TestCuenta(Base):
    def test_entrar_crea_la_cuenta_y_el_espacio_personal(self):
        primera = self.entrar("ro")
        self.assertEqual((primera["nueva"], primera["nombre"], primera["espacio"], primera["hogar"]), (True, "Rodrigo", "p_ro", None))
        self.assertFalse(primera["estudios"]["acepta"])
        self.assertEqual(self.entrar("ro")["nueva"], False)
        self.assertEqual(self.al.get("espacios", "p_ro")["miembros"], ["ro"])

    def test_cambiar_el_nombre_llega_al_hogar(self):
        id_hogar = self.hogar_de_dos()
        r = self.post("/cuenta/nombre", "so", nombre="  Sofi  ")
        self.assertEqual(r.json()["nombre"], "Sofi")
        self.assertEqual(self.al.get("espacios", id_hogar)["nombres"]["so"], "Sofi")
        # Volver a entrar no lo pisa con el nombre de Google.
        self.assertEqual(self.entrar("so")["nombre"], "Sofi")
        self.assertEqual(self.post("/cuenta/nombre", "so", nombre="").status_code, 422)

    def test_estudios_registra_cada_decision_sin_pisar(self):
        self.entrar("ro")
        viejo = self.post("/cuenta/estudios", "ro", acepta=True, version="2020-01-01")
        self.assertEqual((viejo.status_code, viejo.json()["detail"]["motivo"]), (409, "texto_nuevo"))
        si = self.post("/cuenta/estudios", "ro", acepta=True, version=cuenta.VERSION_TEXTO_ESTUDIOS).json()
        self.assertEqual((si["estudios"]["acepta"], si["estudios"]["vigente"]), (True, True))
        no = self.post("/cuenta/estudios", "ro", acepta=False, version=cuenta.VERSION_TEXTO_ESTUDIOS).json()
        self.assertFalse(no["estudios"]["acepta"])
        registros = [d for _, d in self.al.query("cuentas/ro/consentimientos")]
        self.assertEqual(sorted(d["decision"] for d in registros), ["acepta", "retira"])
        self.assertTrue(all(d["version"] == cuenta.VERSION_TEXTO_ESTUDIOS and d["fecha"] for d in registros))


class TestSincronizar(Base):
    def test_versiones_en_orden_sin_duplicar_y_lapidas(self):
        self.entrar("ro")
        r = self.subir("ro", "p_ro", reg(gasto("g1")), reg(gasto("g2")))
        self.assertEqual(r.json(), {"version": 2, "aceptados": 2})
        # La misma subida repetida (se corto la red) no duplica.
        self.subir("ro", "p_ro", reg(gasto("g1")))
        self.assertEqual(self.al.get("espacios", "p_ro")["registros"], 2)
        todos = self.cambios("ro", "p_ro").json()
        self.assertEqual([(x["id"], x["version"]) for x in todos["registros"]], [("g2", 2), ("g1", 3)])
        # Un borrado llega como lapida a quien ya tenia la version 3.
        self.subir("ro", "p_ro", {"id": "g2", "tipo": "gasto", "borrado": True})
        nuevos = self.cambios("ro", "p_ro", desde=3).json()["registros"]
        self.assertEqual([(x["id"], x["borrado"], x["datos"]) for x in nuevos], [("g2", True, None)])
        self.assertEqual(self.al.get("espacios", "p_ro")["registros"], 1)
        self.assertIn("purgar_en", self.al.get("espacios/p_ro/registros", "g2"))

    def test_sin_ttl_la_api_purga_lapidas_e_invitaciones_vencidas(self):
        from datetime import datetime, timedelta, timezone
        vencido = datetime.now(timezone.utc) - timedelta(days=1)
        self.entrar("ro")
        self.subir("ro", "p_ro", reg(gasto("g1")), reg(gasto("g2")))
        self.subir("ro", "p_ro", {"id": "g1", "tipo": "gasto", "borrado": True}, {"id": "g2", "tipo": "gasto", "borrado": True})
        lapidas = "espacios/p_ro/registros"
        self.al.set(lapidas, "g1", {**self.al.get(lapidas, "g1"), "purgar_en": vencido})
        # Ese dia ya se purgo este espacio: no vuelve a consultar.
        self.subir("ro", "p_ro", reg(gasto("g3")))
        self.assertIsNotNone(self.al.get(lapidas, "g1"))
        espacio.purga = espacio.PurgaDeLapidas()  # otro dia
        self.subir("ro", "p_ro", reg(gasto("g4")))
        self.assertIsNone(self.al.get(lapidas, "g1"))
        self.assertIsNotNone(self.al.get(lapidas, "g2"))  # la lapida que no vencio queda
        self.assertIsNotNone(self.al.get(lapidas, "g3"))  # un gasto vivo no tiene purgar_en
        # Las invitaciones vencidas se purgan en la limpieza diaria.
        self.al.set("invitaciones", "vieja", {"hogar": "h", "purgar_en": vencido})
        self.al.set("invitaciones", "nueva", {"hogar": "h", "purgar_en": vencido + timedelta(days=30)})
        cuenta.limpieza = cuenta.Limpieza()
        self.entrar("ro")
        self.assertIsNone(self.al.get("invitaciones", "vieja"))
        self.assertIsNotNone(self.al.get("invitaciones", "nueva"))

    def test_datos_invalidos_y_grandes(self):
        self.entrar("ro")
        r = self.subir("ro", "p_ro", reg(gasto("g1", fecha="5/12/2026")))
        self.assertEqual((r.status_code, r.json()["detail"]["id"]), (422, "g1"))
        self.assertEqual(self.subir("ro", "p_ro", {"id": "g/1", "tipo": "gasto", "datos": gasto("g/1")}).status_code, 422)
        self.assertEqual(self.subir("ro", "p_ro", reg({"id": "x"}, tipo="ex_miembro")).status_code, 422)
        grande = gasto("g2", lineas=[{"descripcion": "x" * 200}] * 100)
        self.assertEqual(self.subir("ro", "p_ro", reg(grande)).json()["detail"]["motivo"], "bytes_por_gasto")
        self.assertEqual(self.al.get("espacios", "p_ro")["version"], 0)

    def test_tanda_de_mas_de_50(self):
        self.entrar("ro")
        r = self.subir("ro", "p_ro", *[reg(gasto(f"g{i}")) for i in range(51)])
        self.assertEqual((r.status_code, r.json()["detail"]["motivo"]), (413, "por_tanda"))

    def test_un_telefono_que_no_sincroniza_hace_meses_recibe_todo(self):
        self.entrar("ro")
        self.subir("ro", "p_ro", reg(gasto("g1")), reg(gasto("g2")))
        hace_90_dias = cuenta.ahora_ms() - 90 * 86_400_000
        r = self.cambios("ro", "p_ro", desde=2, ultima_vez=hace_90_dias).json()
        self.assertEqual((r["completo"], len(r["registros"])), (True, 2))

    def test_la_lista_de_rubros_del_hogar_viaja_como_registro(self):
        id_hogar = self.hogar_de_dos()
        lista = {"id": "rubros", "lista": [{"clave": "otros", "nombre": "Otros gastos", "icono": "🧾"}, {"clave": "propio-1", "nombre": "Gimnasio", "icono": "📌"}]}
        self.assertEqual(self.subir("ro", id_hogar, reg(lista, tipo="rubros")).status_code, 200)
        r = self.cambios("so", id_hogar).json()["registros"]
        self.assertEqual(r[0]["datos"]["lista"][1]["nombre"], "Gimnasio")


    def fijo(self, **cambios):
        f = {"id": "f1", "rubro": "alquiler", "descripcion": "Depto", "monto": 450000, "dia": 10, "desde": "2026-11", "saltear": [], "actualizado": 1}
        f.update(cambios)
        return f

    def test_los_gastos_fijos_del_hogar_viajan_como_registro(self):
        id_hogar = self.hogar_de_dos()
        lista = {"id": "fijos", "lista": [self.fijo(pago_de="ro", reparto={"ro": 50, "so": 50}, saltear=["2026-12"])]}
        self.assertEqual(self.subir("ro", id_hogar, reg(lista, tipo="fijos")).status_code, 200)
        r = self.cambios("so", id_hogar).json()["registros"]
        self.assertEqual(r[0]["datos"]["lista"][0]["monto"], 450000)

    def test_la_fecha_de_socio_fundador_es_un_registro_de_un_mes(self):
        """openspec socios-fundadores."""
        self.entrar("ro")
        fundador = lambda datos, id_reg="fundador": {"id": id_reg, "tipo": "fundador", "datos": datos}
        self.assertEqual(self.subir("ro", "p_ro", fundador({"desde": "2026-12"})).status_code, 200)
        for malo in (fundador({"desde": "2026-13"}), fundador({"desde": "2026-12", "x": 1}), fundador({"desde": "2026-12"}, "otro")):
            with self.subTest(malo=malo):
                self.assertEqual(self.subir("ro", "p_ro", malo).status_code, 422)

    def test_fijos_que_no_sirven(self):
        self.entrar("ro")
        malos = [
            [self.fijo(id=f"f{i}") for i in range(31)],
            [self.fijo(dia=0)],
            [self.fijo(dia=32)],
            [self.fijo(dia=True)],
            [self.fijo(monto=-1)],
            [self.fijo(desde="2026-13")],
            [self.fijo(saltear=["nov"])],
            [self.fijo(descripcion="x" * 61)],
            [self.fijo(reparto={"ro": 60, "so": 60})],
        ]
        for lista in malos:
            with self.subTest(lista=lista[0]):
                self.assertEqual(self.subir("ro", "p_ro", reg({"id": "fijos", "lista": lista}, tipo="fijos")).status_code, 422)
        self.assertEqual(self.subir("ro", "p_ro", {"id": "otro", "tipo": "fijos", "datos": {"id": "otro", "lista": []}}).status_code, 422)
        self.assertEqual(self.subir("ro", "p_ro", reg({"id": "fijos", "lista": [self.fijo()]}, tipo="fijos")).status_code, 200)

    def test_el_tope_de_fijos_es_el_mismo_que_en_el_telefono(self):
        ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend", "src", "utils", "gastosFijos.ts")
        with open(ruta, encoding="utf-8") as f:
            texto = f.read()
        self.assertIn(f"export const MAXIMO_FIJOS = {espacio.MAXIMO_FIJOS};", texto)


class TestListaCompartida(Base):
    def hogar(self):
        self.entrar("ro")
        id_hogar = self.post("/hogar/crear", "ro", sumar_anteriores=False).json()["espacio"]
        self.entrar("so")
        codigo = self.post("/hogar/invitar", "ro").json()["codigo"]
        self.assertEqual(self.post("/hogar/unirse", "so", codigo=codigo, sumar_anteriores=False).status_code, 200)
        return id_hogar

    def item(self, n=1, **extra):
        datos = {"id_producto": f"779{n:04d}", "nombre": f"Producto {n}", "cantidad": 1, "tachado": False, "orden": n, **extra}
        return {"id": f"l-{datos['id_producto']}", "tipo": "item_lista", "datos": datos}

    def test_un_producto_valido_y_los_que_no(self):
        h_ = self.hogar()
        self.assertEqual(self.subir("ro", h_, self.item(categoria="Lácteos", pedido="Leche")).status_code, 200)
        otro_id = {**self.item(), "id": "l-1111"}
        for malo in (otro_id, self.item(cantidad=0), self.item(cantidad=100), self.item(tachado="si"), self.item(nombre="x" * 121)):
            self.assertEqual(self.subir("ro", h_, malo).status_code, 422, malo)

    def test_queda_quien_lo_cambio_por_ultima_vez(self):
        h_ = self.hogar()
        self.subir("ro", h_, reg(gasto("g1")))
        self.subir("so", h_, reg(gasto("g1", total=2000)))
        r = self.cambios("ro", h_).json()["registros"][0]
        self.assertEqual((r["autor"], r["editado_por"]), ("ro", "so"))
        self.subir("so", h_, {"id": "g1", "tipo": "gasto", "borrado": True})
        self.assertEqual(self.cambios("ro", h_).json()["registros"][0]["editado_por"], "so")

    def test_el_tope_rechaza_solo_lo_que_sobra(self):
        h_ = self.hogar()
        self.assertEqual(self.subir("ro", h_, *[self.item(n) for n in range(49)]).status_code, 200)
        r = self.subir("so", h_, self.item(60), self.item(61), reg(gasto("g1"))).json()
        self.assertEqual(r["rechazados"], ["l-7790061"])
        self.assertEqual(r["mensaje"], "La lista del hogar llegó a 50 productos.")
        self.assertEqual(r["aceptados"], 2)
        ids = {x["id"] for x in self.cambios("ro", h_).json()["registros"]}
        self.assertIn("g1", ids)
        self.assertNotIn("l-7790061", ids)
        # Con la lista llena, cambiar uno por otro entra: el borrado va primero.
        r = self.subir("ro", h_, self.item(62), {"id": "l-7790000", "tipo": "item_lista", "borrado": True}).json()
        self.assertNotIn("rechazados", r)
        # Cambiar la cantidad de uno que ya estaba tampoco cuenta.
        self.assertNotIn("rechazados", self.subir("ro", h_, self.item(1, cantidad=3)).json())

    def test_el_tope_es_el_mismo_que_en_el_telefono(self):
        ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend", "src", "utils", "lista.ts")
        with open(ruta, encoding="utf-8") as f:
            texto = f.read()
        self.assertIn(f"export const MAXIMO_PRODUCTOS = {cuenta.TOPES['items_lista_por_espacio']['valor']};", texto)

    def test_sin_novedades_no_consulta_los_registros(self):
        h_ = self.hogar()
        self.subir("ro", h_, self.item())
        version = self.cambios("ro", h_).json()["espacio"]["version"]
        antes = self.al.lecturas
        self.cambios("ro", h_, desde=version, ultima_vez=cuenta.ahora_ms())
        self.assertEqual(self.al.lecturas - antes, 1)
        with mock.patch.object(self.al, "query", wraps=self.al.query) as consulta:
            r = self.cambios("ro", h_, desde=version, ultima_vez=cuenta.ahora_ms()).json()
            self.assertEqual((r["registros"], r["completo"]), ([], False))
            consulta.assert_not_called()
            self.subir("so", h_, self.item(2))
            self.assertEqual(len(self.cambios("ro", h_, desde=version).json()["registros"]), 1)
            consulta.assert_called()
        viejo = cuenta.ahora_ms() - (espacio.DIAS_PARA_TODO_DE_NUEVO + 1) * 86_400_000
        r = self.cambios("ro", h_, desde=99, ultima_vez=viejo).json()
        self.assertTrue(r["completo"])
        self.assertEqual(len(r["registros"]), 2)

    def test_quien_no_es_miembro_no_ve_ni_cambia_la_lista(self):
        h_ = self.hogar()
        self.entrar("ca")
        self.assertEqual(self.cambios("ca", h_).status_code, 403)
        self.assertEqual(self.subir("ca", h_, self.item()).status_code, 403)

    def test_al_borrar_la_cuenta_su_uid_no_queda_en_la_lista(self):
        h_ = self.hogar()
        self.subir("ro", h_, self.item(1), self.item(2))
        self.subir("so", h_, self.item(1, tachado=True), {"id": "l-7790002", "tipo": "item_lista", "borrado": True})
        self.assertEqual(self.post("/cuenta/borrar", "so").status_code, 200)
        registros = self.cambios("ro", h_).json()["registros"]
        self.assertNotIn("so", [x["editado_por"] for x in registros])


class TestCompraDelHogar(Base):
    """El registro `compra` (openspec terminar-la-compra)."""

    def compra(self, n=1, **datos):
        d = {"id": f"k{n}", "sitio": "Día", "modo": "retira", "estado": "en_curso", "de": "ro", "desde": 1_000, **datos}
        return {"id": f"c-{d['id']}", "tipo": "compra", "datos": d}

    def test_los_dos_la_ven_y_cualquiera_la_cierra(self):
        h_ = self.hogar_de_dos()
        self.assertEqual(self.subir("ro", h_, self.compra(estado="pagada")).status_code, 200)
        vistas = [r for r in self.cambios("so", h_).json()["registros"] if r["tipo"] == "compra"]
        self.assertEqual(vistas[0]["datos"]["estado"], "pagada")
        self.assertEqual(self.subir("so", h_, {"id": "c-k1", "tipo": "compra", "borrado": True}).status_code, 200)
        self.assertEqual(self.al.get("espacios", h_)["compras"], 0)

    def test_formato(self):
        h_ = self.hogar_de_dos()
        malas = (self.compra(modo="volando"), self.compra(estado="lista"), self.compra(de="intruso"),
                 self.compra(total=5), self.compra(sitio=""), {**self.compra(), "id": "c-otro"})
        for mala in malas:
            self.assertEqual(self.subir("ro", h_, mala).status_code, 422, mala)

    def test_quien_no_es_miembro_no_la_lee_ni_la_escribe(self):
        h_ = self.hogar_de_dos()
        self.subir("ro", h_, self.compra())
        self.assertEqual(self.cambios("ca", h_).status_code, 403)
        self.assertEqual(self.subir("ca", h_, self.compra(2)).status_code, 403)

    def test_hasta_diez_y_el_resto_de_la_tanda_entra(self):
        h_ = self.hogar_de_dos()
        r = self.subir("ro", h_, *[self.compra(n) for n in range(11)], reg(gasto("g1"))).json()
        self.assertEqual(r["rechazados"], ["c-k10"])
        self.assertEqual(r["aceptados"], 11)
        self.assertIn("10 compras", r["mensaje"])

    def test_borrar_la_cuenta_no_deja_su_uid(self):
        h_ = self.hogar_de_dos()
        self.subir("ro", h_, self.compra(1, de="so"))  # la cargo otro: queda, sin el uid
        self.subir("so", h_, self.compra(2, de="so"))  # la cargo ella: se borra
        espacio.quitar_por_borrado(self.al, h_, "so")
        filas = dict(self.al.query(f"espacios/{h_}/registros"))
        self.assertEqual(filas["c-k1"]["datos"]["de"], "ex_1")
        self.assertTrue(filas["c-k2"]["borrado"])


class TestHogar(Base):
    def test_crear_con_lo_anterior_queda_pagado_por_quien_lo_cargo(self):
        self.entrar("ro")
        self.subir("ro", "p_ro", reg(gasto("g1", 30000)), reg(gasto("g2", 12000)))
        hogar = self.post("/hogar/crear", "ro", sumar_anteriores=True).json()
        regs = self.cambios("ro", hogar["espacio"]).json()["registros"]
        self.assertEqual(sorted((x["id"], x["datos"]["pago_de"], x["datos"]["reparto"]) for x in regs),
                         [("g1", "ro", {"ro": 100}), ("g2", "ro", {"ro": 100})])
        self.assertEqual(self.post("/hogar/crear", "ro").json()["detail"]["motivo"], "ya_tenes_hogar")

    def test_crear_sin_lo_anterior_empieza_vacio(self):
        self.entrar("ro")
        self.subir("ro", "p_ro", reg(gasto("g1")))
        hogar = self.post("/hogar/crear", "ro", sumar_anteriores=False).json()
        self.assertEqual(self.cambios("ro", hogar["espacio"]).json()["registros"], [])
        self.assertEqual(len(self.cambios("ro", "p_ro").json()["registros"]), 1)

    def test_sumarse_y_ver_lo_mismo(self):
        id_hogar = self.hogar_de_dos()
        vista = self.cambios("so", id_hogar).json()["espacio"]
        self.assertEqual(vista["miembros"], [{"uid": "ro", "nombre": "Rodrigo"}, {"uid": "so", "nombre": "Sofía"}])
        self.subir("so", id_hogar, reg(gasto("t1", 18400, pago_de="so", reparto={"ro": 50, "so": 50})))
        del_otro = self.cambios("ro", id_hogar).json()["registros"]
        self.assertEqual([(x["id"], x["autor"], x["datos"]["total"]) for x in del_otro], [("t1", "so", 18400)])
        # Quien pago y el reparto tienen que ser del hogar, y el reparto sumar 100.
        self.assertEqual(self.subir("so", id_hogar, reg(gasto("t2", pago_de="intruso"))).status_code, 422)
        self.assertEqual(self.subir("so", id_hogar, reg(gasto("t3", pago_de="so", reparto={"ro": 70, "so": 20}))).status_code, 422)

    def test_una_cuenta_ajena_no_ve_nada(self):
        id_hogar = self.hogar_de_dos()
        self.subir("ro", id_hogar, reg(gasto("g1")))
        self.entrar("ca")
        for r in (self.cambios("ca", id_hogar), self.subir("ca", id_hogar, reg(gasto("g9")))):
            self.assertEqual(r.status_code, 403)
            self.assertNotIn("registros", r.json())
            self.assertNotIn("espacio", r.json())

    def test_invitacion_usada_vencida_anulada(self):
        self.hogar_de_dos()
        self.entrar("ca")
        # La de Sofía ya se usó.
        codigo = self.post("/hogar/invitar", "ro").json()["codigo"]
        self.post("/hogar/unirse", "ca", codigo=codigo)
        usada = self.post("/hogar/ver-invitacion", "ca", codigo=codigo).json()
        self.assertEqual(usada["motivo"], "ya_sos_miembro")
        self.entrar("zz")
        self.assertEqual(self.post("/hogar/ver-invitacion", "zz", codigo=codigo).json()["motivo"], "usada")
        self.assertEqual(self.post("/hogar/unirse", "zz", codigo=codigo).status_code, 409)
        # Anulada.
        inv = self.post("/hogar/invitar", "ro").json()
        self.assertEqual(len(self.post("/hogar/invitaciones", "ro").json()["invitaciones"]), 1)
        self.post("/hogar/anular-invitacion", "ro", id=inv["id"])
        self.assertEqual(self.post("/hogar/ver-invitacion", "zz", codigo=inv["codigo"]).json()["motivo"], "anulada")
        self.assertEqual(self.post("/hogar/invitaciones", "ro").json()["invitaciones"], [])
        # Vencida.
        otra = self.post("/hogar/invitar", "ro").json()["codigo"]
        en_8_dias = cuenta.ahora_ms() + 8 * 86_400_000
        with mock.patch.object(cuenta, "ahora_ms", return_value=en_8_dias):
            self.assertEqual(self.post("/hogar/ver-invitacion", "zz", codigo=otra).json()["motivo"], "vencida")
        self.assertEqual(self.post("/hogar/ver-invitacion", "zz", codigo="no-existe-este-codigo").json()["motivo"], "no_existe")
        # El servidor guarda solo el hash del codigo.
        self.assertNotIn(otra, json.dumps(self.al.volcado(), default=str))

    def test_ver_invitacion_avisa_si_tiene_otro_hogar_y_unirse_lo_saca_de_ese(self):
        id_hogar = self.hogar_de_dos()
        self.entrar("ca")
        hogar_caro = self.post("/hogar/crear", "ca").json()["hogar"]["id"]
        self.post("/hogar/invitar", "ca")
        codigo = self.post("/hogar/invitar", "ro").json()["codigo"]
        self.assertTrue(self.post("/hogar/ver-invitacion", "ca", codigo=codigo).json()["otro_hogar"])
        self.post("/hogar/unirse", "ca", codigo=codigo)
        # El hogar de Caro quedo sin miembros: se borro, con sus invitaciones.
        self.assertIsNone(self.al.get("espacios", hogar_caro))
        self.assertEqual(self.al.query("invitaciones", ("hogar", "==", hogar_caro)), [])
        self.assertIn("ca", self.al.get("espacios", id_hogar)["miembros"])

    def test_sacar_a_un_miembro(self):
        id_hogar = self.hogar_de_dos()
        self.subir("so", id_hogar, reg(gasto("s1", 15400, pago_de="so", reparto={"ro": 50, "so": 50})))
        self.subir("ro", id_hogar, reg(gasto("r1", 40000, pago_de="ro", reparto={"ro": 50, "so": 50})))
        self.assertEqual(self.post("/hogar/sacar", "ro", uid="ro").status_code, 422)
        self.post("/hogar/sacar", "ro", uid="so")
        self.assertEqual(self.cambios("so", id_hogar).status_code, 403)
        personales = self.cambios("so", "p_so").json()["registros"]
        self.assertEqual([x["id"] for x in personales], ["s1"])
        self.assertNotIn("pago_de", personales[0]["datos"])
        # En el hogar sigue todo y Sofía queda como ex miembro para el saldo.
        vista = self.cambios("ro", id_hogar).json()
        self.assertEqual(sorted(x["id"] for x in vista["registros"]), ["r1", "s1"])
        self.assertEqual(vista["espacio"]["ex"], [{"uid": "so", "nombre": "Sofía"}])
        self.assertIsNone(self.entrar("so")["hogar"])

    def test_salir(self):
        id_hogar = self.hogar_de_dos()
        self.subir("so", id_hogar, reg(gasto("s1", pago_de="so")))
        self.assertIsNone(self.post("/hogar/salir", "so").json()["hogar"])
        self.assertEqual(self.cambios("so", id_hogar).status_code, 403)
        self.assertEqual(len(self.cambios("ro", id_hogar).json()["registros"]), 1)

    def test_borrar_el_hogar(self):
        id_hogar = self.hogar_de_dos()
        self.subir("so", id_hogar, reg(gasto("s1", pago_de="so")))
        self.subir("ro", id_hogar, reg(gasto("r1", pago_de="ro")), reg({"id": "p1", "de": "so", "a": "ro", "monto": 500, "fecha": "2026-12-06"}, tipo="pago_entre_miembros"))
        self.post("/hogar/borrar", "ro")
        r = self.cambios("so", id_hogar)
        self.assertEqual(r.status_code, 404)
        self.assertEqual(r.json()["detail"]["mensaje"], "El hogar se borró; tus gastos quedaron en tu cuenta.")
        self.assertEqual([x["id"] for x in self.cambios("so", "p_so").json()["registros"]], ["s1"])
        self.assertEqual([x["id"] for x in self.cambios("ro", "p_ro").json()["registros"]], ["r1"])
        self.assertNotIn(f"espacios/{id_hogar}/registros", {k for k, v in self.al.volcado().items() if v})
        self.assertIsNone(self.entrar("so")["hogar"])


class TestBorrarCuenta(Base):
    def _netos(self, id_hogar):
        """El saldo con las mismas reglas que el frontend, para ver que cierra."""
        netos = {}
        for x in self.cambios("ro", id_hogar).json()["registros"]:
            d = x["datos"]
            if x["borrado"] or x["tipo"] not in ("gasto", "pago_entre_miembros"):
                continue
            if x["tipo"] == "gasto":
                netos[d["pago_de"]] = netos.get(d["pago_de"], 0) + d["total"]
                for u, pct in d["reparto"].items():
                    netos[u] = netos.get(u, 0) - d["total"] * pct / 100
            else:
                netos[d["de"]] = netos.get(d["de"], 0) + d["monto"]
                netos[d["a"]] = netos.get(d["a"], 0) - d["monto"]
        return netos

    def test_borrar_la_cuenta_de_un_miembro_del_hogar(self):
        id_hogar = self.hogar_de_dos()
        self.subir("so", "p_so", reg(gasto("privado", descripcion="lo de Sofía")))
        self.subir("so", id_hogar, reg(gasto("s1", 15400, pago_de="so", reparto={"ro": 50, "so": 50})))
        self.subir("ro", id_hogar, reg(gasto("r1", 40000, pago_de="ro", reparto={"ro": 50, "so": 50})))
        self.post("/cuenta/estudios", "so", acepta=True, version=cuenta.VERSION_TEXTO_ESTUDIOS)
        r = self.post("/cuenta/borrar", "so").json()
        self.assertEqual(r["borrada"], True)
        self.borrar_firebase.assert_called_once_with("so")
        # Lo que cargó se borró; lo de Rodrigo queda con "Ex miembro".
        vista = self.cambios("ro", id_hogar).json()
        vivos = {x["id"]: x for x in vista["registros"] if not x["borrado"]}
        self.assertEqual(set(vivos), {"r1", "ex_1"})
        self.assertEqual(vivos["r1"]["datos"]["reparto"], {"ro": 50, "ex_1": 50})
        self.assertEqual(vista["espacio"]["ex"], [{"uid": "ex_1", "nombre": "Ex miembro"}])
        netos = self._netos(id_hogar)
        self.assertAlmostEqual(sum(netos.values()), 0)
        self.assertEqual(netos, {"ro": 20000, "ex_1": -20000})
        # No queda nada de Sofía en el servidor.
        todo = json.dumps(self.al.volcado(), default=str, ensure_ascii=False)
        for rastro in ('"so"', "Sofía", "sofia@ejemplo.com", "lo de Sofía"):
            self.assertNotIn(rastro, todo)

    def test_borrar_a_mitad_queda_borrando_y_se_termina(self):
        self.entrar("ro")
        self.subir("ro", "p_ro", reg(gasto("g1")))
        self.borrar_firebase.side_effect = [RuntimeError("sin red"), None]
        r = self.post("/cuenta/borrar", "ro").json()
        self.assertEqual(r, {"borrada": False, "mensaje": "Tu cuenta se está borrando; termina en menos de 30 días."})
        # Al volver a entrar se termina.
        self.assertEqual(self.post("/cuenta/entrar", "ro").json()["borrando"], False)
        self.assertIsNone(self.al.get("cuentas", "ro"))

    def test_una_cuenta_sin_uso_hace_dos_anios_se_borra(self):
        self.entrar("viejo")
        cuenta_vieja = self.al.get("cuentas", "viejo")
        cuenta_vieja["ultimo_uso"] = cuenta.ahora_ms() - 731 * 86_400_000
        self.al.set("cuentas", "viejo", cuenta_vieja)
        cuenta.limpieza = cuenta.Limpieza()
        self.entrar("ro")
        self.assertIsNone(self.al.get("cuentas", "viejo"))
        self.assertIsNone(self.al.get("espacios", "p_viejo"))

    def test_quien_salio_y_despues_borra_la_cuenta_no_deja_su_nombre(self):
        id_hogar = self.hogar_de_dos()
        self.subir("ro", id_hogar, reg(gasto("r1", 1000, pago_de="ro", reparto={"ro": 50, "so": 50})))
        self.post("/hogar/salir", "so")
        self.post("/cuenta/borrar", "so")
        esp = self.al.get("espacios", id_hogar)
        self.assertNotIn("so", json.dumps(esp))
        self.assertEqual(self.al.get(f"espacios/{id_hogar}/registros", "r1")["datos"]["reparto"], {"ro": 50, "ex_1": 50})


class TestTopes(Base):
    def test_miembros_por_hogar(self):
        with mock.patch.dict(cuenta.TOPES["miembros_por_hogar"], {"valor": 2}):
            self.hogar_de_dos()
            self.entrar("ca")
            codigo = self.post("/hogar/invitar", "ro").json()["codigo"]
            r = self.post("/hogar/unirse", "ca", codigo=codigo)
            self.assertEqual((r.status_code, r.json()["detail"]["motivo"]), (409, "lleno"))
            self.assertEqual(r.json()["detail"]["mensaje"], cuenta.TOPES["miembros_por_hogar"]["mensaje"])

    def test_gastos_por_espacio(self):
        self.entrar("ro")
        with mock.patch.dict(cuenta.TOPES["gastos_por_espacio"], {"valor": 2}):
            self.subir("ro", "p_ro", reg(gasto("g1")), reg(gasto("g2")))
            r = self.subir("ro", "p_ro", reg(gasto("g3")))
            self.assertEqual((r.status_code, r.json()["detail"]["motivo"]), (429, "gastos_por_espacio"))
            # Editar uno que ya está, o borrar, sí se puede.
            self.assertEqual(self.subir("ro", "p_ro", reg(gasto("g1", 5))).status_code, 200)
            self.assertEqual(self.subir("ro", "p_ro", {"id": "g2", "tipo": "gasto", "borrado": True}).status_code, 200)

    def test_invitaciones_por_dia(self):
        self.entrar("ro")
        self.post("/hogar/crear", "ro")
        with mock.patch.dict(cuenta.TOPES["invitaciones_por_dia"], {"valor": 1}):
            self.assertEqual(self.post("/hogar/invitar", "ro").status_code, 200)
            self.assertEqual(self.post("/hogar/invitar", "ro").json()["detail"]["motivo"], "invitaciones_por_dia")

    def test_pedidos_por_hora(self):
        with mock.patch.dict(cuenta.TOPES["pedidos_por_hora"], {"valor": 3}):
            for _ in range(3):
                self.entrar("ro")
            r = self.post("/cuenta/entrar", "ro")
            self.assertEqual((r.status_code, r.json()["detail"]["motivo"]), (429, "pedidos_por_hora"))

    def test_tope_diario_del_servicio(self):
        self.entrar("ro")
        self.al.set("uso", cuenta.UsoDiario.fecha(), {"escrituras": cuenta.TOPES["escrituras_por_dia"]["valor"], "lecturas": 0})
        cuenta.uso.reiniciar()
        r = self.subir("ro", "p_ro", reg(gasto("g1")))
        self.assertEqual(r.status_code, 429)
        self.assertEqual(r.json()["detail"]["mensaje"], cuenta.TOPES["escrituras_por_dia"]["mensaje"])
        self.assertIn("se reanuda mañana", r.json()["detail"]["mensaje"])
        self.assertEqual(self.al.get("espacios", "p_ro")["version"], 0)

    def test_el_uso_se_cuenta_en_el_documento_del_dia(self):
        self.entrar("ro")
        for i in range(30):
            self.subir("ro", "p_ro", reg(gasto(f"g{i}")))
        doc = self.al.get("uso", cuenta.UsoDiario.fecha())
        self.assertGreater(doc["escrituras"], 0)


class TestSinBigQuery(Base):
    def test_ningun_pedido_de_cuentas_toca_bigquery(self):
        with mock.patch.object(main, "cliente_bq") as bq:
            id_hogar = self.hogar_de_dos(sumar=True)
            self.subir("so", id_hogar, reg(gasto("s1", pago_de="so", reparto={"ro": 50, "so": 50})))
            self.cambios("ro", id_hogar)
            self.post("/cuenta/estudios", "ro", acepta=True, version=cuenta.VERSION_TEXTO_ESTUDIOS)
            self.post("/hogar/salir", "so")
            self.post("/cuenta/borrar", "so")
        self.assertEqual(bq.mock_calls, [])


if __name__ == "__main__":
    unittest.main()
