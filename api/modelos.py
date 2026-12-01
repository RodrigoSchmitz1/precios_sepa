"""
El modelo de Gemini que usa la API, fijo (openspec arreglos-del-consejo).

Antes se pedia con el alias `gemini-flash-lite-latest`, que Google puede mover
a otro modelo -con otro precio y otra conducta- sin aviso. Con un nombre fijo,
cambiar de modelo es una decision, con su precio a la vista. El 01-12-2026 la
clave listaba como Flash-Lite estables 2.5, 3.1 y 3.5; se fija el mas nuevo,
que es al que apuntaba el alias cuando se ajustaron los prompts.
"""

MODELO_GEMINI = "gemini-3.5-flash-lite"
