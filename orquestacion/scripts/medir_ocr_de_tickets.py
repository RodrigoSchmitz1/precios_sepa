"""
Cuanto de cada ticket sobrevive al OCR del telefono (openspec app-nativa).

Sin ningun modelo y sin costo: toma el texto que exporta la app en modo medicion
(ocr.json) y busca en el los importes y los productos de cada
<nombre>.verdad.json. La carpeta es privada (el repo es publico).

    python orquestacion/scripts/medir_ocr_de_tickets.py datos_privados/tickets
"""

import difflib
import json
import re
import sys
import unicodedata
from pathlib import Path

PARECIDO_DESCRIPCION = 0.6  # el mismo corte que comparar_lectores_de_tickets.py


def normalizar(texto: str) -> str:
    sin = unicodedata.normalize("NFD", texto).encode("ascii", "ignore").decode()
    return " ".join(sin.lower().split())


def importes(texto: str) -> list[float]:
    """Los numeros del texto, leidos a la argentina (1.234,56) o con punto decimal."""
    salida = []
    for crudo in re.findall(r"\d[\d.,]*", texto):
        crudo = crudo.rstrip(".,")
        if re.search(r"[.,]\d{1,2}$", crudo):
            entero, decimales = re.split(r"[.,](?=\d{1,2}$)", crudo)
        else:
            entero, decimales = crudo, "0"
        salida.append(float(f"{entero.replace('.', '').replace(',', '')}.{decimales}"))
    return salida


def medir(texto: str, verdad: dict) -> dict:
    numeros = importes(texto)
    renglones = [normalizar(r) for r in texto.splitlines() if r.strip()]

    def esta(importe):
        return any(abs(n - importe) <= 1 for n in numeros)

    def producto(descripcion):
        buscada = normalizar(descripcion)
        return any(
            buscada in r or difflib.SequenceMatcher(None, buscada, r).ratio() >= PARECIDO_DESCRIPCION
            for r in renglones
        )

    lineas = verdad.get("lineas", [])
    return {
        "lineas": len(lineas),
        "importes": sum(esta(l["importe"]) for l in lineas),
        "productos": sum(producto(l["descripcion"]) for l in lineas),
        "total": verdad.get("total") is not None and esta(verdad["total"]),
    }


def main(carpeta: Path) -> None:
    textos = json.loads((carpeta / "ocr.json").read_text(encoding="utf-8"))
    suma = {"lineas": 0, "importes": 0, "productos": 0, "total": 0, "tickets": 0}
    for foto, texto in sorted(textos.items()):
        ruta = carpeta / f"{re.sub(r'_[123]$', '', Path(foto).stem)}.verdad.json"
        if not ruta.exists():
            continue
        r = medir(texto, json.loads(ruta.read_text(encoding="utf-8")))
        print(f"{foto:32} importes {r['importes']}/{r['lineas']}  productos {r['productos']}/{r['lineas']}  total {'si' if r['total'] else 'NO'}")
        for clave in ("lineas", "importes", "productos", "total"):
            suma[clave] += r[clave]
        suma["tickets"] += 1
    if not suma["lineas"]:
        sys.exit("No hay tickets con respuesta verificada en ocr.json.")
    print(f"\n{suma['tickets']} tickets: importes {suma['importes'] / suma['lineas']:.0%}, "
          f"productos {suma['productos'] / suma['lineas']:.0%}, total {suma['total']}/{suma['tickets']}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
