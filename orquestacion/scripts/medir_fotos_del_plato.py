"""
Mide cuanto se equivoca la foto del plato (openspec foto-del-plato-precisa).

Lee una carpeta local con platos pesados, corre la lectura de la API contra uno
o varios modelos y escribe el error de calorias y de gramos, las partes
reconocidas y los tokens gastados. Con eso se elige el modelo y se decide si
prender la funcion; el resultado se anota en docs/DECISIONES.md.

    python medir_fotos_del_plato.py --modelos gemini-3.5-flash-lite
    python medir_fotos_del_plato.py --modelos gemini-3.5-flash-lite otro-modelo --con-texto

La carpeta es datos_privados/platos/ (ignorada por git: el repo es publico y las
fotos son de Rodrigo). Un plato es una subcarpeta con:
    foto.jpg      la foto
    pesado.json   {"partes": [{"clave": "plato:pure-de-papas", "gramos": 180}, ...],
                   "texto": "opcional: lo que se cuenta con palabras"}
Las claves salen del catalogo de la API (api/foto_del_plato.py). Una parte fuera
del catalogo lleva "nombre" y "por100" en vez de "clave".

Cada lectura llama a Gemini: cuesta cuota. Correrlo es decision de Rodrigo.
"""

import argparse
import json
import statistics
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ / "api"))

CARPETA = RAIZ / "datos_privados" / "platos"


def por100_de(clave: str | None, estado: str | None, estimado: dict | None) -> dict | None:
    """Los valores cada 100 g de una parte: de nuestras bases si tiene clave, o los
    que estimo el modelo / el pesado si no."""
    import nutricion_cortes
    import nutricion_frescos

    if clave and ":" in clave:
        tipo, resto = clave.split(":", 1)
        if tipo == "corte":
            corte = next((c for c in nutricion_cortes.DATOS["cortes"] if c["clave"] == resto), None)
            if corte:
                return corte["cocido"] if estado == "cocido" and "cocido" in corte else corte["crudo"]
        elif tipo == "fresco":
            alimento = next((a for a in nutricion_frescos.DATOS["alimentos"] if a["clave"] == resto), None)
            if alimento:
                return alimento["cocido"] if estado == "cocido" and "cocido" in alimento else alimento["crudo"]
        elif tipo == "plato":
            plato = next((a for a in nutricion_frescos.PLATOS["alimentos"] if a["clave"] == resto), None)
            if plato:
                return plato["valores"]
    return estimado


def kcal_de(partes: list[dict]) -> float:
    total = 0.0
    for parte in partes:
        tabla = por100_de(parte.get("clave"), parte.get("estado"), parte.get("estimado") or parte.get("por100"))
        if tabla:
            total += tabla["kcal"] * parte["gramos"] / 100
    return total


def comparar(leidas: list[dict], reales: list[dict]) -> dict:
    """El error de un plato. kcal: error absoluto relativo del total. gramos: error
    relativo medio de las partes reales que se reconocieron (misma clave).
    reconocidas: cuantas partes reales aparecen entre las leidas."""
    real_kcal = kcal_de(reales)
    leida_kcal = kcal_de(leidas)
    por_clave: dict[str, list[dict]] = {}
    for parte in leidas:
        if parte.get("clave"):
            por_clave.setdefault(parte["clave"], []).append(parte)
    errores = []
    reconocidas = 0
    for real in reales:
        if not real.get("clave"):
            continue
        candidatas = por_clave.get(real["clave"])
        if candidatas:
            reconocidas += 1
            leida = candidatas.pop(0)
            errores.append(abs(leida["gramos"] - real["gramos"]) / real["gramos"])
    con_clave = [r for r in reales if r.get("clave")]
    return {
        "kcal_real": round(real_kcal),
        "kcal_leida": round(leida_kcal),
        "error_kcal": abs(leida_kcal - real_kcal) / real_kcal if real_kcal else None,
        "error_gramos": statistics.mean(errores) if errores else None,
        "reconocidas": reconocidas,
        "partes_reales": len(con_clave),
    }


def resumir(resultados: list[dict]) -> dict:
    """El resumen de un modelo sobre todos los platos."""
    def media(campo):
        valores = [r[campo] for r in resultados if r.get(campo) is not None]
        return statistics.mean(valores) if valores else None

    reales = sum(r["partes_reales"] for r in resultados)
    return {
        "platos": len(resultados),
        "error_kcal_medio": media("error_kcal"),
        "error_gramos_medio": media("error_gramos"),
        "reconocidas": f"{sum(r['reconocidas'] for r in resultados)}/{reales}",
        "tokens_entrada": sum(r.get("tokens_entrada", 0) for r in resultados),
        "tokens_salida": sum(r.get("tokens_salida", 0) for r in resultados),
    }


def cargar_platos(carpeta: Path) -> list[tuple[str, bytes, dict]]:
    platos = []
    for sub in sorted(p for p in carpeta.iterdir() if p.is_dir()) if carpeta.exists() else []:
        foto, pesado = sub / "foto.jpg", sub / "pesado.json"
        if foto.exists() and pesado.exists():
            platos.append((sub.name, foto.read_bytes(), json.loads(pesado.read_text(encoding="utf-8"))))
    return platos


class MedidorDeTokens:
    """Envuelve el cliente de Gemini y suma los tokens de cada respuesta."""

    def __init__(self, cliente):
        self.cliente = cliente
        self.entrada = 0
        self.salida = 0
        self.models = self

    def generate_content(self, **kwargs):
        respuesta = self.cliente.models.generate_content(**kwargs)
        uso = getattr(respuesta, "usage_metadata", None)
        self.entrada += getattr(uso, "prompt_token_count", 0) or 0
        self.salida += getattr(uso, "candidates_token_count", 0) or 0
        return respuesta


def medir(modelo: str, platos, con_texto: bool) -> list[dict]:
    import foto_del_plato
    from interpretar_canasta import _cliente_gemini

    foto_del_plato.MODELO_PLATOS = modelo
    items = foto_del_plato.catalogo()
    resultados = []
    for nombre, foto, pesado in platos:
        medidor = MedidorDeTokens(_cliente_gemini())
        texto = foto_del_plato.limpiar_texto(pesado.get("texto")) if con_texto else None
        crudo = foto_del_plato.leer_con_gemini(medidor, foto, items, texto)
        leidas = foto_del_plato.limpiar_lectura(crudo, items)["partes"]
        resultado = {"plato": nombre, **comparar(leidas, pesado["partes"]),
                     "tokens_entrada": medidor.entrada, "tokens_salida": medidor.salida}
        resultados.append(resultado)
        print(f"  {nombre}: {resultado['kcal_leida']} kcal leidas / {resultado['kcal_real']} reales")
    return resultados


def porcentaje(valor) -> str:
    return "sin datos" if valor is None else f"{valor * 100:.1f}".replace(".", ",") + " %"


def main() -> int:
    parser = argparse.ArgumentParser(description="Mide la foto del plato contra platos pesados.")
    parser.add_argument("--modelos", nargs="+", required=True)
    parser.add_argument("--carpeta", type=Path, default=CARPETA)
    parser.add_argument("--con-texto", action="store_true", help="manda tambien el texto de pesado.json")
    parser.add_argument("--salida", type=Path, help="escribe el detalle en este JSON")
    args = parser.parse_args()

    platos = cargar_platos(args.carpeta)
    if not platos:
        print(f"No hay platos en {args.carpeta}. Cada uno: una carpeta con foto.jpg y pesado.json.")
        return 1
    todo = {}
    for modelo in args.modelos:
        print(f"{modelo} ({len(platos)} platos)")
        resultados = medir(modelo, platos, args.con_texto)
        resumen = resumir(resultados)
        todo[modelo] = {"resumen": resumen, "platos": resultados}
        print(f"  Error de calorias: {porcentaje(resumen['error_kcal_medio'])} · gramos: {porcentaje(resumen['error_gramos_medio'])}"
              f" · partes reconocidas: {resumen['reconocidas']} · tokens: {resumen['tokens_entrada']} + {resumen['tokens_salida']}")
    if args.salida:
        args.salida.write_text(json.dumps(todo, ensure_ascii=False, indent=2), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
