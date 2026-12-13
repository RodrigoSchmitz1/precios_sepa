# Design

## Context

- Un solo servicio de Cloud Run (`precios-sepa-api`): `uvicorn main:app`, un
  proceso, 1 vCPU por defecto, `--memory 1Gi`, `--max-instances 3`, sin
  `min-instances`, facturación por pedido (la CPU se recorta fuera de los
  pedidos). Comando en `DEPLOY.md`.
- `api/main.py` importa al inicio bigquery, `google.genai`, pydantic y ~14
  módulos propios. `bigquery_storage` y Firestore ya se importan tarde.
- Los marts se leen enteros con `leer_tabla` (Storage Read API, Arrow →
  `to_pylist`) y se guardan con `@cachear`. Cada índice tiene su candado
  (`_candado_mapa`, `_candado_mismo_producto`, ...) pero entre índices no hay
  orden: en frío, cuatro pedidos distintos cargan cuatro tablas a la vez en la
  misma vCPU, con el GIL de por medio.
- `_ciclo_de_vida` lanza en un hilo el precalentado del índice del mapa y la
  vidriera (~9 s en local). Como la CPU se recorta cuando no hay pedidos en
  curso, ese hilo puede avanzar lento entre pedidos: es una hipótesis a medir,
  no un hecho.
- La portada pide la vidriera recién cuando llegan las zonas
  (`frontend/src/api/client.ts`, quien llame a `obtenerZonas` y a la vidriera):
  en frío, 10,6 s de `/api/zonas` + 3,1 s de vidriera en serie.
- Restricción dura: costo cero en BigQuery y nada pago sin OK (memoria del
  proyecto). `leer_tabla` no consume cuota; `cliente_bq.query` sí.

## Goals / Non-Goals

**Goals:**
- Saber, con números de producción, en qué se van los 14,6 s y los ~26 s.
- Bajar la primera visita a los umbrales del spec sin gastar.
- Dejar la medición en frío como paso del deploy.

**Non-Goals:**
- `min-instances >= 1`, un ping programado para mantener la instancia tibia o
  cualquier cosa que facture tiempo sin visitas. Se puede proponer aparte, con
  costo, si lo gratis no alcanza.
- Guardar índices preprocesados en GCS o dentro de la imagen (es otro change si
  la medición muestra que el cuello es armar los índices y no leerlos).
- Cambiar los marts de dbt.

## Decisions

### D1. Medir primero, con una línea de log por etapa
Un helper `etapa(nombre)` (context manager) que imprime
`arranque etapa=<nombre> segundos=<x.xx> desde_inicio=<y.yy>` en stdout, que
Cloud Run manda a Cloud Logging. Envuelve: import de `main` (tomando
`time.perf_counter()` en la primera línea del archivo), lifespan, cada
`leer_tabla` (con nombre de tabla y filas) y cada `armar_indice`. Además,
`python -X importtime -c "import main"` en local para ver qué import pesa.
- Alternativa: Cloud Trace / OpenTelemetry. Descartada: suma dependencias y
  memoria para algo que un print resuelve.

### D2. Imports diferidos de lo que la portada no usa
Mover a dentro de las funciones los imports de `google.genai`,
`interpretar_canasta` (si trae Gemini), `tickets`, `fotos` y lo que el punto D1
marque como caro. `genai_errors` se usa en `except`: se importa dentro de la
función que llama a Gemini. Solo se difiere lo que la medición muestre que
cuesta más de ~0,2 s; el resto queda arriba por claridad.

### D3. Una cola de carga en el arranque, en orden de lo que pide la portada
Reemplazar el hilo de `_precalentar_vidriera` por un precalentado que carga, en
un solo hilo y en orden: índice del mapa → zonas → vidriera → lo siguiente que
la medición muestre que pide la portada en frío (por ejemplo mismo producto o
canasta). Un pedido que llega antes espera solo su índice, con el candado que ya
existe. Cargar en serie en una vCPU no es más lento que en paralelo (el trabajo
es CPU de Python), y la primera tabla queda lista antes.
- Alternativa: cargar todo en paralelo con varios hilos. Descartada: es lo que
  pasa hoy por accidente y da los 26 s.
- Memoria: los índices que hoy se cargan bajo demanda pasan a cargarse siempre.
  Medir el pico contra el límite de 1 GiB antes de sumar uno (ver Riesgos).

### D4. La vidriera sin zona no espera a `/api/zonas`
En el frontend, pedir `/api/promos/vidriera` sin zona en paralelo con
`/api/zonas` cuando el visitante no tiene zona guardada; si la tiene, la
vidriera con zona usa las coordenadas guardadas y tampoco necesita esperar. Si
hoy la espera existe por otra razón (resolver el nombre del lugar), se mantiene
solo para lo que la necesita.

### D5. Impulso de CPU al arrancar, solo con OK
`gcloud run services update ... --cpu-boost` da más CPU durante el arranque.
Se factura la CPU extra de esos segundos; con el tráfico actual entra en la capa
gratis, pero cambia la facturación y por regla del proyecto necesita el OK de
Rodrigo. Se mide sin y con en una revisión de prueba antes de pedirlo.
`--no-cpu-throttling` (CPU siempre) queda descartado: factura la instancia
entera mientras viva.

### D6. Umbrales del spec
5 s para el HTML y 10 s para las promos del día en frío, a 375 px. Salen de
que hoy son 14,6 s y ~30 s y de que el arranque mínimo de un contenedor Python
en Cloud Run ronda pocos segundos. Si la medición del grupo 1 muestra que el
piso de la plataforma ya supera esos números, se ajustan con Rodrigo antes de
seguir (eso cambia el spec).

## Risks / Trade-offs

- [Precargar más índices sube la memoria y puede pasar 1 GiB] → medir el pico con
  todo cargado (ver memoria "revisar memoria tras deploy"); si no entra, precargar
  solo mapa, zonas y vidriera.
- [La CPU recortada fuera de pedidos hace que el precalentado no avance] → la
  medición de D1 lo confirma o descarta; si se confirma, D5 es la salida barata.
- [Pedidos con `cliente_bq.query` en frío gastan cuota cada vez que se levanta
  una instancia] → listar en la medición cuáles de los pedidos de la portada
  hacen consultas y avisar; moverlos a marts es otro change.
- [Imports diferidos esconden un error de import hasta el primer uso] → los
  tests existentes que cubren esos endpoints importan el módulo; correr
  `pytest` completo.

## Migration Plan

1. Deploy solo con la instrumentación (D1) y medición en frío: línea de base.
2. Deploy con D2 + D3 + D4, medir de nuevo en frío y en caliente.
3. Si hace falta, revisión de prueba con `--cpu-boost` y pedir OK con números.
Cada deploy con el OK de Rodrigo y con el comando de `DEPLOY.md` (sin
`--set-env-vars` nuevos). Volver atrás: redirigir el tráfico a la revisión
anterior.
