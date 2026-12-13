## Why

En una instancia nueva las promos del día tardan 14,6 s (umbral: 10 s). De eso,
cerca de 10 s son importar la API, leer los marts del mapa y calcular la
vidriera, y el resultado para quien no eligió zona es el mismo para todos: un
JSON de unos 7 KB comprimido que solo cambia con los datos o con la fecha.

## What Changes

- La API, cuando calcula la vidriera sin zona, la guarda en un bucket privado de
  Cloud Storage (la de hoy y la de mañana).
- `entrada.py` la sirve a quien pide la vidriera sin zona mientras la API todavía
  no la tiene, solo si es de la fecha de hoy y de la misma revisión. Si no, el
  pedido espera como ahora.
- El pipeline diario pide la vidriera al terminar, para que quede guardada con
  los datos nuevos.
- Sin la variable `BUCKET_VIDRIERA` todo se comporta como hoy.

Fuera de alcance: las promos con zona, los demás pedidos, instancias mínimas.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `rendimiento-de-la-portada`: la primera visita sin zona recibe las promos del
  día sin esperar a que la API termine de cargar.

## Impact

- Código: `api/entrada.py`, `api/main.py`, un módulo liviano nuevo,
  `.github/workflows/pipeline_diario.yml`, `DEPLOY.md`.
- Google Cloud (**necesita el OK de Rodrigo**): un bucket nuevo en
  `us-central1`, permiso sobre ese bucket para la cuenta del servicio
  (`dbt-788@`, la misma que usa dbt) y la variable `BUCKET_VIDRIERA`.
- Costo: cero esperado, dentro de la capa gratis de Cloud Storage (se confirma
  antes de crear el bucket). Sin consultas a BigQuery.
