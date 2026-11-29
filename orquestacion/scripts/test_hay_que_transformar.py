"""
Pruebas de la decision de saltear la corrida de dbt.

    cd orquestacion/scripts && python -m unittest test_hay_que_transformar -v

Un falso "saltear" es el error caro: un dia de datos que no llega a los
historicos. Un falso "correr" solo gasta cuota. Por eso casi todos los casos
prueban que corra.
"""

import os
import subprocess
import tempfile
import unittest
from datetime import date, datetime, timezone
from pathlib import Path

from hay_que_transformar import ATRASO_MAXIMO_DIAS, decidir, dias_de_atraso, hay_cambios_desde


def hora(h, m=0):
    return datetime(2026, 9, 25, h, m, tzinfo=timezone.utc)


MODELOS_DE_AYER = {"stg_productos": hora(15, 55), "mart_quien_gana": hora(15, 56)}


class TestDecidir(unittest.TestCase):
    def test_sin_fechas_nuevas_ni_codigo_saltea(self):
        # Del 4 al 7 de octubre: SEPA no publicaba y la ingesta solo ajustaba la
        # retencion del crudo. La version anterior corria igual (miraba horas de
        # modificacion) y el 7 dejo la canasta sin filas.
        correr, _ = decidir(set(), MODELOS_DE_AYER, hay_commits=False, manual=False)
        self.assertFalse(correr)

    def test_fechas_sin_procesar_corre(self):
        correr, motivo = decidir({date(2026, 10, 2), date(2026, 10, 3)}, MODELOS_DE_AYER, hay_commits=False, manual=False)
        self.assertTrue(correr)
        self.assertIn("2026-10-02", motivo)

    def test_cambio_de_codigo_corre_sin_datos_nuevos(self):
        correr, _ = decidir(set(), MODELOS_DE_AYER, hay_commits=True, manual=False)
        self.assertTrue(correr)

    def test_la_corrida_manual_siempre_corre(self):
        correr, _ = decidir(set(), MODELOS_DE_AYER, hay_commits=False, manual=True)
        self.assertTrue(correr)

    def test_sin_modelos_armados_corre(self):
        correr, _ = decidir(set(), {}, hay_commits=False, manual=False)
        self.assertTrue(correr)


class TestAtraso(unittest.TestCase):
    # Si la corrida se saltea, el test crudo_al_dia no corre: este chequeo es
    # el que manda el aviso.
    def test_un_dia_de_portal_caido_no_avisa(self):
        # El 26-09: el crudo llegaba al 24.
        atraso = dias_de_atraso(date(2026, 9, 24), date(2026, 9, 26))
        self.assertLessEqual(atraso, ATRASO_MAXIMO_DIAS)

    def test_tres_dias_sin_datos_avisa(self):
        atraso = dias_de_atraso(date(2026, 9, 24), date(2026, 9, 27))
        self.assertGreater(atraso, ATRASO_MAXIMO_DIAS)

    def test_crudo_vacio_avisa(self):
        self.assertGreater(dias_de_atraso(None, date(2026, 9, 27)), ATRASO_MAXIMO_DIAS)


class TestCambiosDesdeElCommitAplicado(unittest.TestCase):
    """La regla 2 con un repo git de verdad, en una carpeta temporal."""

    def setUp(self):
        self._carpeta = tempfile.TemporaryDirectory()
        self.repo = Path(self._carpeta.name)
        self.git("init", "-q")
        self.git("config", "user.email", "test@example.com")
        self.git("config", "user.name", "test")

    def tearDown(self):
        self._carpeta.cleanup()

    def git(self, *argumentos, fecha=None):
        entorno = dict(os.environ)
        if fecha:
            entorno["GIT_AUTHOR_DATE"] = entorno["GIT_COMMITTER_DATE"] = fecha
        return subprocess.run(["git", *argumentos], cwd=self.repo, env=entorno,
                              capture_output=True, text=True, check=True).stdout.strip()

    def commitear(self, ruta, texto, fecha=None):
        archivo = self.repo / ruta
        archivo.parent.mkdir(parents=True, exist_ok=True)
        archivo.write_text(texto, encoding="utf-8")
        self.git("add", "-A")
        self.git("commit", "-q", "-m", f"cambia {ruta}", fecha=fecha)
        return self.git("rev-parse", "HEAD")

    def test_commit_escrito_antes_del_rebuild_y_mergeado_despues_corre(self):
        # El 27-11: ef2d7a1 se escribio a las 12:29, una corrida aplico el
        # codigo anterior a las 12:35 y el commit llego a main despues. La
        # fecha del commit es anterior al rebuild, pero su codigo no esta
        # aplicado.
        aplicado = self.commitear("models/mart.sql", "select 1", fecha="2026-11-27T09:00:00-03:00")
        self.commitear("models/mart.sql", "select 2", fecha="2026-11-27T09:29:09-03:00")
        self.assertTrue(hay_cambios_desde(aplicado, self.repo))

    def test_mismo_codigo_aplicado_saltea(self):
        aplicado = self.commitear("models/mart.sql", "select 1")
        self.assertFalse(hay_cambios_desde(aplicado, self.repo))

    def test_cambios_fuera_de_dbt_saltea(self):
        aplicado = self.commitear("models/mart.sql", "select 1")
        self.commitear("frontend/app.tsx", "export {}")
        self.commitear("api/main.py", "x = 1")
        self.assertFalse(hay_cambios_desde(aplicado, self.repo))

    def test_cambio_en_la_categorizacion_corre(self):
        aplicado = self.commitear("models/mart.sql", "select 1")
        self.commitear("orquestacion/scripts/categorizar.py", "x = 1")
        self.assertTrue(hay_cambios_desde(aplicado, self.repo))

    def test_revert_al_codigo_aplicado_saltea(self):
        aplicado = self.commitear("models/mart.sql", "select 1")
        self.commitear("models/mart.sql", "select 2")
        self.commitear("models/mart.sql", "select 1")
        self.assertFalse(hay_cambios_desde(aplicado, self.repo))

    def test_sin_registro_corre(self):
        self.commitear("models/mart.sql", "select 1")
        self.assertTrue(hay_cambios_desde(None, self.repo))

    def test_commit_que_ya_no_existe_corre(self):
        # Un rebase o un force push borro el commit registrado.
        self.commitear("models/mart.sql", "select 1")
        self.assertTrue(hay_cambios_desde("0" * 40, self.repo))

    def test_registro_mal_formado_corre_sin_llamar_a_git(self):
        self.commitear("models/mart.sql", "select 1")
        self.assertTrue(hay_cambios_desde("--output=/tmp/x", self.repo))
        self.assertTrue(hay_cambios_desde("abc123", self.repo))


if __name__ == "__main__":
    unittest.main()
