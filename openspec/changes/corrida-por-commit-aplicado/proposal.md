# Proposal

## Why

La corrida programada de dbt se saltea si no hay fechas nuevas ni cambios de
código. Para decidir si hubo cambios de código, compara la **fecha de cada commit**
contra la hora del último rebuild. Pero la fecha de un commit es cuándo se
escribió, no cuándo llegó a `main`.

El 27-11 eso hizo que un cambio aprobado no llegara a los marts:
- `ef2d7a1` (precios-por-cadena-deterministas) se commiteó a las 12:29 UTC.
- Una corrida manual reconstruyó los modelos a las 12:35, todavía con el código anterior.
- El commit llegó a `main` después, por fast-forward.
- La corrida programada de las 20:14 lo vio como "anterior" al rebuild y salteó dbt.

Esta vez el cambio entró igual al día siguiente porque llegaron datos nuevos. Pero
un cambio solo de metodología, mergeado en un día sin SEPA, no habría llegado
nunca: la regla existe justamente para ese caso. Y en este proyecto lo habitual es
commitear en una rama y mergear horas después, con el OK de Rodrigo.

## What Changes

- Después de un `dbt run` exitoso, el pipeline guarda en BigQuery qué commit
  aplicó: una etiqueta del dataset `dbt_precios`. Escribirla y leerla es metadata
  y no gasta cuota.
- `hay_que_transformar.py` decide si hay código sin aplicar mirando qué
  archivos de dbt cambiaron **entre ese commit y el actual**, en lugar de comparar
  fechas.
- Si no hay commit guardado, o si ese commit no está en la historia (por ejemplo,
  por un rebase), la corrida corre.
- Se agregan tests de la decisión, incluido el caso del 27-11.

## Capabilities

### New Capabilities
- `corrida-diaria`: cuándo la transformación diaria corre y cuándo se saltea; que
  un cambio de código mergeado siempre llegue a los marts.

### Modified Capabilities
<!-- ninguna -->

## Impact

- `orquestacion/scripts/hay_que_transformar.py` y su test.
- `.github/workflows/pipeline_diario.yml`: un paso nuevo después de `dbt run`.
- Etiqueta nueva en el dataset `dbt_precios` de BigQuery.
- `docs/DECISIONES.md`.
- Sin costo de cuota. La primera corrida programada después del deploy corre
  dbt una vez (~12 GiB), porque todavía no hay commit guardado.
