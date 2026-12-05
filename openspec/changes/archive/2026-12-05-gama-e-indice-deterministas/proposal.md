# Proposal

## Why

Al validar `sumar-monarca` (04-12-2026), sumar una cadena hacía cambiar la gama y
el nivel de las otras, y una corrida de control **sin cambios** mostró que la
mayor parte era ruido de corrida a corrida. Medido con copias de producción, dos
corridas con los mismos datos dan:

- ~2.900 de 89 mil productos con otra gama en `mart_gama_productos`.
- `precio_mediano_unidad` de `mart_precios_cadena_categoria` movido 2,6% en
  promedio y hasta 64% (en categorías por unidad, como Perfumería).
- `factor_vs_base`, el eslabón del índice de inflación, movido hasta 0,6% en 84
  filas del 03-12.

Las causas son las que dejó anotadas el change `precios-por-cadena-deterministas`
como fuera de alcance: medianas y percentiles con `APPROX_QUANTILES`, que no es
determinista en grupos grandes, y un `NTILE(3)` que no desempata productos con el
mismo precio por unidad. La gama decide qué entra en la canasta económica y en el
nivel de cada cadena, así que el ruido se propaga a todo lo que la usa. Un número
que cambia solo, sin que cambie el dato, rompe la honestidad del dato.

## What Changes

- **Gama** (`mart_gama_productos`): `precio_mediano` y `precio_por_unidad` pasan a
  la mediana baja exacta (macro `mediana_baja`, la del change anterior) y el
  `NTILE(3)` desempata por `id_producto`.
- **Nivel e índice** (`mart_precios_cadena_categoria`): los percentiles 10 y 90
  del recorte de outliers, la mediana del nivel y el precio por producto y día
  del pareo pasan a valores exactos. La media geométrica del factor se suma en
  `BIGNUMERIC`, así el orden en que BigQuery suma no cambia el último decimal.
- **Precio por zona** (`mart_precio_categoria_localidad` y
  `mart_precio_categoria_sucursal`, que leen la gama y alimentan Tu canasta): los
  mismos percentiles y mediana exactos.
- Una macro nueva, `percentil_bajo(columna, k)`, al lado de `mediana_baja`: el
  percentil k de 100 por rango más cercano, que es lo que `APPROX_QUANTILES`
  devuelve en los grupos chicos (medido sobre arreglos de 1 a 41 valores). La
  mediana baja es su caso k = 50.
- El test de datos `gama_ordena_por_precio_unitario` usa la mediana baja, para que
  no cambie de resultado entre corridas.
- Unit tests de dbt que fijan los desempates, la mediana y los percentiles.
- Verificación: dos corridas seguidas de los cuatro modelos en un dataset aparte,
  con copias de producción, dan exactamente las mismas filas; costo medido antes
  y después.

## Capabilities

### New Capabilities

- `precio-por-categoria`: cómo se clasifica la gama de un producto y cómo se
  calcula el precio por unidad de una categoría por cadena y por zona, y que el
  resultado sea el mismo con los mismos datos. Es la base de la canasta, del
  nivel de cada cadena y de Tu canasta, y no tenía spec propia.

### Modified Capabilities

- `inflacion`: se agrega que el índice da lo mismo con los mismos datos.

## Impact

- Código: `macros/mediana.sql`, `models/marts/mart_gama_productos.sql`,
  `models/marts/mart_precios_cadena_categoria.sql`,
  `models/marts/mart_precio_categoria_localidad.sql`,
  `models/marts/mart_precio_categoria_sucursal.sql`,
  `tests/gama_ordena_por_precio_unitario.sql`, unit tests en `models/marts/`,
  `docs/DECISIONES.md`.
- Datos: el día del deploy cambian la gama de los productos que el aproximado
  ponía en otro tercio y los niveles donde el aproximado se equivocaba (se mide
  contra lo publicado antes de pedir el OK). Los históricos no se reescriben: el
  cambio entra con la próxima corrida, sin `recalcular_fechas` ni
  `--full-refresh`.
- Costo: los bytes leídos no cambian (mismas columnas; se confirma por dry run).
  La verificación cuesta dos corridas de los cuatro modelos (~9 GiB) y necesita
  el OK de Rodrigo, dentro del tope de 32 GiB del día.
- Sin cambios en la API ni en el frontend.
- Fuera de alcance: `mart_promos_calibracion` (percentiles 0,1% y 99,9% de los
  umbrales de promos), que no depende de la gama.
