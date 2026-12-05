# Tasks

Antes de cada tarea que consulta BigQuery: sumar lo gastado en el día con
`JOBS_BY_PROJECT` (ver DEPLOY.md) y no pasar de 32 GiB. Todo lo que gasta cuota
necesita el OK de Rodrigo. Nada de commits, push ni deploy sin su OK. Nunca correr
dbt contra `dbt_precios`: perfil aparte con `dbt_precios_det`.

## 1. Macro

- [x] 1.1 Agregar `percentil_bajo(columna, k)` en `macros/mediana.sql`, con su comentario (rango más cercano, por qué coincide con el aproximado en grupos chicos, equivalencia con `mediana_baja` en k = 50, NULL y arreglo vacío); verificar con `dbt compile`.

## 2. Gama

- [x] 2.1 En `mart_gama_productos.sql`, `mediana_baja` para `precio_mediano` y `precio_por_unidad`, y `ORDER BY precio_por_unidad, id_producto` en el `NTILE`, con el porqué en el comentario; verificar con `dbt compile`.
- [x] 2.2 `tests/gama_ordena_por_precio_unitario.sql` con `mediana_baja`.
- [x] 2.3 Unit tests en `_gama_productos_unit_tests.yml`: mediana baja con cantidad par de filas, seis productos empatados en precio cargados en desorden (gama por código), y que los existentes sigan pasando.

## 3. Nivel, índice y zona

- [x] 3.1 En `mart_precios_cadena_categoria.sql`: `percentil_bajo` para p10 y p90, `mediana_baja` para `precio_mediano_unidad` y `precio_unitario`, y la media geométrica del factor sumada en `BIGNUMERIC`, con el porqué en los comentarios.
- [x] 3.2 En `mart_precio_categoria_localidad.sql` y `mart_precio_categoria_sucursal.sql`: `percentil_bajo` para p10 y p90 y `mediana_baja` para la mediana.
- [x] 3.3 Unit tests: percentiles exactos y mediana baja con cantidad par en `mart_precio_categoria_localidad` (`_precio_categoria_unit_tests.yml`, doce valores: con diez el recorte deja 9 y no llega al mínimo de 10 muestras). `mart_precios_cadena_categoria` queda sin unit test propio: llama dos veces a `fechas_a_calcular` con argumentos distintos (lista de fechas y lista de pares) y el override de macros de dbt devuelve un solo valor para las dos; sin override, el test dependería de las fechas del crudo y el `dbt test` diario fallaría cuando roten. Usa las mismas macros que localidad y gama, ya probadas; su determinismo lo prueba 4.2.
- [x] 3.4 Correr todos los unit tests de los cuatro modelos en `dbt_precios_det` (copias con copy jobs, sin cuota) y verificar que pasan. Hecho 04-12: 6 de 6 (los 3 de gama, el de localidad y los 2 del histórico), 0 bytes. El de empate se comprobó contra la lógica vieja sobre literales: sin `id_producto` sale `a2 b3 c1 d3 e2 f1` y el test falla.

## 4. Verificar

- [x] 4.1 Dry run del SQL compilado después del cambio, con las mismas fechas que el "antes" de design.md; verificar que los bytes son iguales. Hecho 04-12: 1.672.326.763, 1.557.874.359, 859.707.835 y 813.521.171 bytes, idénticos al antes (4,57 GiB por corrida).
- [x] 4.2 Con OK de Rodrigo: en `dbt_precios_det`, dos corridas de los cuatro modelos y comparación `EXCEPT DISTINCT` en los dos sentidos (cero filas); contra los marts publicados, cuántos productos cambian de gama y cuánto se mueven el nivel y el factor. Anotar GiB facturados de cada paso y borrar el dataset. OK de Rodrigo el 04-12 para gastar ~9,5 GiB el 05-12 (el 04-12 no entraba: 26,65 de 32). Script: `verificar.sh` en el scratchpad de la sesión (ver la nota de traspaso). Hecho 05-12: 0 y 0 filas en los cuatro marts; contra lo publicado, 388 de 84.353 productos cambian de gama, 516 de 2.840 niveles (0,66% en promedio) y 84 factores (máximo 0,9%). Facturó 8,54 GiB. Dataset borrado.

## 5. Documentar

- [x] 5.1 Anotar en `docs/DECISIONES.md` el ruido medido, las decisiones, lo que cambia el día del deploy y el costo; actualizar el "Pendiente, mismo problema" de la entrada anterior.
