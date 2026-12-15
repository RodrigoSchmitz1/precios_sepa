# Proposal

## Why

Changuito sabe cuánto cuesta cada producto en cada cadena, pero no qué tiene adentro. Quien cuida lo que come (el gimnasio, una dieta, un chico en casa) hoy compara precios en una app y anota calorías en otra, que encima frena la versión gratis para vender el premium. Ninguna app argentina de precios cruza el precio con la tabla nutricional, y ninguna app de comidas sabe lo que cuesta cada cosa.

Se puede hacer sin gastar. El 14-12 medimos 236 alimentos populares del buscador contra Open Food Facts, una base abierta y gratuita: el 61% tiene la tabla completa (calorías y proteínas), el 28% está pero incompleto y el 11% no está. Lácteos, quesos, fideos, arroz, conservas, golosinas, snacks y dietética están bien cubiertos. Pollo, carne y huevos sin marca no figuran.

Este change es el primer paso de una línea de comidas: precio y nutrición juntos. La despensa, la lista armada para cumplir una dieta y el registro de lo que se come vienen después, sobre esta base.

## What Changes

- **La tabla nutricional de cada producto.** Un script baja de Open Food Facts los productos argentinos con tabla completa y los guarda en un archivo chico en el repo. La API los cruza con los productos de SEPA al cargarlos y descarta los datos que no cierran (por ejemplo, calorías que no coinciden con los macronutrientes). La tabla queda en memoria junto al índice de Mismo producto. No se agrega ninguna consulta a BigQuery.
- **Cuánto cuesta cada nutriente.** Para cada producto con tabla y tamaño conocido se calcula el precio de 10 g de proteína, de 100 kcal y de 10 g de fibra, con el precio más bajo creíble entre las cadenas (las de la zona si hay zona).
- **Una sección nueva, "Nutrición por peso".** Elegís el nutriente (proteína, calorías o fibra) y opcionalmente una categoría, y ves el ranking de lo que más rinde por peso: *"La proteína más barata de tu zona: atún La Campagnola en Día, $ 412 cada 10 g"* (ejemplo, no un dato medido). Cada fila dice en qué cadena y a qué precio, y se puede sumar a Mi compra.
- **La tabla en el detalle del producto.** Mismo producto (también al escanear) muestra un bloque "Nutrición" con los valores cada 100 g o 100 ml y el precio de cada 10 g de proteína.
- **Una alternativa de la misma categoría.** En el mismo bloque, si existe, un producto de la misma categoría que no cuesta más por kilo o litro y tiene **más proteína** o **menos azúcar**: *"Por el mismo precio por kilo: Yogur X, con el doble de proteína"*. No dice "más sano" ni calcula octógonos: compara números.
- **La fuente siempre a la vista.** Cada bloque dice que los datos son de Open Food Facts y que pueden tener errores. Un producto sin tabla muestra "Todavía no tenemos su tabla nutricional", sin inventar valores.

## Capabilities

### New Capabilities

- `nutricion`: los datos nutricionales de los productos de SEPA (fuente, carga, validación y cobertura), el precio de cada nutriente, el ranking "Nutrición por peso", el bloque de nutrición del detalle y la alternativa de la misma categoría.

### Modified Capabilities

- `navegacion`: el menú Más suma la entrada "Nutrición" y la sección se carga recién al abrirla.

## Impact

- **Datos:** un script nuevo en `orquestacion/scripts/` que baja la exportación completa de Open Food Facts (1,6 GB), se queda con los productos argentinos y escribe `api/datos/nutricion.json` (se estiman entre 1 y 3 MB). Se corre a mano una vez por mes, como la carga de promos. Licencia ODbL: se cita la fuente y el archivo derivado queda abierto, como el repo.
- **API:** `api/nutricion.py` (carga, validación y cálculo), `api/main.py` (`GET /nutricion/ranking` y `GET /nutricion/producto/{id_producto}`; el detalle de Mismo producto no cambia) y sus tests. Usa el índice de Mismo producto que ya está en memoria.
- **Frontend:** una página nueva `NutricionPage.tsx` (diferida, en el menú Más), un bloque `NutricionDelProducto.tsx` en el detalle de Mismo producto, tipos y tests.
- **Sin cambios** en dbt ni BigQuery, sin costo y sin datos personales.
- **Fuera de alcance:** frescos sin código de barras (pollo, carne, verdura), completar tablas leyendo la foto de la etiqueta, octógonos, dietas sin TACC, despensa, lista armada para cumplir una dieta y registro de comidas. Van en changes siguientes.
