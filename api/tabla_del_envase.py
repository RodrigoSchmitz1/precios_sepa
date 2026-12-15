"""
Cargar un producto propio con la foto de la tabla nutricional del envase
(openspec foto-de-la-tabla-nutricional).

Un solo pedido a Gemini. La foto no se guarda: llega en memoria, se manda y se
descarta. La respuesta se arma solo con los campos de este modulo, asi que
cualquier otro texto que el modelo transcriba (fabricante, lote, direccion)
nunca sale (ver limpiar_tabla). No valida que la tabla cierre: eso lo hace el
formulario al guardar, para que la persona vea y corrija el error.
"""

from tickets import _numero, _texto, _texto_json, _tipo_de_imagen
from modelos import MODELO_GEMINI

MODELO_TABLAS = MODELO_GEMINI
MAXIMO_VALOR = 1000.0       # g (o kcal) por base; nada real se acerca
MAXIMO_SODIO_MG = 40_000.0
KJ_POR_KCAL = 4.184
MAXIMO_NOMBRE = 80
OBLIGATORIOS = ("kcal", "proteinas", "hidratos", "grasas")
OPCIONALES = ("azucares", "saturadas", "fibra", "sodio")
BASES = ("100g", "100ml", "porcion")

PROMPT_LEER = """Esta es la foto de la tabla de informacion nutricional de un envase argentino.
Devolve SOLO un JSON con estas claves:
{
  "es_tabla": true si la foto muestra una tabla nutricional legible, false si no,
  "nombre": nombre del producto si se lee en la foto, si no null,
  "base": "100g", "100ml" o "porcion",
  "gramos_porcion": gramos (o ml) de una porcion, solo si base es "porcion", si no null,
  "kcal": valor energetico en kcal, "kj": valor energetico en kJ si aparece,
  "proteinas", "hidratos" (carbohidratos), "azucares", "grasas" (grasas totales),
  "saturadas", "fibra": gramos,
  "sodio": numero, "sodio_unidad": "mg" o "g"
}
Reglas:
- Usá la columna de CANTIDAD (gramos), nunca la columna de % VD (valor diario).
- Si hay dos columnas, una por 100 g (o 100 ml) y otra por porcion, usá la de 100 g / 100 ml.
- Numeros con punto decimal, sin unidades. Lo que no figura, null.
- NO transcribas nada mas: ni ingredientes, ni fabricante, ni direcciones, ni codigos.
- Si la foto no es una tabla nutricional o no se lee, "es_tabla": false y el resto null.
"""


def _valor(crudo: dict, clave: str, maximo: float = MAXIMO_VALOR) -> float | None:
    numero = _numero(crudo.get(clave))
    if numero is None or not 0 <= numero <= maximo:
        return None
    return round(numero, 2)


def limpiar_tabla(crudo) -> dict:
    """Arma la respuesta con campos conocidos. Ilegible si falta una calorias o
    proteinas, o si es por porcion sin gramos."""
    if not isinstance(crudo, dict) or crudo.get("es_tabla") is False:
        return {"legible": False}

    base = crudo.get("base") if crudo.get("base") in BASES else "100g"
    gramos = None
    if base == "porcion":
        gramos = _valor(crudo, "gramos_porcion")
        if not gramos:
            return {"legible": False}

    tabla = {campo: _valor(crudo, campo) for campo in (*OBLIGATORIOS, *OPCIONALES[:3])}
    # Si da kcal y kJ, gana kcal; si da solo kJ, se divide por 4,184.
    if tabla["kcal"] is None:
        kj = _valor(crudo, "kj", MAXIMO_VALOR * KJ_POR_KCAL)
        if kj is not None:
            tabla["kcal"] = round(kj / KJ_POR_KCAL, 1)
    sodio = _valor(crudo, "sodio", MAXIMO_SODIO_MG if crudo.get("sodio_unidad") != "g" else MAXIMO_VALOR)
    if sodio is not None and str(crudo.get("sodio_unidad", "")).lower() == "g":
        sodio = round(sodio * 1000, 1)
        if sodio > MAXIMO_SODIO_MG:
            sodio = None
    tabla["sodio"] = sodio

    if any(tabla[campo] is None for campo in ("kcal", "proteinas")):
        return {"legible": False}
    return {
        "legible": True,
        "base": base,
        "gramos_porcion": gramos,
        "tabla": {campo: valor for campo, valor in tabla.items() if valor is not None},
        "nombre": _texto(crudo.get("nombre"), MAXIMO_NOMBRE),
    }


def leer_con_gemini(cliente, foto: bytes) -> dict:
    """Devuelve el JSON crudo del modelo (se limpia con limpiar_tabla)."""
    from google.genai import types

    respuesta = cliente.models.generate_content(
        model=MODELO_TABLAS,
        contents=[types.Part.from_bytes(data=foto, mime_type=_tipo_de_imagen(foto)), PROMPT_LEER],
        config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.0),
    )
    return _texto_json(respuesta)
