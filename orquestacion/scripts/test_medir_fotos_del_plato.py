"""
Pruebas del banco de la foto del plato (openspec foto-del-plato-precisa), sin red.

    cd orquestacion/scripts && python -m unittest test_medir_fotos_del_plato -v
"""

import subprocess
import tempfile
import unittest
from pathlib import Path

import medir_fotos_del_plato as m

RAIZ = m.RAIZ
PURE = "plato:pure-de-papas"
MILANESA = "plato:milanesa-de-carne-frita"


class Cuentas(unittest.TestCase):
    def test_kcal_sale_de_nuestras_bases(self):
        tabla = m.por100_de(PURE, None, None)
        self.assertAlmostEqual(m.kcal_de([{"clave": PURE, "gramos": 200}]), tabla["kcal"] * 2)

    def test_una_parte_estimada_usa_lo_que_estimo(self):
        kcal = m.kcal_de([{"clave": None, "gramos": 50, "estimado": {"kcal": 100, "proteinas": 1, "hidratos": 1, "grasas": 1}}])
        self.assertEqual(kcal, 50)

    def test_error_de_un_plato(self):
        reales = [{"clave": PURE, "gramos": 200}, {"clave": MILANESA, "gramos": 100}]
        leidas = [{"clave": PURE, "gramos": 150}]
        r = m.comparar(leidas, reales)
        self.assertEqual(r["reconocidas"], 1)
        self.assertEqual(r["partes_reales"], 2)
        self.assertAlmostEqual(r["error_gramos"], 0.25)
        self.assertGreater(r["error_kcal"], 0.25)

    def test_plato_perfecto(self):
        reales = [{"clave": PURE, "gramos": 200}]
        r = m.comparar(list(reales), reales)
        self.assertEqual((r["error_kcal"], r["error_gramos"], r["reconocidas"]), (0, 0, 1))

    def test_resumen_promedia_y_suma(self):
        a = {"error_kcal": 0.2, "error_gramos": 0.1, "reconocidas": 1, "partes_reales": 2, "tokens_entrada": 10, "tokens_salida": 1}
        b = {"error_kcal": 0.4, "error_gramos": None, "reconocidas": 2, "partes_reales": 2, "tokens_entrada": 20, "tokens_salida": 2}
        r = m.resumir([a, b])
        self.assertAlmostEqual(r["error_kcal_medio"], 0.3)
        self.assertAlmostEqual(r["error_gramos_medio"], 0.1)
        self.assertEqual((r["reconocidas"], r["tokens_entrada"], r["tokens_salida"]), ("3/4", 30, 3))

    def test_porcentaje_en_formato_argentino(self):
        self.assertEqual(m.porcentaje(0.139), "13,9 %")
        self.assertEqual(m.porcentaje(None), "sin datos")


class Carpeta(unittest.TestCase):
    def test_carga_solo_platos_completos(self):
        with tempfile.TemporaryDirectory() as t:
            raiz = Path(t)
            (raiz / "uno").mkdir()
            (raiz / "uno" / "foto.jpg").write_bytes(b"x")
            (raiz / "uno" / "pesado.json").write_text('{"partes": []}', encoding="utf-8")
            (raiz / "sin-peso").mkdir()
            (raiz / "sin-peso" / "foto.jpg").write_bytes(b"x")
            self.assertEqual([p[0] for p in m.cargar_platos(raiz)], ["uno"])

    def test_carpeta_que_no_existe(self):
        self.assertEqual(m.cargar_platos(RAIZ / "no-existe-jamas"), [])


class FotosPrivadas(unittest.TestCase):
    """El repo es publico: las fotos de los platos no pueden entrar."""

    def test_datos_privados_esta_ignorada(self):
        ignorados = subprocess.run(["git", "check-ignore", "datos_privados/platos/uno/foto.jpg"], cwd=RAIZ, capture_output=True, text=True)
        self.assertEqual(ignorados.returncode, 0, "datos_privados/ tiene que estar en .gitignore")

    def test_no_hay_fotos_de_platos_versionadas(self):
        versionados = subprocess.run(["git", "ls-files"], cwd=RAIZ, capture_output=True, text=True, check=True).stdout.splitlines()
        sospechosos = [f for f in versionados if f.startswith("datos_privados/") or "/platos/" in f and f.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".heic"))]
        self.assertEqual(sospechosos, [])


if __name__ == "__main__":
    unittest.main()
