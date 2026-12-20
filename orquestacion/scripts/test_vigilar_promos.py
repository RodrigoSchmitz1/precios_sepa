"""
Vigilante de promos bancarias (openspec vigilar-promos-bancarias), sin red.

    cd orquestacion/scripts && venv/Scripts/python.exe -m unittest test_vigilar_promos -v
"""

import json
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest import mock

import vigilar_promos as v

HOY = date(2026, 12, 13)
COTO = next(p for p in v.PAGINAS if p["id"] == "coto")
TEXTO = "Banco Ciudad 25%\nTope de devolución: $ 15.000. Válido los jueves.\nMODO 20%\nQuedan 3 horas"


def foto(texto=TEXTO, imagenes=("a.png", "b.png")):
    return v.foto(COTO, texto, list(imagenes))


class TestHuella(unittest.TestCase):
    def test_ignora_espacios_contadores_y_orden(self):
        otra = "MODO   20%\n\nBanco Ciudad 25%\nTope de devolución:  $ 15.000. Válido los jueves.\nQuedan 2 horas"
        self.assertEqual(foto()["huella"], foto(otra, ("b.png", "a.png"))["huella"])

    def test_cambia_si_cambia_un_tope(self):
        self.assertNotEqual(foto()["huella"], foto(TEXTO.replace("15.000", "10.000"))["huella"])

    def test_cambia_si_cambia_una_imagen(self):
        self.assertNotEqual(foto()["huella"], foto(imagenes=("a.png", "c.png"))["huella"])

    def test_el_diff_muestra_solo_lo_que_difiere(self):
        cambios = v.diferencias(foto(), foto(TEXTO.replace("15.000", "10.000")))
        self.assertEqual(cambios, ["- tope de devolución: $ 15.000.", "+ tope de devolución: $ 10.000."])

    def test_las_paginas_de_la_curaduria(self):
        ids = [p["id"] for p in v.PAGINAS]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(
            set(ids),
            {"carrefour-hyper", "carrefour-market", "carrefour-express", "carrefour-maxi", "coto", "dia", *(f"jumbo-{d}" for d in range(7))},
        )


class TestEstado(unittest.TestCase):
    def setUp(self):
        self.estado = {}
        v.actualizar(self.estado, {"dia": foto()}, date(2026, 12, 10))
        v.marcar_revisado(self.estado, "dia", date(2026, 12, 10))

    def informe(self, hoy=HOY):
        return v.armar_informe(self.estado, [], hoy)

    def test_sin_cambios(self):
        v.actualizar(self.estado, {"dia": foto()}, HOY)
        texto, titulo = self.informe()
        self.assertIn("## Sin cambios", texto)
        self.assertIsNone(titulo)

    def test_cambio_avisa_hasta_marcarlo(self):
        v.actualizar(self.estado, {"dia": foto(TEXTO.replace("15.000", "10.000"))}, HOY)
        texto, titulo = self.informe()
        self.assertEqual(titulo, "1 cambiaron")
        self.assertIn("+ tope de devolución: $ 10.000.", texto)
        v.marcar_revisado(self.estado, "dia", HOY)
        self.assertIsNone(self.informe()[1])

    def test_fallo_de_un_dia_no_avisa(self):
        v.actualizar(self.estado, {"dia": "Timeout"}, HOY)
        v.actualizar(self.estado, {"dia": "Timeout"}, HOY)  # segunda corrida del dia
        texto, titulo = self.informe()
        self.assertIn("## No se pudo leer", texto)
        self.assertIsNone(titulo)

    def test_fallo_de_dos_dias_avisa(self):
        v.actualizar(self.estado, {"dia": "Timeout"}, date(2026, 12, 12))
        v.actualizar(self.estado, {"dia": "Timeout"}, HOY)
        self.assertEqual(self.informe()[1], "1 no se pueden leer")

    def test_dos_fallos_salteados_no_son_seguidos(self):
        v.actualizar(self.estado, {"dia": "Timeout"}, date(2026, 12, 10))
        v.actualizar(self.estado, {"dia": "Timeout"}, HOY)
        self.assertIsNone(self.informe()[1])

    def test_marcar_un_grupo(self):
        v.actualizar(self.estado, {"jumbo-0": foto(), "jumbo-1": foto()}, HOY)
        marcadas, sin_vista = v.marcar_revisado(self.estado, "jumbo", HOY)
        self.assertEqual(marcadas, ["jumbo-0", "jumbo-1"])
        self.assertEqual(len(sin_vista), 5)  # los que un grupo no puede dar por mirados


class TestConfirmadas(unittest.TestCase):
    def setUp(self):
        self.estado = {}
        v.actualizar(self.estado, {"dia": foto(), "coto": "Timeout"}, date(2026, 12, 12))

    def fecha(self, id_):
        return self.estado["paginas"][id_].get("confirmada")

    def chequear(self, dia=None):
        v.actualizar(self.estado, {"dia": dia or foto(), "coto": "Timeout"}, HOY)
        v.confirmar_sin_cambios(self.estado, HOY)

    def test_nada_se_confirma_solo_antes_de_que_lo_mire_una_persona(self):
        self.estado["paginas"]["dia"]["referencia"] = foto()
        self.chequear()
        self.assertEqual(v.fechas_confirmadas(self.estado), {})
        self.assertIn("dia: nunca la confirmaste", v.pendientes(self.estado, HOY))

    def test_sin_cambios_avanza_sola(self):
        v.marcar_revisado(self.estado, "dia", date(2026, 12, 12))
        self.chequear()
        self.assertEqual(self.fecha("dia"), "2026-12-13")
        self.assertNotIn("- dia:", v.pendientes(self.estado, HOY))

    def test_si_cambio_no_avanza_y_queda_pendiente_con_el_detalle(self):
        v.marcar_revisado(self.estado, "dia", date(2026, 12, 12))
        self.chequear(foto(TEXTO.replace("15.000", "10.000")))
        self.assertEqual(self.fecha("dia"), "2026-12-12")
        texto = v.pendientes(self.estado, HOY)
        self.assertIn("dia: cambió", texto)
        self.assertIn("+ tope de devolución: $ 10.000.", texto)

    def test_lo_ilegible_se_confirma_nombrandolo(self):
        self.chequear()
        self.assertIn("coto: se mira a mano", v.pendientes(self.estado, HOY))
        self.assertNotIn("coto", v.marcar_revisado(self.estado, "todas", HOY)[0])
        self.assertEqual(v.marcar_revisado(self.estado, "coto", HOY), (["coto"], []))
        self.assertEqual(v.fechas_confirmadas(self.estado)[COTO["url"]], "2026-12-13")
        self.assertNotIn("- coto:", v.pendientes(self.estado, HOY))
        self.assertNotIn("- coto:", v.pendientes(self.estado, date(2026, 12, 31)))
        self.assertIn("- coto:", v.pendientes(self.estado, date(2027, 1, 1)))


class TestVencimientos(unittest.TestCase):
    def test_vencen_en_dos_dias(self):
        promos = [{"vigente_hasta": "2026-12-31"}] * 40
        self.assertEqual(
            v.vencimientos(promos, date(2026, 12, 29)),
            ["40 promos vencen en 2 días", "el 01-01 toca la carga del mes"],
        )

    def test_vencidas_y_dia_uno(self):
        promos = [{"vigente_hasta": "2026-12-31"}]
        self.assertEqual(v.vencimientos(promos, date(2027, 1, 1)), ["1 promos ya vencieron", "hoy toca la carga del mes"])

    def test_nada(self):
        self.assertEqual(v.vencimientos([{"vigente_hasta": "2026-12-31"}], HOY), [])


class TestPrograma(unittest.TestCase):
    def test_solo_avisa(self):
        """La corrida completa no toca el archivo de promos; la simulacion tampoco el estado."""
        antes = v.ARCHIVO_PROMOS.read_bytes()
        with tempfile.TemporaryDirectory() as carpeta, \
                mock.patch.object(v, "CARPETA_ESTADO", Path(carpeta)), \
                mock.patch.object(v, "CARPETA_LOGS", Path(carpeta) / "logs"), \
                mock.patch.object(v, "leer_todas", return_value={"dia": foto()}) as leer, \
                mock.patch.object(v, "publicar", return_value=None), \
                mock.patch.object(v, "notificar") as notificar:
            v.main([])
            self.assertNotIn("coto", [p["id"] for p in leer.call_args.args[0]])
            v.main(["--revisado", "dia"])
            ruta = Path(carpeta) / "vigilancia_promos.json"
            guardado = json.loads(ruta.read_text(encoding="utf-8"))
            notificar.reset_mock()
            v.main(["--simular-cambio", "dia"])
            self.assertIn("1 cambiaron", notificar.call_args.args[1])
            self.assertEqual(json.loads(ruta.read_text(encoding="utf-8")), guardado)
        self.assertEqual(v.ARCHIVO_PROMOS.read_bytes(), antes)


if __name__ == "__main__":
    unittest.main()
