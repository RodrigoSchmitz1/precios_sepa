"""
Tests de los grupos de compra (openspec grupos-tematicos), sin BigQuery.

    cd api && python -m unittest test_grupos -v
"""

import ast
import os
import unittest
from pathlib import Path
from unittest import mock

os.environ.setdefault("SIN_BIGQUERY", "1")

from fastapi.testclient import TestClient

import grupos
import main
from mismo_producto import armar_indice, cotizar_lista
from test_mismo_producto import producto

CATEGORIZAR = Path(__file__).parent.parent / "orquestacion" / "scripts" / "categorizar.py"


def de_categoria(id_producto, categoria, descripcion, marca="SIN MARCA"):
    filas = producto(id_producto, {"Coto": (1000, 5), "Dia": (900, 5)}, descripcion=descripcion, marca=marca)
    return [{**f, "categoria": categoria} for f in filas]


INDICE = armar_indice(
    de_categoria("perro", "Alimento para mascotas", "ALIMENTO PERRO ADULTO 3KG")
    + de_categoria("gato", "Alimento para mascotas", "ALIMENTO GATO ADULTO 1KG")
    + de_categoria("gatos", "Alimento para mascotas", "Alimento para gatos 500g")
    + de_categoria("panal", "Panales", "PAÑAL PAMPERS XG 36 UN")
    + de_categoria("cerveza", "Cerveza", "CERVEZA QUILMES 1L")
    + de_categoria("vino", "Vinos y licores", "VINO TINTO MALBEC 750ML")
    + de_categoria("fernet", "Vinos y licores", "FERNET BRANCA 750ML")
    + de_categoria("licores", "Vinos y licores", "SURTIDO DE LICORES 700ML")
    # "ron" es una palabra entera: no tiene que sacar a un vino que la contiene.
    + de_categoria("tizon", "Vinos y licores", "VINO TINTO EL TIZON 750ML")
    + de_categoria("fideos", "Fideos", "FIDEOS MATARAZZO 500G")
    # Falsos positivos hallados en el indice del 13-12-2026.
    + de_categoria("whiskas", "Alimento para mascotas", "WHISKAS PESCADO 1 KG.", "WHISKAS")
    + de_categoria("cat-chow", "Alimento para mascotas", "CAT CHOW ADULTO CARNE POLLO 3KG", "CAT CHOW")
    + de_categoria("felix", "Alimento para mascotas", "FELIX GATITOS MEGAMIX 1KG", "FELIX")
    + de_categoria("gati", "Alimento para mascotas", "GATI CARNE POLLO 1KG", "GATI")
    + de_categoria("piedritas", "Alimento para mascotas", "PIEDRAS SANITARIAS AGLOMERANTE 4 KG")
    + de_categoria("fideos-mal-puestos", "Alimento para mascotas", "DON PU PA CODI 500GR", "DONA PUPA")
    + de_categoria("whisky", "Vinos y licores", "W.JAMESON X700ML", "JAMESON")
    + de_categoria("sidra", "Vinos y licores", "SIDRA REAL X750ML", "REAL")
    + de_categoria("vermut", "Vinos y licores", "CINZANO ROSSO 1000CC", "CINZANO")
    + de_categoria("rhum", "Vinos y licores", "RHUM . JAMAICA BOT 1 LTR", "JAMAICA")
    + de_categoria("aceto", "Vinos y licores", "ACETO BALSAMICO MODENA MALBEC 500 CC")
    # Y los que una exclusion no tiene que llevarse ("fizz" suena como "fish").
    + de_categoria("sexy-fish", "Vinos y licores", "VINO SEXY FISH MALBEC X750ML", "SEXY FISH")
    + de_categoria("abreviado", "Vinos y licores", "LA LINDA MALB 750CC", "LA LINDA")
)


class Archivo(unittest.TestCase):
    def test_valida(self):
        lista = grupos.cargar_grupos()
        self.assertEqual([g["id"] for g in lista], ["perro", "panales", "cerveza", "vino"])
        for g in lista:
            self.assertTrue(g["categorias"], g["id"])
            self.assertTrue(g["nombre"] and g["icono"], g["id"])

    def test_categorias_de_la_taxonomia(self):
        asignacion = next(
            n for n in ast.parse(CATEGORIZAR.read_text(encoding="utf-8-sig")).body
            if isinstance(n, ast.Assign) and n.targets[0].id == "CATEGORIA_A_RUBRO"
        )
        taxonomia = set(ast.literal_eval(asignacion.value))
        for g in grupos.cargar_grupos():
            self.assertLessEqual(set(g["categorias"]), taxonomia, g["id"])

    def test_sin_grupos_de_salud_ni_de_dieta(self):
        prohibido = ("tacc", "celiac", "celíac", "vegan", "vegetarian", "protei", "protéi", "calor", "diet", "light", "salud")
        for g in grupos.cargar_grupos():
            texto = " ".join([g["id"], g["nombre"], *g["categorias"], *g["incluye"]]).lower()
            self.assertFalse([p for p in prohibido if p in texto], g["id"])

    def test_grupo_sin_categoria_o_repetido_falla(self):
        with self.assertRaises(ValueError):
            grupos.validar({"grupos": [{"id": "mate", "categorias": []}]})
        with self.assertRaises(ValueError):
            grupos.validar({"grupos": [{"id": "a", "categorias": ["Te"]}, {"id": "a", "categorias": ["Te"]}]})


class Clasificador(unittest.TestCase):
    def test_cada_producto(self):
        esperado = {
            "perro": ["perro"], "gato": [], "gatos": [], "panal": ["panales"], "cerveza": ["cerveza"],
            "vino": ["vino"], "fernet": [], "licores": [], "tizon": ["vino"], "fideos": [], "no-existe": [],
        }
        self.assertEqual({i: grupos.grupos_de(INDICE, i) for i in esperado}, esperado)

    def test_falsos_positivos_del_indice_real(self):
        for i in ("whiskas", "cat-chow", "felix", "gati", "piedritas", "fideos-mal-puestos",
                  "whisky", "sidra", "vermut", "rhum", "aceto"):
            self.assertEqual(grupos.grupos_de(INDICE, i), [], i)
        for i in ("sexy-fish", "abreviado"):
            self.assertEqual(grupos.grupos_de(INDICE, i), ["vino"], i)

    def test_agregar_un_grupo_sin_tocar_codigo(self):
        mate = {"id": "mate", "categorias": ["Yerba mate"], "incluye": [], "excluye": []}
        indice = armar_indice(de_categoria("yerba", "Yerba mate", "YERBA PLAYADITO 1KG"))
        self.assertEqual(grupos.clasificar(indice, [mate]), {"yerba": ("mate",)})

    def test_palabras_que_incluyen(self):
        malbec = {"id": "malbec", "categorias": ["Vinos y licores"], "incluye": ["málbec"], "excluye": []}
        self.assertEqual(list(grupos.clasificar(INDICE, [malbec])), ["vino", "aceto", "sexy-fish"])

    def test_se_calcula_una_vez_por_indice(self):
        self.assertIs(grupos.grupos_por_producto(INDICE), grupos.grupos_por_producto(INDICE))


class Cotizacion(unittest.TestCase):
    def test_cada_producto_dice_su_grupo(self):
        r = cotizar_lista(INDICE, [{"id_producto": "panal", "cantidad": 2}, {"id_producto": "fideos"}])
        self.assertEqual({p["id_producto"]: p["grupos"] for p in r["productos"]}, {"panal": ["panales"], "fideos": []})


class Endpoint(unittest.TestCase):
    def setUp(self):
        self.cliente = TestClient(main.app)
        parche = mock.patch.object(main, "_indice_mismo_producto", lambda: INDICE)
        parche.start()
        self.addCleanup(parche.stop)

    def cotizar(self, *ids):
        return self.cliente.post("/api/mismo-producto/lista", json={"items": [{"id_producto": i} for i in ids]})

    def test_cotizar_unos_panales_y_un_producto_sin_grupo(self):
        r = self.cotizar("panal", "fideos")
        self.assertEqual(r.status_code, 200)
        self.assertEqual([p["grupos"] for p in r.json()["productos"]], [["panales"], []])

    def test_no_consulta_bigquery(self):
        # Ningun metodo del cliente puede usarse: cualquiera que se toque falla.
        with mock.patch.object(main, "cliente_bq", mock.NonCallableMock(spec=[])):
            grupos._ULTIMO = None
            self.assertEqual(self.cotizar("panal").json()["productos"][0]["grupos"], ["panales"])


if __name__ == "__main__":
    unittest.main()
