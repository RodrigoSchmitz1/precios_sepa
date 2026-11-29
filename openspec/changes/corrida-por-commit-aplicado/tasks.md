# Tasks

## 1. Decisión por commit aplicado

- [x] 1.1 En `hay_que_transformar.py`, leer la etiqueta `commit_aplicado` de `dbt_precios` y reemplazar `hay_commits_desde(fecha)` por `hay_cambios_desde(sha)` con `git diff --quiet <sha> HEAD -- RUTAS_DE_CODIGO`. Sin etiqueta o con un SHA desconocido, devolver "hay cambios". Se verifica con 1.3.
- [x] 1.2 Actualizar el docstring (la regla 2 y por qué no se usan fechas, con el caso del 27-11) y el comentario de `fetch-depth` en el workflow. Se verifica leyendo el diff.
- [x] 1.3 Tests en `test_hay_que_transformar.py`: con un repo git temporal, el caso del 27-11 (commit con fecha anterior al rebuild, no aplicado → corre), solo cambios fuera de dbt → saltea, revert al código aplicado → saltea, sin etiqueta → corre, SHA inexistente → corre. Se verifica con `python -m unittest test_hay_que_transformar -v` en verde.

## 2. Registro en el workflow

- [x] 2.1 Script `registrar_commit_aplicado.py`: escribe `commit_aplicado=$GITHUB_SHA` en las etiquetas de `dbt_precios`. Si falla, avisa y termina con 0. Se verifica con un test de la validación del SHA y con un dry run local que imprima lo que escribiría sin escribirlo.
- [x] 2.2 Paso nuevo en `pipeline_diario.yml` después de `dbt run` (darle `id: dbt_run`), con `if: steps.dbt_run.outcome == 'success'`. Se agrega el test al job de `tests.yml`. Se verifica con YAML válido y el job de tests en verde en el PR.

## 3. Documentación y verificación

- [x] 3.1 Sección en `docs/DECISIONES.md`: el caso del 27-11, por qué etiqueta del dataset y por qué comparar árboles. Se verifica leyendo la sección.
- [ ] 3.2 Después del merge (con OK), en la primera corrida real: el log dice el motivo esperado y la etiqueta queda con el SHA de esa corrida. Se verifica con `get_dataset`, sin cuota.

## Workflow follow-up

- Opcional, con OK de Rodrigo: poner la etiqueta a mano con `403ec6b` al mergear, para que la primera corrida no gaste ~12 GiB sin necesidad.
- Archivar el change después de 3.2.
