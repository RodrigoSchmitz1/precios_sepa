"""
Vigilante de las paginas de promos bancarias (openspec vigilar-promos-bancarias).

Una vez por dia abre cada pagina fuente con un navegador sin ventana, guarda una
huella del contenido de las promos y avisa si cambio desde la ultima revision, si
no se pudo leer dos dias seguidos o si hay promos cargadas que vencen.

No escribe en api/datos/promos_bancarias.json (lo lee para mirar vencimientos),
no hace commits y no despliega. Lo unico que publica son las FECHAS en que cada
fuente se confirmo igual, para que la app muestre la revision al dia. Una fuente
empieza a confirmarse sola despues de que una persona la marco una vez.

    python vigilar_promos.py                     chequear todo
    python vigilar_promos.py --revisado coto     ya mire esa pagina (o "jumbo", o "todas")
    python vigilar_promos.py --pendientes        que falta mirar a mano hoy
    python vigilar_promos.py --simular-cambio carrefour-hyper   probar el aviso
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import traceback
from collections import Counter
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

RAIZ = Path(__file__).resolve().parents[2]
ARCHIVO_PROMOS = RAIZ / "api" / "datos" / "promos_bancarias.json"
CARPETA_ESTADO = RAIZ / "orquestacion" / "estado"
CARPETA_LOGS = Path(__file__).resolve().parent / "logs"
CREDENCIALES = RAIZ / "orquestacion" / "credenciales.json"

LIMITE_SEGUNDOS = 60
DIAS_DE_AVISO_DE_VENCIMIENTO = 3
DIAS_DE_FALLO_PARA_AVISAR = 2

_CARREFOUR = "https://www.carrefour.com.ar/descuentos-bancarios?formato={}"
_JUMBO = "https://www.jumbo.com.ar/descuentos-del-dia?type=por-dia&day={}"

# Las URLs salen de docs/promos-bancarias.md. "selector" es el contenedor de las
# promos (se juntan todos los que coincidan). "ruido" son regex de lo que cambia
# en cada visita sin cambiar la promo (contadores).
_RUIDO_COMUN = (r"\b\d{1,2}:\d{2}:\d{2}\b", r"quedan? \d+ (?:horas?|minutos?|segundos?)")


def _pagina(id_, url, selector, ruido=(), a_mano=False):
    """a_mano: el vigilante no la abre; la mira una persona en la carga del mes."""
    return {"id": id_, "url": url, "selector": selector, "ruido": _RUIDO_COMUN + tuple(ruido), "a_mano": a_mano}


PAGINAS = (
    [
        _pagina(f"carrefour-{f}", _CARREFOUR.format(f), '[class*="bank-promotions"][class*="x-cardBox"]')
        for f in ("hyper", "market", "express", "maxi")
    ]
    + [
        _pagina(f"jumbo-{d}", _JUMBO.format(d), ".vtex-render__container-id-discounts-financing")
        for d in range(7)
    ]
    + [
        # Coto no deja entrar a un navegador automatico (13-12-2026) y el
        # 20-12 tampoco abria a mano. No se esquiva ni se intenta.
        _pagina("coto", "https://www.coto.com.ar/descuentos", None, a_mano=True),
        _pagina(
            "dia",
            "https://diaonline.supermercadosdia.com.ar/medios-de-pago-y-promociones",
            '[class*="payment_promotions__cards_container"]',
        ),
    ]
)


def hoy_en_argentina() -> date:
    return datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).date()


# ---------------------------------------------------------------------------
# Huella
# ---------------------------------------------------------------------------
def normalizar(texto: str, ruido=()) -> list[str]:
    """Las frases del texto en minuscula, sin contadores, espacios colapsados y
    ordenadas, para que no importe el orden de las tarjetas."""
    texto = texto.lower()
    for patron in ruido:
        texto = re.sub(patron, " ", texto)
    frases = []
    # Se corta tambien por frase: los legales son un solo renglon enorme y el
    # diff seria ilegible. "$ 15.000" no se corta: el punto no lleva espacio.
    for renglon in re.split(r"\n|(?<=\.)\s+", texto):
        renglon = " ".join(renglon.split())
        if renglon:
            frases.append(renglon)
    return sorted(frases)


def huella(lineas: list[str], imagenes: list[str]) -> str:
    contenido = json.dumps([lineas, sorted(imagenes)], ensure_ascii=False)
    return hashlib.sha256(contenido.encode("utf-8")).hexdigest()


def foto(pagina: dict, texto: str, imagenes: list[str]) -> dict:
    lineas = normalizar(texto, pagina["ruido"])
    imagenes = sorted(i for i in imagenes if i and not i.startswith("data:"))
    return {"huella": huella(lineas, imagenes), "lineas": lineas, "imagenes": imagenes}


# ---------------------------------------------------------------------------
# Lectura con navegador
# ---------------------------------------------------------------------------
_JS_LEER = """(selector) => {
  const todos = [...document.querySelectorAll(selector)];
  const afuera = todos.filter((e) => !todos.some((o) => o !== e && o.contains(e)));
  return {
    texto: afuera.map((e) => e.innerText).join("\\n"),
    imagenes: afuera.flatMap((e) => [...e.querySelectorAll("img")].map((i) => i.getAttribute("src") || "")),
  };
}"""


def leer_pagina(navegador, pagina: dict) -> dict:
    """La foto de la pagina. Lanza una excepcion si no carga o no muestra promos
    dentro del limite."""
    fin = time.monotonic() + LIMITE_SEGUNDOS

    def quedan_ms():
        return max(1, int((fin - time.monotonic()) * 1000))

    tab = navegador.new_page(viewport={"width": 1366, "height": 900})
    try:
        tab.goto(pagina["url"], timeout=quedan_ms(), wait_until="domcontentloaded")
        try:
            tab.wait_for_selector(pagina["selector"], timeout=quedan_ms(), state="attached")
        except Exception:
            raise ValueError(f"las promos no aparecieron en {LIMITE_SEGUNDOS} s")
        # Las promos van apareciendo de a poco: se espera a que dejen de cambiar.
        anterior, iguales = None, 0
        while iguales < 3:
            if time.monotonic() >= fin:
                raise TimeoutError(f"las promos seguian cambiando a los {LIMITE_SEGUNDOS} s")
            tab.mouse.wheel(0, 2500)  # las imagenes se cargan al verse
            tab.wait_for_timeout(1500)
            actual = tab.evaluate(_JS_LEER, pagina["selector"])
            iguales = iguales + 1 if actual == anterior else 0
            anterior = actual
        if "%" not in anterior["texto"] and not anterior["imagenes"]:
            raise ValueError("la pagina no muestra promos")
        return foto(pagina, anterior["texto"], anterior["imagenes"])
    finally:
        tab.close()


def leer_todas(paginas: list[dict]) -> dict:
    """id -> foto, o el texto del error."""
    from playwright.sync_api import sync_playwright  # solo hace falta para leer

    resultados = {}
    with sync_playwright() as p:
        navegador = p.chromium.launch()
        try:
            for pagina in paginas:
                try:
                    resultados[pagina["id"]] = leer_pagina(navegador, pagina)
                except Exception as error:
                    resultados[pagina["id"]] = (str(error).splitlines() or [type(error).__name__])[0]
                leida = "ok" if isinstance(resultados[pagina["id"]], dict) else "no se pudo leer"
                print(f"{pagina['id']}: {leida}", flush=True)
        finally:
            navegador.close()
    return resultados


# ---------------------------------------------------------------------------
# Estado y vencimientos
# ---------------------------------------------------------------------------
def actualizar(estado: dict, resultados: dict, hoy: date) -> None:
    """Anota lo visto hoy. No toca la referencia (eso lo hace --revisado)."""
    paginas = estado.setdefault("paginas", {})
    for id_, resultado in resultados.items():
        p = paginas.setdefault(id_, {})
        if isinstance(resultado, dict):
            p.update(vista=resultado, fallos=0, error=None, ultimo_fallo=None)
        else:
            # Dos corridas el mismo dia cuentan como un solo dia de fallo.
            if p.get("ultimo_fallo") != hoy.isoformat():
                ayer = (hoy - timedelta(days=1)).isoformat()
                p["fallos"] = p.get("fallos", 0) + 1 if p.get("ultimo_fallo") == ayer else 1
            p.update(vista=None, error=resultado, ultimo_fallo=hoy.isoformat())


def situacion(p: dict) -> str:
    if not p.get("vista"):
        return "no se pudo leer"
    if not p.get("referencia"):
        return "sin referencia"
    return "sin cambios" if p["vista"]["huella"] == p["referencia"]["huella"] else "cambió"


def diferencias(antes: dict, ahora: dict) -> list[str]:
    viejas, nuevas = Counter(antes["lineas"]), Counter(ahora["lineas"])
    salida = [f"- {linea}" for linea in sorted((viejas - nuevas).elements())]
    salida += [f"+ {linea}" for linea in sorted((nuevas - viejas).elements())]
    viejas, nuevas = Counter(antes["imagenes"]), Counter(ahora["imagenes"])
    salida += [f"- imagen {url}" for url in sorted((viejas - nuevas).elements())]
    salida += [f"+ imagen {url}" for url in sorted((nuevas - viejas).elements())]
    return salida


def marcar_revisado(estado: dict, cual: str, hoy: date) -> tuple[list[str], list[str]]:
    """Lo confirma una persona: lo visto pasa a referencia y la fuente queda
    confirmada hoy. Una pagina que no se pudo leer solo se marca nombrandola (se
    miro a mano). Devuelve (marcadas, sin poder marcar)."""
    ids = [p["id"] for p in PAGINAS if cual in ("todas", p["id"], p["id"].split("-")[0])]
    if not ids:
        raise SystemExit(f"No conozco la pagina '{cual}'. Son: {', '.join(p['id'] for p in PAGINAS)} o todas.")
    marcadas, sin_vista = [], []
    for id_ in ids:
        p = estado.setdefault("paginas", {}).setdefault(id_, {})
        if p.get("vista"):
            p["referencia"] = {**p["vista"], "fecha": hoy.isoformat()}
        elif cual != id_:
            sin_vista.append(id_)
            continue
        p.update(por_persona=True, confirmada=hoy.isoformat())
        marcadas.append(id_)
    return marcadas, sin_vista


def confirmar_sin_cambios(estado: dict, hoy: date) -> None:
    for p in estado.get("paginas", {}).values():
        if p.get("por_persona") and situacion(p) == "sin cambios":
            p["confirmada"] = hoy.isoformat()


def fechas_confirmadas(estado: dict) -> dict:
    """{url de la fuente: fecha}, lo que lee la API."""
    paginas = estado.get("paginas", {})
    return {
        pagina["url"]: paginas[pagina["id"]]["confirmada"]
        for pagina in PAGINAS
        if paginas.get(pagina["id"], {}).get("confirmada")
    }


def publicar(estado: dict) -> str | None:
    """Sube las fechas confirmadas a Firestore. Devuelve el error, si lo hubo."""
    fechas = fechas_confirmadas(estado)
    if not fechas:
        return None
    try:
        from google.cloud import firestore

        cliente = firestore.Client.from_service_account_json(str(CREDENCIALES))
        cliente.collection("estado").document("promos_confirmadas").set({"fuentes": fechas}, timeout=30)
    except Exception as error:
        return (str(error).splitlines() or [type(error).__name__])[0]
    return None


def pendientes(estado: dict, hoy: date) -> str:
    """Lo que hoy necesita a una persona, en texto."""
    renglones = []
    for pagina in PAGINAS:
        p = estado.get("paginas", {}).get(pagina["id"], {})
        if p.get("confirmada") == hoy.isoformat():
            continue
        if pagina["a_mano"]:
            # No molesta todos los dias: solo si este mes nadie la miro.
            if p.get("confirmada", "")[:7] != hoy.isoformat()[:7]:
                renglones.append(f"- {pagina['id']}: se mira a mano, falta este mes · {pagina['url']}")
            continue
        como = situacion(p)
        if como == "sin cambios" and p.get("por_persona"):
            continue
        motivo = {"sin cambios": "nunca la confirmaste", "sin referencia": "nunca la confirmaste"}.get(como, como)
        renglones.append(f"- {pagina['id']}: {motivo} · {pagina['url']}")
        if como == "cambió":
            renglones += [f"    {linea[:300]}" for linea in diferencias(p["referencia"], p["vista"])[:30]]
    aviso = "" if estado.get("chequeado") == hoy.isoformat() else "OJO: el vigilante todavia no corrio hoy.\n"
    return aviso + ("\n".join(renglones) or "Nada para revisar a mano.")


def vencimientos(promos: list[dict], hoy: date) -> list[str]:
    avisos = []
    por_fecha = Counter(p["vigente_hasta"] for p in promos)
    vencidas = sum(n for f, n in por_fecha.items() if date.fromisoformat(f) < hoy)
    if vencidas:
        avisos.append(f"{vencidas} promos ya vencieron")
    por_vencer = False
    for fecha, n in sorted(por_fecha.items()):
        faltan = (date.fromisoformat(fecha) - hoy).days
        if 0 <= faltan <= DIAS_DE_AVISO_DE_VENCIMIENTO:
            por_vencer = True
            cuando = "hoy" if faltan == 0 else "mañana" if faltan == 1 else f"en {faltan} días"
            avisos.append(f"{n} promos vencen {cuando}")
    if hoy.day == 1:
        avisos.append("hoy toca la carga del mes")
    elif por_vencer:
        proximo = (hoy.replace(day=1) + timedelta(days=32)).replace(day=1)
        avisos.append(f"el {proximo:%d-%m} toca la carga del mes")
    return avisos


def armar_informe(estado: dict, avisos_de_vencimiento: list[str], hoy: date) -> tuple[str, str | None]:
    """El informe en Markdown y el titulo del aviso (None si no hay que avisar)."""
    grupos: dict[str, list[str]] = {}
    detalle = []
    cambiaron = fallan = nuevas = 0
    for pagina in PAGINAS:
        p = estado.get("paginas", {}).get(pagina["id"])
        if p is None:
            continue
        como = "a mano" if pagina["a_mano"] else situacion(p)
        renglon = f"- [{pagina['id']}]({pagina['url']})"
        if como == "a mano":
            renglon += f" · última mirada: {p.get('confirmada', 'nunca')}"
        elif como == "no se pudo leer":
            renglon += f" · {p.get('fallos', 1)} día(s) seguidos · {p.get('error')}"
            if p.get("fallos", 0) >= DIAS_DE_FALLO_PARA_AVISAR:
                fallan += 1
        elif como == "cambió":
            cambiaron += 1
            cambios = diferencias(p["referencia"], p["vista"])
            detalle += [f"### {pagina['id']} (revisada el {p['referencia']['fecha']})", "", "```diff", *cambios, "```", ""]
        elif como == "sin referencia":
            nuevas += 1
        grupos.setdefault(como, []).append(renglon)

    lineas = [f"# Promos bancarias, {hoy:%d-%m-%Y}", ""]
    for como in ("cambió", "no se pudo leer", "sin referencia", "sin cambios", "a mano"):
        if como in grupos:
            lineas += [f"## {como[0].upper()}{como[1:]}", "", *grupos[como], ""]
    lineas += ["## Vencimientos", ""]
    lineas += [f"- {a}" for a in avisos_de_vencimiento] or ["- ninguna vence en los próximos 3 días"]
    lineas.append("")
    if detalle:
        lineas += ["## Qué cambió", "", *detalle]
    if cambiaron or nuevas:
        lineas += ["Después de revisar: `python vigilar_promos.py --revisado <pagina|todas>`", ""]

    partes = []
    if cambiaron:
        partes.append(f"{cambiaron} cambiaron")
    if fallan:
        partes.append(f"{fallan} no se pueden leer")
    if nuevas:
        partes.append(f"{nuevas} sin referencia")
    partes += avisos_de_vencimiento
    return "\n".join(lineas), (", ".join(partes) if partes else None)


# ---------------------------------------------------------------------------
# Disco y aviso
# ---------------------------------------------------------------------------
def leer_estado(ruta: Path) -> dict:
    if not ruta.exists():
        return {"paginas": {}}
    return json.loads(ruta.read_text(encoding="utf-8"))


def guardar_estado(ruta: Path, estado: dict) -> None:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    temporal = ruta.with_suffix(".tmp")
    temporal.write_text(json.dumps(estado, ensure_ascii=False, indent=1), encoding="utf-8")
    temporal.replace(ruta)


# El texto viaja por variables de entorno, no dentro del script.
_PS_AVISO = r"""
$ErrorActionPreference = "Stop"
[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
$xml = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)
$textos = $xml.GetElementsByTagName("text")
$textos.Item(0).AppendChild($xml.CreateTextNode($env:AVISO_TITULO)) | Out-Null
$textos.Item(1).AppendChild($xml.CreateTextNode($env:AVISO_CUERPO)) | Out-Null
$app = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($app).Show([Windows.UI.Notifications.ToastNotification]::new($xml))
"""


def notificar(titulo: str, cuerpo: str) -> bool:
    try:
        subprocess.run(
            ["powershell.exe", "-NoProfile", "-NonInteractive", "-Command", _PS_AVISO],
            env={**os.environ, "AVISO_TITULO": titulo, "AVISO_CUERPO": cuerpo},
            check=True,
            timeout=30,
            capture_output=True,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),  # sin ventana que parpadee
        )
        return True
    except (OSError, subprocess.SubprocessError) as error:
        print(f"No se pudo mostrar la notificacion: {error}")
        return False


def anotar_en_log(mensaje: str, hoy: date) -> None:
    try:
        CARPETA_LOGS.mkdir(exist_ok=True)
        with open(CARPETA_LOGS / f"ingesta_{hoy.isoformat()}.log", "a", encoding="utf-8") as log:
            log.write(f"vigilancia de promos: {mensaje}\n")
    except OSError as error:  # la ingesta puede tener el archivo tomado
        print(f"No se pudo escribir el log: {error}")


def main(argumentos=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    opciones = parser.add_mutually_exclusive_group()
    opciones.add_argument("--revisado", metavar="PAGINA|todas")
    opciones.add_argument("--simular-cambio", metavar="PAGINA")
    opciones.add_argument("--pendientes", action="store_true")
    args = parser.parse_args(argumentos)

    hoy = hoy_en_argentina()
    ruta_estado = CARPETA_ESTADO / "vigilancia_promos.json"
    estado = leer_estado(ruta_estado)

    if args.pendientes:
        print(pendientes(estado, hoy))
        return 0

    if args.revisado:
        marcadas, sin_vista = marcar_revisado(estado, args.revisado, hoy)
        guardar_estado(ruta_estado, estado)
        error = publicar(estado)
        if error:
            print(f"No se pudo publicar en la app (se reintenta en el proximo chequeo): {error}")
        print(f"Revisadas: {', '.join(marcadas) or 'ninguna'}")
        if sin_vista:
            print(f"Sin lectura para marcar (mirarlas a mano): {', '.join(sin_vista)}")
        return 0

    if args.simular_cambio:
        # Sobre una copia en memoria: no lee paginas ni guarda estado.
        p = estado.get("paginas", {}).get(args.simular_cambio, {})
        if not p.get("referencia"):
            raise SystemExit(f"'{args.simular_cambio}' no tiene referencia: corre antes el chequeo y --revisado.")
        p["vista"] = {**p["referencia"], "huella": "simulada",
                      "lineas": p["referencia"]["lineas"] + ["cambio simulado: tope de $ 1"]}
    else:
        actualizar(estado, leer_todas([p for p in PAGINAS if not p["a_mano"]]), hoy)
        confirmar_sin_cambios(estado, hoy)
        estado["chequeado"] = hoy.isoformat()
        guardar_estado(ruta_estado, estado)

    promos = json.loads(ARCHIVO_PROMOS.read_text(encoding="utf-8")).get("promos", [])
    informe, titulo = armar_informe(estado, vencimientos(promos, hoy), hoy)
    error = None if args.simular_cambio else publicar(estado)
    if error:
        informe += f"\nNo se pudieron publicar las fechas en la app: {error}\n"
        titulo = ", ".join(filter(None, [titulo, "no se publicaron las fechas"]))
    carpeta = CARPETA_ESTADO / "informes_promos"
    carpeta.mkdir(parents=True, exist_ok=True)
    ruta_informe = carpeta / f"{hoy.isoformat()}{'-simulacion' if args.simular_cambio else ''}.md"
    ruta_informe.write_text(informe, encoding="utf-8")
    print(f"Informe: {ruta_informe}")

    if titulo:
        print(f"Aviso: {titulo}")
        notificar("Promos bancarias: revisar", titulo)
    anotar_en_log(titulo or "sin novedades", hoy)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception:
        # La tarea corre con pythonw, sin consola: sin esto una caida no se ve.
        anotar_en_log(f"FALLO\n{traceback.format_exc()}", hoy_en_argentina())
        notificar("Promos bancarias: el vigilante fallo", "Mira el log de hoy en orquestacion/scripts/logs.")
        raise
