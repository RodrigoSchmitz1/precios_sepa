# Design

## Context

`hay_que_transformar.py` corre al principio de `pipeline_diario.yml`. Decide con
metadata gratis: particiones del crudo y de los históricos, y la hora de
modificación de las tablas de los modelos. Para el código usa
`git log --since=<modelo más viejo>` sobre `RUTAS_DE_CODIGO`. Ver proposal.md (Why)
para el caso del 27-11.

La cuenta de servicio del pipeline es OWNER del dataset `dbt_precios`: lo verifiqué
el 29-11 leyendo los permisos del dataset. Con ese rol puede escribir sus
etiquetas.

## Goals / Non-Goals

**Goals:**
- Que la decisión sobre el código dependa de qué código está aplicado y no de
  fechas.
- Mantener las otras dos reglas tal como están: fechas pendientes y corrida manual.

**Non-Goals:**
- Detectar un `dbt run` hecho a mano desde una PC contra producción. No pasa
  por el workflow y no registra nada. Si ese código coincide con `main`, la próxima
  corrida lo detecta igual; si no coincide, corre una vez de más, que es la
  dirección barata del error.
- Cambiar qué rutas cuentan como código de dbt (`RUTAS_DE_CODIGO`).

## Decisions

**1. Dónde guardar el commit aplicado: una etiqueta del dataset `dbt_precios`
(`commit_aplicado` = SHA de 40 caracteres).**
Se lee con `get_dataset` y se escribe con `update_dataset(["labels"])`. Las dos
operaciones son metadata y no gastan cuota. Un SHA cabe en el límite de 63
caracteres de una etiqueta de BigQuery y usa solo minúsculas y dígitos, que es lo
que la etiqueta acepta.

Alternativas descartadas:
- *Etiqueta en una tabla de dbt:* un `CREATE OR REPLACE` la borra, y cada modelo
  la manejaría distinto según su materialización.
- *Etiquetas por modelo desde la configuración de dbt (`+labels` con el SHA):*
  no hay garantía de que un modelo incremental en insert_overwrite actualice sus
  etiquetas, y haría falta revisar todas las tablas.
- *Preguntarle a la API de GitHub cuál fue la última corrida con `dbt run`
  exitoso:* depende de la red y del token, y hay que leer los pasos de cada corrida.
  Además, el dato queda lejos del warehouse que describe.
- *Seguir con fechas, pero usando cuándo llegó el commit a `main`:* git no guarda
  ese dato, y un fast-forward no deja commit de merge.

**2. Comparar árboles, no historia: `git diff --quiet <aplicado> HEAD -- RUTAS_DE_CODIGO`.**
Compara el contenido, no la lista de commits. Así cubre también un revert (el
código vuelve a ser el aplicado y la corrida se saltea) y una corrida manual
disparada desde otra rama (si `main` difiere de lo que esa rama aplicó, la
programada corre). Si git falla porque el SHA no existe, se toma como "hay
cambios".

**3. Registrar después de `dbt run`, no al final del workflow.**
Un paso nuevo, `if: steps.dbt_run.outcome == 'success'`, entre `dbt run` y
`dbt test`, con el SHA de `GITHUB_SHA`. Si `dbt test` falla, el código igual quedó
aplicado; volver a correr no lo arreglaría y gastaría 12 GiB. La falla de tests
ya avisa por mail.

**4. Si el registro falla, el workflow no se cae.**
Si la escritura de la etiqueta falla, el paso avisa en el log y termina en verde.
El costo es una corrida de más al día siguiente; un workflow en rojo después de
haber aplicado todo bien confundiría.

**5. Se deja de usar la hora de modificación para el código.**
`modificaciones()` se sigue usando solo para "no hay modelos armados todavía".

## Risks / Trade-offs

- [La primera corrida programada después del deploy no encuentra etiqueta y
  corre dbt (~12 GiB)] → Se acepta: es una vez. Para evitarla, se puede poner la
  etiqueta a mano con el SHA de la última corrida exitosa (`403ec6b`, 28-11) en
  el momento del deploy, con OK de Rodrigo.
- [El secreto `GCP_SA_KEY` de Actions podría ser de otra cuenta que la que
  verifiqué] → La tarea 3.2 lo comprueba en la primera corrida real, mirando la
  etiqueta.
- [Alguien borra o pisa la etiqueta a mano] → Sin etiqueta, corre: es el error
  barato.

## Migration Plan

1. Mergear: los tests de Actions corren el test nuevo.
2. Opcional, con OK: poner la etiqueta con el SHA de la última corrida aplicada.
3. Al día siguiente, revisar en el log del workflow el motivo de la decisión y
   que la etiqueta tenga el SHA nuevo.

Para volver atrás alcanza con revertir el commit. La etiqueta sobrante no molesta.
