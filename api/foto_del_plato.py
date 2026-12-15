"""
Anotar un plato con una foto (openspec foto-del-plato).

Un solo pedido a Gemini. La foto no se guarda: llega en memoria, se manda y se
descarta. El modelo elige las partes del plato de un catalogo cerrado (cortes,
frutas y verduras y platos de Changuito) y estima los gramos. Para lo que esta
en el catalogo, los valores nutricionales salen de nuestras bases con la clave.
Para lo que NO esta, el modelo estima los valores cada 100 g (por100): se
devuelven aparte como "estimado" y la pagina los marca como estimados por la IA,
editables; solo pasan si cierran (nutricion.tabla_valida). La respuesta se arma
solo con los campos de limpiar_plato, asi que cualquier otro texto que el modelo
transcriba nunca sale.
"""


from tickets import _numero, _texto, _texto_json, _tipo_de_imagen
from modelos import MODELO_GEMINI
import nutricion
import nutricion_cortes
import nutricion_frescos

MODELO_PLATOS = MODELO_GEMINI
MINIMO_GRAMOS = 5
MAXIMO_GRAMOS = 1000
MAXIMO_PARTES = 8
MAXIMO_NOMBRE = 60
CONFIANZAS = ("alta", "media", "baja")

PROMPT_LEER = """Esta es la foto de un plato de comida. Identifica cada parte del plato (por ejemplo la milanesa y el pure) y estima los gramos de cada una tal como se ve en la foto.
Devolve SOLO un JSON con estas claves:
{
  "hay_comida": true si la foto muestra comida, false si no,
  "partes": [
    {
      "clave": la clave del catalogo que mas se parece, o null si ninguna se parece,
      "nombre": como llamarias a la parte en castellano rioplatense (obligatorio si clave es null),
      "por100": SOLO si clave es null: {"kcal", "proteinas", "hidratos", "grasas"} estimados cada 100 g de esa comida tal como esta en el plato, con numeros realistas (si no podes estimarlos, null),
      "estado": "crudo" o "cocido",
      "gramos": gramos estimados de esa parte en el plato (numero entero),
      "confianza": "alta", "media" o "baja"
    }
  ]
}
Reglas:
- Usa SOLO claves de este catalogo, escritas igual. Si una parte no esta, clave null y su nombre.
- Maximo 8 partes. Si una parte no esta en el catalogo (una salsa, un plato regional, una comida rara), ponela igual con clave null, su nombre y su por100: es mejor registrar algo cercano que dejar la parte afuera.
- Si la clave es del catalogo, NO escribas por100.
- Los gramos son del alimento tal como esta en el plato (cocido si esta cocido).
- NO transcribas texto de la foto.
- Si la foto no muestra comida, "hay_comida": false y "partes": [].

Catalogo (clave: nombre):
"""


def catalogo() -> list[dict]:
    """Los alimentos que el modelo puede nombrar. La clave lleva el tipo para que
    no choquen ("corte:", "fresco:", "plato:"); estados dice si hay crudo y cocido."""
    items = []
    for corte in nutricion_cortes.DATOS["cortes"]:
        estados = ["crudo", "cocido"] if "cocido" in corte else ["crudo"]
        items.append({"clave": f"corte:{corte['clave']}", "nombre": corte["nombre"], "estados": estados})
    for alimento in nutricion_frescos.DATOS["alimentos"]:
        estados = ["crudo", "cocido"] if "cocido" in alimento else ["crudo"]
        items.append({"clave": f"fresco:{alimento['clave']}", "nombre": alimento["nombre"], "estados": estados})
    for plato in nutricion_frescos.PLATOS["alimentos"]:
        items.append({"clave": f"plato:{plato['clave']}", "nombre": plato["nombre"], "estados": []})
    return items


def armar_prompt(items: list[dict]) -> str:
    return PROMPT_LEER + "\n".join(f"{i['clave']}: {i['nombre']}" for i in items)


CAMPOS_ESTIMADOS = ("kcal", "proteinas", "hidratos", "grasas")
MAXIMO_KCAL_CADA_100 = 900.0   # la grasa pura tiene 900


def limpiar_estimado(crudo) -> dict | None:
    """Los valores cada 100 g que estimo el modelo para una parte que no esta en
    el catalogo. None si faltan, no son numeros o no cierran."""
    if not isinstance(crudo, dict):
        return None
    tabla = {}
    for campo in CAMPOS_ESTIMADOS:
        numero = _numero(crudo.get(campo))
        if numero is None or not 0 <= numero <= (MAXIMO_KCAL_CADA_100 if campo == "kcal" else 100):
            return None
        tabla[campo] = round(numero, 1)
    return tabla if nutricion.tabla_valida(tabla) else None


def limpiar_plato(crudo, items: list[dict]) -> dict:
    """Arma la respuesta con campos conocidos. Una clave que no esta en el
    catalogo pasa a parte con clave None y el nombre que dio el modelo: con sus
    valores estimados ("estimado") si cierran, y "sin valores" si no. Sin nombre,
    se descarta. Gramos entre 5 y 1.000; hasta 8 partes."""
    if not isinstance(crudo, dict) or crudo.get("hay_comida") is False:
        return {"hay_comida": False, "partes": []}
    crudas = crudo.get("partes")
    if not isinstance(crudas, list):
        return {"hay_comida": False, "partes": []}

    por_clave = {i["clave"]: i for i in items}
    partes = []
    for parte in crudas:
        if not isinstance(parte, dict):
            continue
        gramos = _numero(parte.get("gramos"))
        if gramos is None or gramos <= 0:
            continue
        gramos = int(round(min(max(gramos, MINIMO_GRAMOS), MAXIMO_GRAMOS)))
        clave = parte.get("clave") if isinstance(parte.get("clave"), str) else None
        item = por_clave.get(clave)
        nombre = item["nombre"] if item else _texto(parte.get("nombre"), MAXIMO_NOMBRE)
        if not nombre:
            continue
        estado = parte.get("estado") if item and parte.get("estado") in item["estados"] else None
        if item and estado is None and item["estados"]:
            estado = "crudo"
        confianza = parte.get("confianza") if parte.get("confianza") in CONFIANZAS else "baja"
        nueva = {
            "clave": clave if item else None,
            "nombre": nombre,
            "estado": estado,
            "gramos": gramos,
            "confianza": confianza,
        }
        if not item:
            estimado = limpiar_estimado(parte.get("por100"))
            if estimado:
                nueva["estimado"] = estimado
                # Lo que la IA estima sin catalogo nunca es "alta".
                nueva["confianza"] = "baja" if confianza == "baja" else "media"
        partes.append(nueva)
        if len(partes) == MAXIMO_PARTES:
            break
    return {"hay_comida": bool(partes), "partes": partes}


def leer_con_gemini(cliente, foto: bytes, items: list[dict]) -> dict:
    """Devuelve el JSON crudo del modelo (se limpia con limpiar_plato)."""
    from google.genai import types

    respuesta = cliente.models.generate_content(
        model=MODELO_PLATOS,
        contents=[types.Part.from_bytes(data=foto, mime_type=_tipo_de_imagen(foto)), armar_prompt(items)],
        config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.0),
    )
    return _texto_json(respuesta)
