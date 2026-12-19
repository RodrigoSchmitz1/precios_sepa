"""
Comparar modelos para leer tickets del super (precio y calidad).

Lee las MISMAS fotos con cada modelo, con el MISMO pedido que usa la API
(tickets.prompt_leer) y la misma limpieza (tickets.limpiar_lectura), y compara:

  - cuantos tickets lee y cuantos renglones saca;
  - si la suma de los renglones menos los descuentos cierra con el total impreso;
  - cuantos renglones traen un codigo de barras valido (sirve para unir con SEPA);
  - si hay respuesta correcta (<nombre>.verdad.json): total correcto y que parte
    de los renglones de verdad aparecen (importe igual y descripcion parecida);
  - tokens, costo en dolares y segundos de cada lectura.

GASTA PLATA en cada corrida (centavos). Sin --de-verdad no llama a ningun modelo:
usa lecturas falsas para probar el script.

Fotos: una carpeta con <nombre>.jpg (o .jpeg/.png/.webp). Si un ticket tiene
varias fotos: <nombre>_1.jpg, <nombre>_2.jpg (hasta 3), en orden.
Respuesta correcta opcional, al lado: <nombre>.verdad.json con
  {"total": 43900.0, "lineas": [{"descripcion": "LECHE ...", "importe": 1850.0}, ...]}

Uso (desde la raiz del repo, con el venv de la API):
  api\\venv\\Scripts\\python.exe orquestacion\\scripts\\comparar_lectores_de_tickets.py CARPETA
  api\\venv\\Scripts\\python.exe orquestacion\\scripts\\comparar_lectores_de_tickets.py CARPETA --de-verdad

Claves: GEMINI_API_KEY para Gemini; para Claude, `ant auth login` o ANTHROPIC_API_KEY
(y `pip install anthropic` en el venv). Un modelo sin clave se saltea.
Deja el detalle en CARPETA/resultados/ (un JSON por ticket y modelo) y un resumen.
"""

import argparse
import base64
import difflib
import json
import os
import re
import statistics
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "api"))
import tickets  # noqa: E402  (mismo pedido y misma limpieza que la API)

# Precios de lista en USD por millon de tokens (entrada, salida). Revisar antes
# de sacar conclusiones: cambian. Fuentes y fecha en docs/DECISIONES.md.
# Gemini cobra los tokens de pensamiento como salida; Claude los incluye en output_tokens.
MODELOS = {
    "gemini-3.5-flash-lite": {"proveedor": "gemini", "entrada": 0.30, "salida": 2.50},
    "gemini-3.5-flash": {"proveedor": "gemini", "entrada": 1.50, "salida": 9.00},
    "claude-haiku-5-5": {"proveedor": "claude", "entrada": 0.10, "salida": 0.50},
}
EXTENSIONES = (".jpg", ".jpeg", ".png", ".webp")
TOLERANCIA_SUMA = 0.01      # la suma cierra si difiere del total en menos de 1 %...
TOLERANCIA_SUMA_PESOS = 10  # ...o en menos de $ 10
PARECIDO_DESCRIPCION = 0.5
REINTENTOS = 3  # el proveedor a veces contesta 503 (demanda alta) o 429
ESPERA_REINTENTO = 20  # segundos, crece con cada intento


# ---------------------------------------------------------------------------
# Fotos y respuestas correctas
# ---------------------------------------------------------------------------
def juntar_tickets(carpeta: Path) -> dict[str, list[Path]]:
    """nombre -> fotos en orden. "coto_1.jpg" y "coto_2.jpg" son un solo ticket."""
    grupos: dict[str, list[Path]] = {}
    for foto in sorted(carpeta.iterdir()):
        if foto.suffix.lower() not in EXTENSIONES:
            continue
        m = re.fullmatch(r"(.+)_([1-3])", foto.stem)
        nombre = m.group(1) if m else foto.stem
        grupos.setdefault(nombre, []).append(foto)
    return grupos


def leer_verdad(carpeta: Path, nombre: str) -> dict | None:
    ruta = carpeta / f"{nombre}.verdad.json"
    return json.loads(ruta.read_text(encoding="utf-8")) if ruta.exists() else None


# ---------------------------------------------------------------------------
# Lectores: devuelven (json crudo del modelo, tokens de entrada, tokens de salida)
# ---------------------------------------------------------------------------
def leer_gemini(modelo: str, fotos: list[bytes]) -> tuple[dict, int, int]:
    from google import genai
    from google.genai import types

    cliente = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
    partes = [types.Part.from_bytes(data=f, mime_type=tickets._tipo_de_imagen(f)) for f in fotos]
    respuesta = cliente.models.generate_content(
        model=modelo,
        contents=[*partes, tickets.prompt_leer(len(fotos))],
        config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.0),
    )
    uso = respuesta.usage_metadata
    salida = (uso.candidates_token_count or 0) + (getattr(uso, "thoughts_token_count", None) or 0)
    return tickets._texto_json(respuesta), uso.prompt_token_count or 0, salida


def leer_claude(modelo: str, fotos: list[bytes]) -> tuple[dict, int, int]:
    import anthropic

    cliente = anthropic.Anthropic()
    contenido = []
    for i, foto in enumerate(fotos, 1):
        if len(fotos) > 1:
            contenido.append({"type": "text", "text": f"Foto {i}:"})
        contenido.append({"type": "image", "source": {
            "type": "base64", "media_type": tickets._tipo_de_imagen(foto),
            "data": base64.standard_b64encode(foto).decode("ascii")}})
    contenido.append({"type": "text", "text": tickets.prompt_leer(len(fotos))
                      + "\nRespondé solo con el JSON, sin texto antes ni despues."})
    respuesta = cliente.messages.create(
        model=modelo,
        max_tokens=16000,
        output_config={"effort": "low"},  # extraccion simple; subirlo si lee mal
        messages=[{"role": "user", "content": contenido}],
    )
    if respuesta.stop_reason == "refusal":
        raise RuntimeError(f"el modelo se nego a leerlo: {respuesta.stop_details}")
    texto = "".join(b.text for b in respuesta.content if b.type == "text").strip()
    if texto.startswith("```"):
        texto = texto.strip("`").removeprefix("json").strip()
    crudo = json.loads(texto) if texto else {}
    return crudo, respuesta.usage.input_tokens, respuesta.usage.output_tokens


def leer_falso(modelo: str, fotos: list[bytes]) -> tuple[dict, int, int]:
    """Sin --de-verdad: un ticket de prueba fijo, para probar el script sin gastar."""
    crudo = json.loads((Path(tickets.__file__).parent / "fixtures" / "tickets" / "jumbo.json")
                       .read_text(encoding="utf-8"))
    return crudo, 1500 * len(fotos), 1200


def hay_clave(proveedor: str) -> bool:
    if proveedor == "gemini":
        return bool(os.getenv("GEMINI_API_KEY"))
    try:
        import anthropic  # noqa: F401
    except ImportError:
        return False
    return True  # la clave la resuelve el SDK (ant auth login o ANTHROPIC_API_KEY)


# ---------------------------------------------------------------------------
# Medidas
# ---------------------------------------------------------------------------
def total_leido(lectura: dict) -> float | None:
    """El total de un super viene arriba; el de otro comercio, dentro de "comercio"."""
    if lectura.get("total") is not None:
        return lectura["total"]
    return (lectura.get("comercio") or {}).get("total")


def suma_cierra(lectura: dict) -> bool | None:
    total = lectura.get("total")
    if total is None or not lectura.get("lineas"):
        return None
    suma = sum(l["importe"] for l in lectura["lineas"]) - sum(d["importe"] for d in lectura.get("descuentos", []))
    return abs(suma - total) <= max(TOLERANCIA_SUMA * abs(total), TOLERANCIA_SUMA_PESOS)


def con_codigo_valido(lectura: dict) -> int:
    return sum(1 for l in lectura.get("lineas", []) if tickets.normalizar_codigo(l.get("codigo")))


def _parecido(a: str, b: str) -> float:
    a, b = tickets.normalizar(a or ""), tickets.normalizar(b or "")
    return difflib.SequenceMatcher(None, a, b).ratio()


def contra_verdad(lectura: dict, verdad: dict) -> dict:
    """Renglones de verdad encontrados: mismo importe (±$1) y descripcion parecida.
    Cada renglon leido se usa una sola vez."""
    leidas = list(lectura.get("lineas", []))
    encontradas = 0
    for v in verdad.get("lineas", []):
        for i, l in enumerate(leidas):
            if abs(l["importe"] - v["importe"]) <= 1 and _parecido(l["descripcion"], v["descripcion"]) >= PARECIDO_DESCRIPCION:
                encontradas += 1
                leidas.pop(i)
                break
    total = total_leido(lectura)
    total_ok = total is not None and verdad.get("total") is not None and abs(total - verdad["total"]) <= 1
    return {"renglones_verdad": len(verdad.get("lineas", [])), "encontrados": encontradas,
            "sobrantes": len(leidas), "total_ok": total_ok}


def medir(nombre: str, modelo: str, fotos: list[Path], verdad: dict | None, lector) -> dict:
    precios = MODELOS[modelo]
    datos = [f.read_bytes() for f in fotos]
    inicio = time.monotonic()
    for intento in range(REINTENTOS + 1):
        try:
            crudo, entrada, salida = lector(modelo, datos)
            error = None
            break
        except Exception as e:  # una lectura que falla cuenta como no leida
            crudo, entrada, salida, error = {}, 0, 0, f"{type(e).__name__}: {e}"
            if "503" not in error and "429" not in error:
                break  # solo se reintenta la saturacion del proveedor
            time.sleep(ESPERA_REINTENTO * (intento + 1))
    segundos = round(time.monotonic() - inicio, 1)
    lectura = tickets.limpiar_lectura(crudo)
    fila = {
        "ticket": nombre, "modelo": modelo, "fotos": len(fotos), "error": error,
        "legible": lectura.get("legible", False),
        "renglones": len(lectura.get("lineas", [])),
        "con_codigo": con_codigo_valido(lectura),
        "suma_cierra": suma_cierra(lectura),
        "tokens_entrada": entrada, "tokens_salida": salida,
        "costo_usd": round((entrada * precios["entrada"] + salida * precios["salida"]) / 1e6, 6),
        "segundos": segundos,
    }
    if verdad:
        fila.update(contra_verdad(lectura, verdad))
    return {"fila": fila, "lectura": lectura}


def resumir(filas: list[dict]) -> list[dict]:
    resumen = []
    for modelo in dict.fromkeys(f["modelo"] for f in filas):
        de = [f for f in filas if f["modelo"] == modelo]
        con_suma = [f for f in de if f["suma_cierra"] is not None]
        con_verdad = [f for f in de if "renglones_verdad" in f]
        renglones = sum(f["renglones"] for f in de)
        fila = {
            "modelo": modelo, "tickets": len(de),
            "leidos": sum(f["legible"] for f in de),
            "errores": sum(1 for f in de if f["error"]),
            "suma_cierra": f"{sum(f['suma_cierra'] for f in con_suma)}/{len(con_suma)}",
            "con_codigo_%": round(100 * sum(f["con_codigo"] for f in de) / renglones, 1) if renglones else None,
            "costo_por_ticket_usd": round(statistics.mean(f["costo_usd"] for f in de), 5),
            "segundos_mediana": statistics.median(f["segundos"] for f in de),
        }
        if con_verdad:
            verdad = sum(f["renglones_verdad"] for f in con_verdad)
            fila["renglones_bien_%"] = round(100 * sum(f["encontrados"] for f in con_verdad) / verdad, 1) if verdad else None
            fila["sobrantes"] = sum(f["sobrantes"] for f in con_verdad)
            fila["total_ok"] = f"{sum(f['total_ok'] for f in con_verdad)}/{len(con_verdad)}"
        resumen.append(fila)
    return resumen


def imprimir(resumen: list[dict]) -> None:
    columnas = list(dict.fromkeys(k for fila in resumen for k in fila))
    anchos = {c: max(len(c), *(len(str(f.get(c, ""))) for f in resumen)) for c in columnas}
    print("  ".join(c.ljust(anchos[c]) for c in columnas))
    for f in resumen:
        print("  ".join(str(f.get(c, "")).ljust(anchos[c]) for c in columnas))


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("carpeta", type=Path)
    p.add_argument("--de-verdad", action="store_true", help="llama a los modelos (gasta plata)")
    p.add_argument("--modelos", nargs="+", default=list(MODELOS), choices=list(MODELOS))
    p.add_argument("--releer", action="store_true",
                   help="vuelve a leer tambien los tickets que ya tienen resultado (por defecto solo los que fallaron)")
    args = p.parse_args(argv)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")  # la consola de Windows no es UTF-8

    grupos = juntar_tickets(args.carpeta)
    if not grupos:
        print(f"No hay fotos en {args.carpeta}")
        return 1
    modelos = []
    for modelo in args.modelos:
        if args.de_verdad and not hay_clave(MODELOS[modelo]["proveedor"]):
            print(f"Salteo {modelo}: falta la clave o la libreria.")
            continue
        modelos.append(modelo)
    lectores = {"gemini": leer_gemini, "claude": leer_claude}
    salida = args.carpeta / "resultados"
    salida.mkdir(exist_ok=True)

    filas = []
    for nombre, fotos in grupos.items():
        verdad = leer_verdad(args.carpeta, nombre)
        for modelo in modelos:
            archivo = salida / f"{nombre}.{modelo}.json"
            previa = json.loads(archivo.read_text(encoding="utf-8")) if archivo.exists() else None
            if args.de_verdad and previa and not args.releer and previa["fila"]["error"] is None:
                # ya leida y pagada: se vuelve a medir contra la verdad sin llamar al modelo
                fila = previa["fila"] | {k: None for k in ("encontrados", "sobrantes", "total_ok")}
                if verdad:
                    fila.update(contra_verdad(previa["lectura"], verdad))
                filas.append(fila)
                continue
            lector = lectores[MODELOS[modelo]["proveedor"]] if args.de_verdad else leer_falso
            r = medir(nombre, modelo, fotos, verdad, lector)
            filas.append(r["fila"])
            archivo.write_text(
                json.dumps(r, ensure_ascii=False, indent=2), encoding="utf-8")
            print(f"{nombre:<20} {modelo:<24} renglones={r['fila']['renglones']:<3} "
                  f"cierra={r['fila']['suma_cierra']} ${r['fila']['costo_usd']:.4f} {r['fila']['error'] or ''}")

    resumen = resumir(filas)
    (salida / "resumen.json").write_text(json.dumps({"de_verdad": args.de_verdad, "resumen": resumen, "filas": filas},
                                                    ensure_ascii=False, indent=2), encoding="utf-8")
    print()
    if not args.de_verdad:
        print("PRUEBA SIN GASTAR: lecturas falsas. Para comparar de verdad, agregá --de-verdad.")
    imprimir(resumen)
    etiqueta = "Costo total" if args.de_verdad else "Costo con tokens inventados (no se gasto nada)"
    print(f"\n{etiqueta}: USD {sum(f['costo_usd'] for f in filas):.4f}. Detalle en {salida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
