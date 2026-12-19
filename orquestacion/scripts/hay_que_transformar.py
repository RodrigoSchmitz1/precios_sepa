"""
Decide si la corrida programada de dbt tiene algo que hacer hoy.

POR QUE EXISTE (2026-09-26). La corrida diaria gasta ~12 GiB de cuota aunque
no haya entrado nada: fechas_a_calcular siempre rehace la ultima fecha para que
ningun mart quede vacio, asi que un dia sin datos nuevos rearma los mismos marts
con el mismo resultado. El 26-09 el portal de SEPA no respondio, la ingesta no
cargo nada y la corrida habria quemado 12 GiB de los ~180 que le quedaban al
mes gratuito para escribir exactamente lo que ya estaba.

LA REGLA. Hay que transformar si pasa cualquiera de estas tres cosas:

  1. Hay fechas en el crudo que todavia no estan en los historicos. Cubre los
     datos nuevos y tambien una corrida que murio a mitad o que proceso solo
     algunas fechas (ver maximo_fechas_por_corrida): lo que no llego a los
     historicos sigue pendiente y la corrida siguiente lo retoma.
  2. El codigo de dbt de main (modelos, seeds, macros, la categorizacion)
     difiere del que aplico el ultimo dbt run exitoso. Un cambio de
     metodologia tiene que llegar a los marts aunque no haya datos nuevos.
  3. La corrida la disparo una persona a mano (workflow_dispatch sin origen):
     quien la dispara quiere que corra.
  4. SEPA mayoristas (o las tiendas online, si estan prendidas en dbt) se
     cargo para una fecha DESPUES de que stg_productos la procesara. Es la
     misma regla que fuente_extra en la macro fechas_a_calcular.

LO QUE DISPARA LA INGESTA NO ES MANUAL (2026-12-19). disparar_pipeline.py manda
origen=ingesta y esa corrida sigue la regla como la programada. Antes contaba
como manual y corria siempre el DAG entero (~12 GiB): el 18-12 la programada
(demorada por GitHub) ya habia procesado el 16, 17 y 18 cuando llego el disparo
de la ingesta, que repitio todo y agoto la cuota; y la ingesta tambien dispara
cuando solo carga tiendas online, que dbt hoy ni lee. Las dos fallas mandaron
mail sin que faltara ningun dato. Con la regla 4 el disparo por mayoristas
tardios sigue corriendo.

POR QUE FECHAS Y NO HORAS DE MODIFICACION (2026-10-08). La primera version
corria si alguna tabla de la ingesta se habia modificado despues que el modelo
mas viejo. Pero la ingesta modifica el crudo aunque no cargue nada: ajusta su
retencion, y eso cambia la hora de modificacion de la tabla. Del 4 al 7 de
octubre SEPA no publico, la corrida corrio igual todos los dias, y el 7 rearmo
la canasta y Mas barato sin filas. Comparar fechas presentes contra fechas
procesadas mide lo que importa.

EL CODIGO SE COMPARA POR COMMIT APLICADO, NO POR FECHA (2026-11-29). Antes la
regla 2 buscaba commits con fecha posterior al ultimo rebuild. Pero la fecha de
un commit es cuando se escribio, no cuando llego a main. El 27-11, ef2d7a1 se
commiteo a las 12:29 UTC en una rama, una corrida manual rearmo los modelos a
las 12:35 con el codigo viejo, el commit llego a main despues por fast-forward
y la programada de las 20:14 lo salteo: lo vio "anterior" al rebuild. Ahora,
despues de cada dbt run exitoso, registrar_commit_aplicado.py guarda el SHA en
la etiqueta commit_aplicado del dataset dbt_precios, y aca se compara el
contenido de RUTAS_DE_CODIGO entre ese commit y HEAD (git diff, no git log:
asi un revert al codigo aplicado no corre, y una corrida manual desde otra rama
no confunde). Sin etiqueta, o con un commit que ya no esta en la historia,
corre: ante la duda, el error barato.

Todo sale de metadata (lista de particiones, tables.get y la etiqueta del
dataset), que no consume cuota.

EL AVISO DE ATRASO NO SE PIERDE. Antes, un dia sin datos hacia fallar el test
crudo_al_dia y GitHub mandaba el mail. Si la corrida se saltea, ese test no
corre; por eso este script repite el mismo chequeo (la ultima fecha del crudo
contra hoy en Argentina, con el mismo umbral) y termina en error cuando saltea
con el crudo atrasado.

    python hay_que_transformar.py            # imprime la decision
    GITHUB_OUTPUT=... python hay_que_transformar.py   # ademas la deja al workflow
"""

import os
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from google.cloud import bigquery
from google.cloud.exceptions import NotFound

PROYECTO = "proyecto-precios-504221"
RAIZ = Path(__file__).resolve().parents[2]
CRUDO = f"{PROYECTO}.sepa.productos"

# El mismo umbral que tests/crudo_al_dia.sql: en regimen el atraso es 1 dia, 2
# puede ser el portal demorado y con 3 el crudo ya esta por quedar vacio.
ATRASO_MAXIMO_DIAS = 2

# Donde queda cada fecha una vez procesada. Los mismos que mira la
# ingesta: cada uno arranco en una fecha distinta, asi que se usa la union.
# Contra este modelo compara fuente_extra en fechas_a_calcular (stg_productos).
DESTINO_DE_EXTRAS = f"{PROYECTO}.dbt_precios.stg_productos"

# Crudos extra y la variable de dbt_project.yml que los prende.
EXTRAS = {
    f"{PROYECTO}.sepa.productos_mayoristas": "mayoristas_activos",
    f"{PROYECTO}.sepa.productos_tiendas_online": "tiendas_online_activas",
}

HISTORICOS = [
    f"{PROYECTO}.dbt_precios.historico_quien_gana",
    f"{PROYECTO}.dbt_precios.historico_precios_cadena_categoria",
]

# Lo que, si cambia en git, cambia lo que calcula dbt.
RUTAS_DE_CODIGO = ["models", "seeds", "macros", "dbt_project.yml", "packages.yml",
                   "orquestacion/scripts/categorizar.py"]

# Donde queda el commit que aplico el ultimo dbt run exitoso (lo escribe
# registrar_commit_aplicado.py). Una etiqueta del dataset: leerla y escribirla
# es metadata, y un CREATE OR REPLACE de dbt no la borra como a la de una tabla.
DATASET = f"{PROYECTO}.dbt_precios"
ETIQUETA_COMMIT = "commit_aplicado"
SHA_VALIDO = re.compile(r"^[0-9a-f]{40}$")


def decidir(pendientes, modelos_modificados, hay_commits, manual, extras_nuevos=frozenset()):
    """Devuelve (correr, motivo). Separada de BigQuery y de git para probarla.

    pendientes: fechas que estan en el crudo y no en los historicos.
    extras_nuevos: fechas con mayoristas (o tiendas online) cargados despues
    de que stg_productos las procesara.
    """
    if manual:
        return True, "corrida manual"
    if not modelos_modificados:
        return True, "no hay modelos armados todavia"
    if pendientes:
        return True, "fechas sin procesar: " + ", ".join(f.isoformat() for f in sorted(pendientes))
    if extras_nuevos:
        return True, ("mayoristas o tiendas online cargados despues de procesar: "
                      + ", ".join(f.isoformat() for f in sorted(extras_nuevos)))
    if hay_commits:
        return True, "hay cambios de codigo de dbt sin aplicar"
    return False, "no hay fechas nuevas en el crudo ni cambios de codigo"


def es_manual(evento, origen):
    """Solo una persona dispara a mano. La programada y lo que dispara la
    ingesta (origen=ingesta) siguen la regla."""
    return evento != "schedule" and origen != "ingesta"


def extras_activos(texto_dbt_project):
    """Los crudos extra que dbt lee hoy, segun las variables de dbt_project.yml.

    Una variable que no se encuentra cuenta como prendida: ante la duda, corre.
    """
    activos = []
    for tabla, variable in EXTRAS.items():
        valor = re.search(rf"^\s*{variable}:\s*(\w+)", texto_dbt_project, re.MULTILINE)
        if valor is None or valor.group(1).lower() != "false":
            activos.append(tabla)
    return activos


def fechas_con_extra_nuevo(destino, extras):
    """Fechas cuyo crudo extra se escribio despues que su particion del destino.

    destino: {fecha: modificada} de stg_productos. extras: lista de
    {fecha: modificada}, uno por crudo extra. Solo cuentan las fechas que el
    destino ya tiene: las otras son pendientes de minoristas y ya corren, y una
    fecha de mayoristas sola no arma un dia (igual que fechas_a_calcular).
    """
    nuevas = set()
    for particiones in extras:
        for fecha, modificada in particiones.items():
            if fecha in destino and modificada > destino[fecha]:
                nuevas.add(fecha)
    return nuevas


def modificacion_por_fecha(cliente, tabla, fechas):
    """{fecha: modificada} de las particiones pedidas que existen. Es tables.get
    con decorador de particion: metadata, no consume cuota."""
    resultado = {}
    for fecha in fechas:
        try:
            t = cliente.get_table(f"{tabla}${fecha:%Y%m%d}")
        except NotFound:
            continue
        if t.num_rows:
            resultado[fecha] = t.modified
    return resultado


def extras_nuevos(cliente, raiz=RAIZ):
    """Fechas del crudo con mayoristas o tiendas online sin procesar."""
    texto = (raiz / "dbt_project.yml").read_text(encoding="utf-8")
    fechas = fechas_con_particion(cliente, CRUDO)
    destino = modificacion_por_fecha(cliente, DESTINO_DE_EXTRAS, fechas)
    extras = [modificacion_por_fecha(cliente, tabla, set(destino) & fechas_con_particion(cliente, tabla))
              for tabla in extras_activos(texto)]
    return fechas_con_extra_nuevo(destino, extras)


def fechas_con_particion(cliente, tabla):
    try:
        particiones = cliente.list_partitions(tabla)
    except NotFound:
        return set()
    return {datetime.strptime(p, "%Y%m%d").date() for p in particiones if p.isdigit()}


def fechas_pendientes(cliente):
    procesadas = set()
    for tabla in HISTORICOS:
        procesadas |= fechas_con_particion(cliente, tabla)
    return fechas_con_particion(cliente, CRUDO) - procesadas


def dias_de_atraso(ultima_fecha, hoy):
    """Dias entre la ultima fecha del crudo y hoy. Sin fechas, infinito."""
    return float("inf") if ultima_fecha is None else (hoy - ultima_fecha).days


def ultima_fecha_del_crudo(cliente):
    particiones = [p for p in cliente.list_partitions(CRUDO) if p.isdigit()]
    return datetime.strptime(max(particiones), "%Y%m%d").date() if particiones else None


def nombres_de_modelos():
    """Los modelos del repo: asi una tabla huerfana de un modelo borrado no
    queda para siempre como 'la mas vieja' y fuerza todas las corridas."""
    return {p.stem for p in (RAIZ / "models").rglob("*.sql")}


def modificaciones(cliente, tablas):
    fechas = {}
    for tabla in tablas:
        try:
            t = cliente.get_table(tabla)
        except NotFound:
            continue
        if t.table_type == "TABLE":  # las vistas no guardan cuando se rearmaron
            fechas[t.table_id] = t.modified
    return fechas


def commit_aplicado(cliente):
    """El SHA que aplico el ultimo dbt run exitoso, o None si no hay registro."""
    try:
        return cliente.get_dataset(DATASET).labels.get(ETIQUETA_COMMIT)
    except NotFound:
        return None


def hay_cambios_desde(sha, raiz=RAIZ):
    """True si el codigo de dbt de HEAD difiere del de sha.

    Compara contenido (git diff), no historia: un revert al codigo aplicado da
    False. Sin sha, con uno mal formado o que git no conoce (un rebase lo
    borro), da True: ante la duda, corre.
    """
    if not sha or not SHA_VALIDO.match(sha):
        return True
    resultado = subprocess.run(
        ["git", "diff", "--quiet", sha, "HEAD", "--", *RUTAS_DE_CODIGO],
        cwd=raiz, capture_output=True, text=True,
    )
    # 0: sin diferencias. 1: hay diferencias. Otro (128): git no pudo comparar.
    return resultado.returncode != 0


def main():
    manual = es_manual(os.environ.get("GITHUB_EVENT_NAME", "schedule"), os.environ.get("ORIGEN", ""))
    cliente = bigquery.Client.from_service_account_json(
        os.path.join(os.path.dirname(os.path.abspath(__file__)), "credenciales.json"))

    pendientes = fechas_pendientes(cliente)
    modelos = modificaciones(cliente, [f"{PROYECTO}.dbt_precios.{n}" for n in nombres_de_modelos()])
    aplicado = commit_aplicado(cliente)
    print(f"Commit aplicado por el ultimo dbt run: {aplicado or 'sin registro'}")
    commits = bool(modelos) and hay_cambios_desde(aplicado)

    extras = set() if manual else extras_nuevos(cliente)
    correr, motivo = decidir(pendientes, modelos, commits, manual, extras)
    print(f"{'Correr' if correr else 'Saltear'}: {motivo}")

    if "GITHUB_OUTPUT" in os.environ:
        with open(os.environ["GITHUB_OUTPUT"], "a") as salida:
            salida.write(f"correr={'true' if correr else 'false'}\n")

    # Si corre, el test crudo_al_dia se encarga del aviso.
    if not correr:
        hoy = datetime.now(ZoneInfo("America/Argentina/Buenos_Aires")).date()
        ultima = ultima_fecha_del_crudo(cliente)
        atraso = dias_de_atraso(ultima, hoy)
        if atraso > ATRASO_MAXIMO_DIAS:
            print(f"ERROR: la ultima fecha del crudo es {ultima}, {atraso} dias atras. "
                  "La ingesta local no esta cargando: revisar el log de la tarea programada.")
            return 1
        print(f"Crudo al dia: ultima fecha {ultima} ({atraso} dias).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
