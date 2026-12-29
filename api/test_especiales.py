"""
Gastos especiales (openspec gasto-especial), con el almacen en memoria: sin red,
sin Firestore ni BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_especiales -v
"""

import os
import threading
import unittest
from datetime import datetime, timedelta, timezone
from unittest import mock

from fastapi.testclient import TestClient

import almacen
import cuenta
import especial
import main


class Base(unittest.TestCase):
    def setUp(self):
        self.entorno = mock.patch.dict(os.environ, {"ESPECIALES_ACTIVOS": "1"})
        self.entorno.start()
        self.al = almacen.AlmacenMemoria()
        cuenta.usar_almacen(self.al)
        especial.reiniciar_para_tests()
        self.cliente = TestClient(main.app)

    def tearDown(self):
        self.entorno.stop()

    def crear(self, nombre="Bariloche 2027", participantes=("Rodrigo", "Sofía", "Juan"), ip="1.1.1.1"):
        return self.cliente.post("/api/especiales", json={"nombre": nombre, "participantes": list(participantes)}, headers={"X-Forwarded-For": ip})

    def nuevo(self):
        r = self.crear()
        self.assertEqual(r.status_code, 200, r.text)
        d = r.json()
        self.id, self.clave = d["id"], d["clave"]
        self.ids = {p["nombre"]: p["id"] for p in d["especial"]["participantes"]}
        return d

    def leer(self, clave=None):
        return self.cliente.get(f"/api/especiales/{self.id}", headers={"X-Clave-Especial": clave or self.clave})

    def op(self, clave=None, **cuerpo):
        return self.cliente.post(f"/api/especiales/{self.id}/cambios", json=cuerpo, headers={"X-Clave-Especial": clave or self.clave})

    def gasto(self, id_, monto=300000, pago="Rodrigo", entre=None, descripcion="Cabaña", fecha="2027-01-10"):
        entre = entre or list(self.ids)
        return {"id": id_, "descripcion": descripcion, "monto": monto, "fecha": fecha, "pago_de": self.ids[pago], "entre": [self.ids[n] for n in entre]}


class CrearYLeer(Base):
    def test_crea_y_lee_sin_guardar_la_clave(self):
        d = self.nuevo()
        self.assertRegex(self.id, r"^[A-Za-z0-9]{12}$")
        self.assertGreaterEqual(len(self.clave), 22)
        self.assertEqual(d["especial"]["nombre"], "Bariloche 2027")
        self.assertEqual([p["nombre"] for p in d["especial"]["participantes"]], ["Rodrigo", "Sofía", "Juan"])
        guardado = self.al.volcado()["especiales"][self.id]
        self.assertNotIn(self.clave, str(guardado))
        self.assertEqual(guardado["clave_hash"], especial.hash_clave(self.clave))
        r = self.leer()
        self.assertEqual(r.status_code, 200)
        self.assertNotIn("clave_hash", r.json())
        self.assertNotIn("purgar_en", r.json())

    def test_clave_equivocada_e_inexistente_dan_el_mismo_404(self):
        self.nuevo()
        mala = self.leer("otra-cosa")
        self.id = "AAAAAAAAAAAA"
        inexistente = self.leer()
        self.assertEqual(mala.status_code, 404)
        self.assertEqual(mala.json(), inexistente.json())
        self.assertEqual(mala.json()["detail"]["mensaje"], especial.NO_ENCONTRADO)

    def test_sin_clave_404(self):
        self.nuevo()
        r = self.cliente.get(f"/api/especiales/{self.id}")
        self.assertEqual(r.status_code, 404)

    def test_nombre_repetido_no_se_crea(self):
        r = self.crear(participantes=("Juan", "Sofía", "juan"))
        self.assertEqual(r.status_code, 422)
        self.assertEqual(r.json()["detail"]["motivo"], "nombre_repetido")
        self.assertNotIn("especiales", self.al.volcado())

    def test_con_uno_solo_se_crea_y_sin_ninguno_no(self):
        r = self.crear(participantes=("Caro",))
        self.assertEqual(r.status_code, 200, r.text)
        self.assertEqual([p["nombre"] for p in r.json()["especial"]["participantes"]], ["Caro"])
        self.assertEqual(self.crear(participantes=()).status_code, 422)

    def test_nombres_validos(self):
        self.assertEqual(self.crear(nombre="   ").status_code, 422)
        self.assertEqual(self.crear(participantes=("A", "x" * 31)).status_code, 422)

    def test_apagado_responde_404_activo_false(self):
        with mock.patch.dict(os.environ, {"ESPECIALES_ACTIVOS": ""}):
            self.assertEqual(self.cliente.get("/api/especiales/estado").json(), {"activo": False})
            r = self.crear()
            self.assertEqual(r.status_code, 404)
            self.assertEqual(r.json(), {"detail": {"activo": False}})
        self.assertEqual(self.cliente.get("/api/especiales/estado").json(), {"activo": True})

    def test_abrir_es_una_lectura_y_no_escribe(self):
        self.nuevo()
        antes = (self.al.lecturas, self.al.escrituras)
        self.leer()
        # una lectura del documento (el uso diario se relee a lo sumo por minuto)
        self.assertEqual(self.al.escrituras, antes[1])
        self.assertLessEqual(self.al.lecturas - antes[0], 2)


class Operaciones(Base):
    def setUp(self):
        super().setUp()
        self.nuevo()

    def test_cabana_cena_y_saldar(self):
        self.assertEqual(self.op(op="anotar", gasto=self.gasto("g1")).status_code, 200)
        r = self.op(op="anotar", gasto=self.gasto("g2", 60000, "Juan", ["Juan", "Sofía"], "Cena"))
        d = r.json()
        self.assertEqual([g["descripcion"] for g in d["gastos"]], ["Cabaña", "Cena"] if d["gastos"][0]["descripcion"] == "Cabaña" else ["Cena", "Cabaña"])
        self.assertEqual(len(d["gastos"]), 2)
        r = self.op(op="saldar", pago={"id": "p1", "de": self.ids["Sofía"], "a": self.ids["Rodrigo"], "monto": 130000, "fecha": "2027-01-20"})
        self.assertEqual(r.json()["pagos"][0]["monto"], 130000)

    def test_anotar_dos_veces_el_mismo_id_no_duplica(self):
        self.op(op="anotar", gasto=self.gasto("g1"))
        r = self.op(op="anotar", gasto=self.gasto("g1"))
        self.assertEqual(len(r.json()["gastos"]), 1)

    def test_dos_anotaciones_a_la_vez_no_se_pisan(self):
        errores = []

        def anotar(i):
            r = self.op(op="anotar", gasto=self.gasto(f"g{i}", descripcion=f"Gasto {i}"))
            if r.status_code != 200:
                errores.append(r.text)

        hilos = [threading.Thread(target=anotar, args=(i,)) for i in range(8)]
        for h in hilos:
            h.start()
        for h in hilos:
            h.join()
        self.assertEqual(errores, [])
        self.assertEqual(len(self.leer().json()["gastos"]), 8)

    def test_editar_y_borrar(self):
        self.op(op="anotar", gasto=self.gasto("g1"))
        r = self.op(op="editar", gasto=self.gasto("g1", 360000))
        self.assertEqual(r.json()["gastos"][0]["monto"], 360000)
        self.assertEqual(self.op(op="editar", gasto=self.gasto("nada")).json()["detail"]["motivo"], "gasto_borrado")
        r = self.op(op="borrar", id="g1")
        self.assertEqual(r.json()["gastos"], [])

    def test_validaciones(self):
        casos = [
            self.gasto("g1", monto=0),
            self.gasto("g1", fecha="2027-02-30"),
            {**self.gasto("g1"), "pago_de": "otro"},
            {**self.gasto("g1"), "entre": []},
            {**self.gasto("g1"), "descripcion": "x" * 61},
            {**self.gasto("g1"), "id": "con espacio"},
        ]
        for g in casos:
            self.assertEqual(self.op(op="anotar", gasto=g).status_code, 422, g)
        self.assertEqual(self.op(op="volar").status_code, 422)

    def test_sumarme_y_nombre_repetido(self):
        r = self.op(op="sumarme", nombre="Pedro")
        self.assertIn("Pedro", [p["nombre"] for p in r.json()["participantes"]])
        self.assertEqual(self.op(op="sumarme", nombre="pedro").json()["detail"]["motivo"], "nombre_repetido")

    def test_cerrado_no_deja_anotar_pero_si_saldar_y_reabrir(self):
        self.op(op="cerrar")
        self.assertTrue(self.leer().json()["cerrado"])
        r = self.op(op="anotar", gasto=self.gasto("g1"))
        self.assertEqual(r.status_code, 409)
        self.assertEqual(r.json()["detail"]["motivo"], "cerrado")
        r = self.op(op="saldar", pago={"id": "p1", "de": self.ids["Sofía"], "a": self.ids["Rodrigo"], "monto": 10, "fecha": "2027-01-20"})
        self.assertEqual(r.status_code, 200)
        self.op(op="reabrir")
        self.assertEqual(self.op(op="anotar", gasto=self.gasto("g1")).status_code, 200)

    def test_cambio_con_clave_mala_404_y_no_toca_nada(self):
        version = self.leer().json()["version"]
        r = self.op(clave="mala", op="cerrar")
        self.assertEqual(r.status_code, 404)
        self.assertEqual(self.leer().json()["version"], version)


class LlegaTarde(Base):
    def setUp(self):
        super().setUp()
        self.nuevo()
        self.op(op="anotar", gasto=self.gasto("todos"))
        self.op(op="anotar", gasto=self.gasto("cena", 60000, "Juan", ["Juan", "Sofía"], "Cena"))

    def entre(self, respuesta):
        nombres = {p["id"]: p["nombre"] for p in respuesta["participantes"]}
        return {g["id"]: [nombres[i] for i in g["entre"]] for g in respuesta["gastos"]}

    def test_sin_el_dato_no_cambia_ningun_gasto(self):
        e = self.entre(self.op(op="sumarme", nombre="Pedro").json())
        self.assertEqual(e, {"todos": ["Rodrigo", "Sofía", "Juan"], "cena": ["Juan", "Sofía"]})

    def test_entra_solo_en_los_que_eran_entre_todos(self):
        e = self.entre(self.op(op="sumarme", nombre="Pedro", a_los_anteriores=True).json())
        self.assertEqual(e, {"todos": ["Rodrigo", "Sofía", "Juan", "Pedro"], "cena": ["Juan", "Sofía"]})

    def test_solo_vale_un_verdadero(self):
        e = self.entre(self.op(op="sumarme", nombre="Pedro", a_los_anteriores="no").json())
        self.assertNotIn("Pedro", e["todos"])

    def test_terminado_se_suma_sin_tocar_los_gastos(self):
        self.op(op="cerrar")
        r = self.op(op="sumarme", nombre="Pedro", a_los_anteriores=True).json()
        self.assertIn("Pedro", [p["nombre"] for p in r["participantes"]])
        self.assertNotIn("Pedro", self.entre(r)["todos"])

    def test_dos_que_se_suman_seguidos(self):
        self.op(op="sumarme", nombre="Pedro", a_los_anteriores=True)
        e = self.entre(self.op(op="sumarme", nombre="Ana", a_los_anteriores=True).json())
        self.assertEqual(e["todos"], ["Rodrigo", "Sofía", "Juan", "Pedro", "Ana"])
        self.assertEqual(e["cena"], ["Juan", "Sofía"])

    def test_despues_de_uno_que_no_entro_no_hay_gastos_de_todos(self):
        self.op(op="sumarme", nombre="Pedro")
        e = self.entre(self.op(op="sumarme", nombre="Ana", a_los_anteriores=True).json())
        self.assertNotIn("Ana", e["todos"])

    def test_el_tope_no_toca_los_gastos(self):
        for i in range(27):
            self.op(op="sumarme", nombre=f"Otro {i}")
        r = self.op(op="sumarme", nombre="Uno más", a_los_anteriores=True)
        self.assertEqual(r.json()["detail"]["motivo"], "participantes_por_especial")
        self.assertEqual(len(self.entre(self.leer().json())["todos"]), 3)


class Topes(Base):
    def test_500_gastos(self):
        self.nuevo()
        doc = self.al.volcado()["especiales"][self.id]
        doc["gastos"] = {f"g{i}": {"descripcion": "x", "monto": 1, "fecha": "2027-01-01", "pago_de": self.ids["Juan"], "entre": [self.ids["Juan"]], "creado": i} for i in range(500)}
        self.al.set("especiales", self.id, doc)
        r = self.op(op="anotar", gasto=self.gasto("otro"))
        self.assertEqual(r.status_code, 409)
        self.assertEqual(r.json()["detail"]["mensaje"], cuenta.TOPES["gastos_por_especial"]["mensaje"])

    def test_30_participantes(self):
        r = self.crear(participantes=[f"P{i}" for i in range(31)])
        self.assertEqual(r.json()["detail"]["motivo"], "participantes_por_especial")
        self.cliente.post("/api/especiales", json={"nombre": "x", "participantes": [f"P{i}" for i in range(30)]})
        self.nuevo()
        for i in range(27):
            self.op(op="sumarme", nombre=f"Otro {i}")
        self.assertEqual(self.op(op="sumarme", nombre="Uno más").json()["detail"]["motivo"], "participantes_por_especial")

    def test_20_creaciones_por_ip_por_dia(self):
        for _ in range(20):
            self.assertEqual(self.crear(ip="9.9.9.9").status_code, 200)
        r = self.crear(ip="9.9.9.9")
        self.assertEqual(r.status_code, 429)
        self.assertEqual(r.json()["detail"]["motivo"], "especiales_por_ip_por_dia")
        self.assertEqual(self.crear(ip="8.8.8.8").status_code, 200)

    def test_cuerpo_de_mas_de_8_kb(self):
        self.nuevo()
        r = self.op(op="sumarme", nombre="x" * 9000)
        self.assertEqual(r.status_code, 413)

    def test_tope_diario_compartido_con_las_cuentas(self):
        self.nuevo()
        self.al.set("uso", cuenta.UsoDiario.fecha(), {"lecturas": 0, "escrituras": cuenta.TOPES["escrituras_por_dia"]["valor"]})
        cuenta.uso.reiniciar()
        r = self.op(op="cerrar")
        self.assertEqual(r.status_code, 429)
        self.assertEqual(r.json()["detail"]["motivo"], "escrituras_por_dia")


class Borrado(Base):
    def test_se_purga_a_los_180_dias_sin_uso(self):
        self.nuevo()
        viejo = self.id
        doc = self.al.volcado()["especiales"][viejo]
        doc["purgar_en"] = datetime.now(timezone.utc) - timedelta(days=1)
        self.al.set("especiales", viejo, doc)
        especial.reiniciar_para_tests()
        self.nuevo()  # usar la API dispara la purga del dia
        self.assertNotIn(viejo, self.al.volcado()["especiales"])
        self.assertIn(self.id, self.al.volcado()["especiales"])

    def test_abrir_renueva_solo_si_falta_poco(self):
        self.nuevo()
        doc = self.al.volcado()["especiales"][self.id]
        doc["purgar_en"] = datetime.now(timezone.utc) + timedelta(days=100)
        self.al.set("especiales", self.id, doc)
        self.leer()
        renovado = self.al.volcado()["especiales"][self.id]["purgar_en"]
        self.assertGreater(renovado, datetime.now(timezone.utc) + timedelta(days=179))


if __name__ == "__main__":
    unittest.main()
