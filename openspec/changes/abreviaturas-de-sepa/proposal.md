# Proposal

## Why

Buscar "hamburguesa" en Promos no trae las hamburguesas: en SEPA casi todas figuran como "HAMB CLASICA X12 SWIFT" o "HAMB PARRI 2UD", y el buscador de Promos busca el texto tal cual. No es un caso aislado. Medido el 14-12 sobre las 79.379 promos del mapa (19.811 descripciones distintas):

| Se busca | Promos que hoy encuentra | Promos con una palabra que empieza igual |
|---|---|---|
| hamburguesa | 23 | 61 ("hamb") |
| galletitas | 150 | 538 ("gall", "galle") |
| mermelada | 37 | 211 ("merm") |
| acondicionador | 55 | 196 ("aco", "acond") |
| fideos | 70 | 203 ("fid") |

El 70 % de las descripciones tiene alguna palabra cortada. Y lo que se ve es igual de crudo: "HAMB CLASIC 4UD", "CHOC. KINDER X4", "REPELENT NARANJ AERO".

Mismo producto ya busca por palabras y con lo que dicen las otras cadenas del mismo producto, pero tampoco entiende abreviaturas: de 129 productos con "hamb", 21 no aparecen buscando "hamburguesa".

## What Changes

- **Un diccionario de abreviaturas de SEPA**, aprendido de los datos y revisado a mano: el mismo producto (mismo código de barras) que una cadena escribe "HAMB" otra lo escribe "HAMBURGUESA". De ahí salen 363 pares candidatos ("gall → galletitas", "merm → mermelada", "sh → shampoo"); se revisan y se guardan en el repo.
- **Promos busca como Mismo producto**: por palabras, con plural y ortografía tolerada, y ahora también con las abreviaturas. Buscar "hamburguesa" encuentra "HAMB".
- **Promos busca también con lo que dicen las otras cadenas** del mismo producto, como ya hace Mismo producto (69 % de las promos tiene su producto en Mismo producto).
- **Los nombres se leen completos**: la API devuelve un nombre para mostrar con las abreviaturas seguras desplegadas y las tildes puestas ("Hamburguesa clásica x12 Swift"). La descripción original de SEPA sigue a la vista en el detalle.
- **Se retira `/api/promos`**, el buscador viejo de Promos: consulta BigQuery en cada pedido (con `LIKE`) y el sitio ya no lo usa.

Fuera de alcance: corregir errores de carga que no son abreviaturas (marcas mal escritas, tamaños equivocados), sinónimos que no comparten letras ("gaseosa" / "bebida cola") y usar un modelo de lenguaje para reescribir nombres.

## Capabilities

### New Capabilities
- `nombres-de-producto`: cómo se entiende y se muestra el nombre que una cadena cargó en SEPA, para todo el sitio. El diccionario de abreviaturas, cuándo una abreviatura se despliega al mostrar y cuándo solo sirve para buscar, y que el original siga disponible.

### Modified Capabilities
- `promos`: el buscador de productos de Promos (mapa, categoría y súper) busca por palabras, con abreviaturas y con los nombres de otras cadenas.
- `mismo-producto`: la búsqueda entiende abreviaturas; el producto se muestra con su nombre desplegado.

## Impact

- `api/mismo_producto.py` (normalizar y buscar), `api/mapa_promos.py` (índice y `buscar`), un archivo de abreviaturas en `api/datos/`, un script para proponer candidatos, `api/main.py` (retirar `/api/promos`), `frontend/src/api/client.ts`, `frontend/src/utils/texto.ts` y las tarjetas que muestran el nombre.
- dbt: `mart_mapa_promos` suma la columna `textos_busqueda` desde `mart_mismo_producto`. Corre en el pipeline diario; se mide el costo con `--dry-run` antes.
- BigQuery: sin consultas nuevas por visitante; una menos (el endpoint retirado).
- Memoria: el índice de promos suma un vocabulario de palabras. Se mide el pico antes y después; el tope es 512 MiB.
