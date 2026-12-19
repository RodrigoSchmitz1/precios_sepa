## Why

El precio del kilo de una presa es con hueso, pero el costo se calculaba sobre los gramos de carne comidos: "cuánto te cuesta comer" salía de menos. El ayudante lo corregía aparte y solo para el pollo entero, así que la misma comida costaba distinto según la pantalla.

## What Changes

- `cortes.json` trae `hueso` (% del peso que se compra) en los cortes que tienen un dato en USDA SR28.
- El costo se calcula en un solo lugar, para la pantalla y para el ayudante.
- Las anotaciones nuevas guardan el hueso. Las ya guardadas no se recalculan.
- "Contar con palabras" y las opciones del ayudante guardan lo mismo que "Anotar" (antes no guardaban ni el desperdicio ni la proteína cruda).
- El detalle dice "g pagados (con hueso)".

## Capabilities

### Modified Capabilities
- `registro-de-comidas`: "Se paga lo que se compra" incluye el hueso.

## Impact

`api/datos/cortes.json`, `orquestacion/scripts/armar_cortes.py`, `frontend/src/utils/comidas.ts` y quienes crean anotaciones. Sin cambios en BigQuery ni en la cuenta (`api/espacio.py`): el rinde no viaja, como hasta ahora.
