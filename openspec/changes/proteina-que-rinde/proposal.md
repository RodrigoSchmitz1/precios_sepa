## Why

El 15-12 el ranking "Proteína" de Nutrición por peso en producción estaba encabezado por arroz, fideos, harinas y galletitas: Chocolinas y Mana Liviana entre los 20 primeros. Por peso es correcto, porque una harina trae 10 g de proteína cada 100 g, pero no le sirve a quien busca proteína: el 88% de sus calorías no son proteína. Además, el primero del ranking es un arroz de 500 g a $ 190 en California, contra $ 1.320 en La Agrícola Regional. El precio real ronda los $ 1.300. El producto se vende en solo dos empresas, y con menos de tres el mart no juzga ningún precio ("sin referencia, se toma como creíble"). Así, un error de carga llega directo al titular. Es el mismo error de extremo que ya se vio en la portada.

## What Changes

- El ranking de proteína solo incluye productos donde la proteína aporta al menos el 20% de las calorías. Quedan huevos, lentejas, quesos, leche en polvo y soja. Salen harinas, arroz, fideos y galletitas.
- **En el mart**, con exactamente dos empresas con precio, el más bajo deja de ser creíble si es menos de la mitad del otro (el piso que ya se usa, `mismo_producto_piso_creible`). Queda marcado "sin verificar", como cualquier precio fuera de rango, y no se borra.
- Esto también arregla los vecinos que usan el precio creíble: la brecha de Mismo producto, que hoy dice 594% para ese arroz, las alternativas de Nutrición y el costo de Mis comidas.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `nutricion`: el ranking de proteína exige proteína densa.
- `mismo-producto`: un precio con una sola empresa para comparar no es creíble si es menos de la mitad del otro.

## Impact

- dbt: `models/marts/mart_mismo_producto.sql` (la CTE `referencia` y `en_rango`), un unit test y `dbt_project.yml` si hace falta un umbral nuevo.
- API: `nutricion.py` (`RANKINGS` con la proporción mínima y el filtro en el ranking) y sus tests.
- Frontend: el texto de los umbrales en Nutrición por peso y en Cómo se calcula.
- BigQuery: el pipeline diario ya recalcula el mart, así que no hay consultas nuevas por pedido. La medición previa se hace sobre el índice que la API ya tiene en memoria.
