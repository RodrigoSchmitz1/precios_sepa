# Design

## Context

`mart_gama_productos` (tabla, se reconstruye entera cada corrida) agrupa los 3
días de `stg_productos` por producto y unidad y saca `precio_mediano` y
`precio_por_unidad` con `APPROX_QUANTILES(x, 2)[OFFSET(1)]`. Después clasifica con
`NTILE(3) OVER (PARTITION BY categoria, unidad_normalizada ORDER BY
precio_por_unidad)`. Lo leen:

- `mart_precios_cadena_categoria` (nivel por cadena con la gama económica e
  índice encadenado con todas las gamas), que alimenta
  `historico_precios_cadena_categoria` e Inflación.
- `mart_precio_categoria_localidad` y `mart_precio_categoria_sucursal` (Tu canasta
  y la canasta por sucursal), por gama.
- La API (`/gama`, lectura directa) y el test `gama_ordena_por_precio_unitario`.

Los tres marts de categoría usan `APPROX_QUANTILES(x, 100)[OFFSET(10|90)]` para
el recorte de outliers y `APPROX_QUANTILES(x, 2)[OFFSET(1)]` para la mediana.
`mart_precios_cadena_categoria` además saca con el aproximado el precio por
producto y día (`precio_producto_dia`) que entra al pareo del índice, y calcula
el factor como `EXP(AVG(LN(relativo)))` en `FLOAT64`.

El change archivado `precios-por-cadena-deterministas` resolvió lo mismo para el
precio por cadena con la macro `mediana_baja` y dejó estos modelos anotados como
pendientes.

## Goals / Non-Goals

**Goals:**
- Mismo crudo, mismas filas en los cuatro modelos, hasta el último decimal.
- Que el deploy mueva lo menos posible lo ya publicado: donde el aproximado
  acertaba, el exacto da lo mismo.
- Mismos bytes leídos que hoy.

**Non-Goals:**
- Reescribir los históricos (`recalcular_fechas`, `--full-refresh`).
- `mart_promos_calibracion`, que no depende de la gama.
- Cambiar el criterio de gama, el recorte p10-p90 o los mínimos de muestras.

## Decisions

### 1. Mediana baja exacta, la misma macro del change anterior

`precio_mediano`, `precio_por_unidad` (gama), `precio_mediano_unidad` (nivel,
localidad, sucursal) y `precio_unitario` (pareo del índice) pasan a
`mediana_baja(columna)`. Por qué baja y no el promedio de los dos del medio está
en el change anterior y en `macros/mediana.sql`: en los grupos chicos el
aproximado ya devolvía el de abajo, así que solo cambian los grupos donde se
equivocaba; el promedio movería miles de valores el día del deploy, y el índice
(que compara un día contra el anterior) leería ese salto como inflación.

Alternativa: `PERCENTILE_CONT(x, 0.5) OVER (...)`. Es analítica: obliga a una
ventana sobre todas las filas y un `DISTINCT` o `ANY_VALUE` después, y da el
promedio de los dos del medio, con el mismo salto. Se descarta.

### 2. Percentiles por rango más cercano, con una macro nueva

```sql
{% macro percentil_bajo(columna, k) %}
ARRAY_AGG(col IGNORE NULLS ORDER BY col)[SAFE_OFFSET(DIV(COUNT(col) * k + 99, 100) - 1)]
{% endmacro %}
```

Es la posición ⌈k·n/100⌉ (base 1), en enteros para no depender de cómo se
redondea un `FLOAT64`. Se eligió midiendo, sobre arreglos literales de 1 a 41
valores (consulta sin tablas, 0 bytes), qué devuelve
`APPROX_QUANTILES(x, 100)[OFFSET(k)]`: para k = 10, 50 y 90 coincide en los 41
tamaños con ⌈k·n/100⌉. Con k = 50 da `DIV(n - 1, 2)`, la misma posición que
`mediana_baja`, así que las dos macros son coherentes. Las fórmulas de
interpolación (`PERCENTILE_CONT`) o `FLOOR(k·(n-1)/100)` no coinciden en p90 (por
ejemplo con n = 5 dan la posición 4, el aproximado da la 5) y moverían el recorte
de todas las categorías el día del deploy.

`mediana_baja` no se reescribe en términos de `percentil_bajo`: ya está en
producción con sus unit tests y la equivalencia queda dicha en el comentario.

Tamaño de los arreglos: el grupo más grande es el recorte por categoría y fecha
de `mart_precios_cadena_categoria` (todas las filas económicas de una categoría en
el día, del orden de cientos de miles de `FLOAT64`, unos pocos MB). Entra holgado
en el límite de memoria por fila de BigQuery; si una corrida lo pasara, falla
entera (la tabla conserva su contenido anterior) y se ve en la verificación.

### 3. Desempate total en `NTILE`

`ORDER BY precio_por_unidad, id_producto`. Dentro de una partición
(`categoria`, `unidad_normalizada`) el grano es un producto, así que `id_producto`
es único y el orden es total. Es un criterio arbitrario pero fijo: entre dos
productos al mismo precio no hay uno más económico que otro; lo que importa es
que cada corrida elija el mismo.

### 4. Suma exacta en la media geométrica del factor

`EXP(AVG(LN(relativo)))` suma `FLOAT64` en paralelo; BigQuery no garantiza el
orden de la suma y el último bit puede cambiar entre corridas. No explica el 0,6%
medido (eso es la mediana del pareo), pero haría fallar la comparación fila por
fila y es ruido igual. Se cambia por
`EXP(CAST(AVG(CAST(LN(relativo) AS BIGNUMERIC)) AS FLOAT64))`: el `LN` de cada
fila es determinista, su conversión a `BIGNUMERIC` también, y la suma de
`BIGNUMERIC` es exacta, así que el promedio no depende del orden. El valor cambia
en el orden de 1e-15: no se ve en ningún número publicado.

### 5. Test de datos

`tests/gama_ordena_por_precio_unitario.sql` compara medianas por gama con el
aproximado. Pasa a `mediana_baja` para que una categoría en el límite no haga
fallar el test una corrida sí y otra no.

### 6. Cómo se verifica

En un dataset propio (`dbt_precios_det`, nunca `dbt_precios`), con un perfil de
dbt aparte:

1. Copiar con copy jobs (no gastan cuota) las tablas que leen los cuatro modelos:
   `stg_productos`, `stg_categorias`, `stg_comercio`, `stg_sucursales`,
   `historico_precios_cadena_categoria` (para que `fechas_a_calcular` elija las
   mismas fechas que en producción) y, como referencia de "antes", los cuatro
   marts publicados.
2. `dbt run` de los cuatro modelos, copiar el resultado a `*_corrida1`; volver a
   correr y comparar contra la segunda con `EXCEPT DISTINCT` en los dos sentidos
   sobre `TO_JSON_STRING` de la fila. Cero y cero = determinista.
3. Contra los marts publicados (calculados con el aproximado sobre el mismo
   crudo): cuántos productos cambian de gama y cuánto se mueven el nivel y el
   factor. Es lo que se va a ver el día del deploy.
4. Borrar el dataset.

Los unit tests corren en el mismo dataset (dbt necesita que existan las tablas
de entrada para leer sus columnas; la consulta del test es sobre literales y no
factura bytes).

## Costo

Medido por dry run (gratis) el 04-12 sobre el SQL compilado con las fechas del día
(gama: 3 días del crudo; nivel e índice: 02-12 y 03-12; zona: 03-12):

| Modelo | Antes |
|---|---|
| `mart_gama_productos` | 1.672.326.763 bytes (1,56 GiB) |
| `mart_precios_cadena_categoria` | 1.557.874.359 bytes (1,45 GiB) |
| `mart_precio_categoria_localidad` | 859.707.835 bytes (0,80 GiB) |
| `mart_precio_categoria_sucursal` | 813.521.171 bytes (0,76 GiB) |
| **Total** | **4,57 GiB** |

Las columnas leídas no cambian, así que el "después" debería dar los mismos
bytes; la tarea 4.1 lo confirma. `ARRAY_AGG ... ORDER BY` usa más slots y memoria,
que no se cobran en on-demand.

Verificación (tarea 4.2): dos corridas de los cuatro modelos (~9,1 GiB) más las
comparaciones sobre tablas chicas (<0,5 GiB). El 04-12 el día ya iba en 26,65 GiB,
así que no corre ese día; necesita el OK de Rodrigo y se suma lo gastado en el día
con `JOBS_BY_PROJECT` antes de empezar, sin pasar 32 GiB.

## Risks / Trade-offs

- [El día del deploy cambia la gama de productos en el borde y algunos niveles] →
  Son los que el aproximado tenía mal; se miden en 4.2 contra lo publicado y se
  anotan en DECISIONES.md antes de pedir el OK.
- [El factor del primer día con el cambio compara una mediana exacta contra una
  aproximada del día anterior] → No: el pareo recalcula los dos días del par en la
  misma corrida (el anterior entra por `incluir_anterior`), así que los dos lados
  usan la misma mediana. El histórico guarda solo el factor ya calculado.
- [Un arreglo demasiado grande en `ARRAY_AGG`] → Falla la corrida, no publica
  nada roto; se vería en 4.2. La salida sería `PERCENTILE_DISC` analítico.

## Migration Plan

1. Con el OK de Rodrigo, commit y merge. La corrida diaria siguiente reconstruye
   la gama y los marts de zona enteros, y el nivel e índice de las fechas
   pendientes.
2. Rollback: revertir el commit. Las fechas ya guardadas en el histórico con el
   método nuevo quedan; la diferencia es la medida en 4.2.
