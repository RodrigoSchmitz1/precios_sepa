"""
Promos bancarias curadas (openspec promos-bancarias), sin BigQuery.

    cd api && SIN_BIGQUERY=1 python -m unittest test_promos_bancarias -v

El archivo datos/promos_bancarias.json se cura a mano: estos tests son lo que
impide que una promo mal cargada llegue a la app.
"""

import unittest
from datetime import date, timedelta
from unittest import mock

from fastapi.testclient import TestClient

import main
import promos_bancarias as pb

HOY = date(2026, 11, 27)


def promo(**cambios):
    base = {
        "id": "dia-modo-miercoles",
        "cadenas": ["Dia"],
        "entidad": "MODO",
        "medio": "qr",
        "segmento": None,
        "dias": ["miercoles"],
        "porcentaje": 20,
        "tipo": "reintegro",
        "canal": "ambos",
        "tope": 20000,
        "tope_periodo": "mes",
        "compra_minima": 35000,
        "rubros": None,
        "acumula": "no_se_sabe",
        "vigente_desde": "2026-11-01",
        "vigente_hasta": "2026-11-30",
        "fuente": "https://diaonline.supermercadosdia.com.ar/medios-de-pago-y-promociones",
        "revisada": "2026-11-27",
    }
    return {**base, **cambios}


class TestValidar(unittest.TestCase):
    def test_una_promo_completa_no_tiene_errores(self):
        self.assertEqual(pb.errores_de_promo(promo(), HOY), [])

    def test_campo_faltante(self):
        p = promo()
        del p["fuente"]
        self.assertIn("dia-modo-miercoles: falta fuente", pb.errores_de_promo(p, HOY))

    def test_porcentaje_fuera_de_rango(self):
        self.assertTrue(any("porcentaje" in e for e in pb.errores_de_promo(promo(porcentaje=120), HOY)))
        self.assertTrue(any("porcentaje" in e for e in pb.errores_de_promo(promo(porcentaje=0), HOY)))

    def test_vigencia_invertida(self):
        errores = pb.errores_de_promo(promo(vigente_desde="2026-12-01", vigente_hasta="2026-11-01"), HOY)
        self.assertTrue(any("termina antes de empezar" in e for e in errores))

    def test_cadena_mal_escrita(self):
        errores = pb.errores_de_promo(promo(cadenas=["Carefour"]), HOY)
        self.assertIn("dia-modo-miercoles: cadena desconocida Carefour", errores)

    def test_revision_en_el_futuro(self):
        errores = pb.errores_de_promo(promo(revisada="2026-12-15"), HOY)
        self.assertTrue(any("posterior a hoy" in e for e in errores))

    def test_dia_medio_y_fuente_invalidos(self):
        errores = pb.errores_de_promo(promo(dias=["miércoles"], medio="cheque", fuente="http://x"), HOY)
        self.assertEqual(len(errores), 3)

    def test_plazo_de_acreditacion(self):
        self.assertEqual(pb.errores_de_promo(promo(acreditacion_dias=[7, 10]), HOY), [])
        self.assertEqual(pb.errores_de_promo(promo(acreditacion_dias=None), HOY), [])
        for malo in ([10, 7], [5], [-1, 3], [1, 200], "10 a 30", [1.5, 3], [True, 3]):
            errores = pb.errores_de_promo(promo(acreditacion_dias=malo), HOY)
            self.assertTrue(any("acreditacion_dias" in e for e in errores), malo)

    def test_ids_repetidos(self):
        self.assertIn("dia-modo-miercoles: id repetido", pb.errores_del_archivo([promo(), promo()], HOY))


class TestArchivoReal(unittest.TestCase):
    def test_el_archivo_curado_es_valido(self):
        self.assertEqual(pb.errores_del_archivo(pb.leer(), date.today()), [])


class TestVigentes(unittest.TestCase):
    def test_una_promo_vencida_no_se_sirve(self):
        vencida = promo(id="vieja", vigente_hasta="2026-11-30")
        r = pb.vigentes([vencida, promo(id="nueva", vigente_hasta="2026-12-31")], date(2026, 12, 1))
        self.assertEqual([p["id"] for p in r["promos"]], ["nueva"])

    def test_la_revision_mas_vieja(self):
        r = pb.vigentes([promo(id="a", revisada="2026-11-20"), promo(id="b", revisada="2026-11-27")], HOY)
        self.assertEqual(r["revisadas_hasta"], "2026-11-20")

    def test_sin_acumula_queda_no_se_sabe(self):
        p = promo()
        del p["acumula"]
        self.assertEqual(pb.vigentes([p], HOY)["promos"][0]["acumula"], "no_se_sabe")


class TestAntiguedad(unittest.TestCase):
    HOY = date(2026, 12, 13)

    def _vigentes(self, revisada):
        return pb.vigentes([promo(vigente_hasta="2026-12-31", revisada=revisada)], self.HOY)

    def test_doce_dias_es_vieja(self):
        r = self._vigentes("2026-12-01")
        self.assertEqual((r["dias_desde_revision"], r["revision_vieja"]), (12, True))

    def test_cinco_dias_no(self):
        r = self._vigentes("2026-12-08")
        self.assertEqual((r["dias_desde_revision"], r["revision_vieja"]), (5, False))

    def test_el_limite_de_diez(self):
        self.assertFalse(self._vigentes("2026-12-03")["revision_vieja"])
        self.assertTrue(self._vigentes("2026-12-02")["revision_vieja"])

    def test_sin_vigentes(self):
        r = pb.vigentes([], self.HOY)
        self.assertEqual((r["dias_desde_revision"], r["revision_vieja"]), (None, False))


class TestConfirmadas(unittest.TestCase):
    HOY = date(2026, 12, 13)

    def _revisada(self, fechas):
        p = promo(vigente_hasta="2026-12-31", revisada="2026-12-01")
        return pb.vigentes([p], self.HOY, fechas)["promos"][0]["revisada"]

    def test_la_confirmacion_de_su_fuente_mueve_la_fecha(self):
        self.assertEqual(self._revisada({promo()["fuente"]: "2026-12-13"}), "2026-12-13")

    def test_otra_fuente_una_vieja_o_una_futura_no(self):
        for fechas in ({"https://otra": "2026-12-13"}, {promo()["fuente"]: "2026-11-01"},
                       {promo()["fuente"]: "2027-01-01"}, {promo()["fuente"]: "ayer"}):
            self.assertEqual(self._revisada(fechas), "2026-12-01", fechas)

    def test_apagado_no_toca_firestore(self):
        with mock.patch.dict("os.environ", {}, clear=True), mock.patch.object(pb, "_pedir_confirmadas") as pedir:
            self.assertEqual(pb.confirmadas(), {})
        pedir.assert_not_called()

    def test_si_firestore_falla_quedan_las_del_archivo(self):
        limpio = {"fuentes": {}, "pedido": None}
        with mock.patch.dict("os.environ", {"PROMOS_CONFIRMADAS": "1"}), mock.patch.dict(pb._confirmadas, limpio), \
                mock.patch.object(pb, "_pedir_confirmadas", side_effect=RuntimeError("sin red")):
            self.assertEqual(pb.confirmadas(), {})


class TestSalud(unittest.TestCase):
    def _salud(self, hace_dias):
        revisada = (date.today() - timedelta(days=hace_dias)).isoformat()
        cargadas = [promo(vigente_desde="2020-01-01", vigente_hasta="2099-12-31", revisada=revisada)]
        main._promos_bancarias.clear()
        with mock.patch.object(pb, "leer", return_value=cargadas):
            r = TestClient(main.app).get("/api/health")
        main._promos_bancarias.clear()
        return r.json()

    def test_lo_informa_con_doce_dias(self):
        # 13 y no 12: date.today() es el de la maquina y la API usa la Argentina.
        salud = self._salud(13)
        self.assertEqual(salud["status"], "ok")
        self.assertIn(salud["promos_bancarias_sin_revisar_dias"], (12, 13))

    def test_no_lo_informa_con_cinco(self):
        self.assertEqual(self._salud(5), {"status": "ok"})

    def test_un_archivo_roto_no_lo_tira(self):
        main._promos_bancarias.clear()
        with mock.patch.object(pb, "leer", side_effect=ValueError("roto")):
            r = TestClient(main.app).get("/api/health")
        main._promos_bancarias.clear()
        self.assertEqual((r.status_code, r.json()), (200, {"status": "ok"}))


class TestEndpoint(unittest.TestCase):
    def test_sirve_las_vigentes_sin_bigquery(self):
        main._promos_bancarias.clear()
        with mock.patch.object(pb, "leer", return_value=[promo(vigente_hasta="2099-12-31", revisada="2026-11-01")]), \
                mock.patch.object(main, "cliente_bq", None, create=True):
            r = TestClient(main.app).get("/api/promos-bancarias")
        main._promos_bancarias.clear()
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["promos"][0]["entidad"], "MODO")


if __name__ == "__main__":
    unittest.main()
