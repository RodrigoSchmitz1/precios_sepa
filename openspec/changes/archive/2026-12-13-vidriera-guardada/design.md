## Context

Medido en la revisión 00090 (docs/DECISIONES.md): el puerto abre a los 0,3 s,
los imports llevan 2,1 s, el índice del mapa 4,4 s y la vidriera 3,0 s. La
portada pide `/api/promos/vidriera` sin parámetros cuando no hay zona guardada, y
"promos listas" es cuando llega esa respuesta.

## Goals / Non-Goals

**Goals:** promos del día por debajo de 10 s en frío para quien no tiene zona
(estimado: ~6 s), sin costo y sin mostrar promos de otro día.

**Non-Goals:** acelerar las visitas con zona, los precios o la búsqueda.

## Decisions

### D1. Cloud Storage leído con la biblioteca estándar
Un módulo nuevo lee y escribe con `urllib` y el token del servidor de metadatos.
`google-cloud-storage` agregaría imports a la entrada, que existe para no
tenerlos. Descartado montar el bucket como disco: pide el entorno de segunda
generación, que arranca más lento. Descartado Firestore: su biblioteca es pesada.

### D2. Un objeto por revisión, con hoy y mañana
`vidriera/<K_REVISION>.json` = `{"dias": {"AAAA-MM-DD": <respuesta>, ...}}`.
Por revisión, un deploy que cambie el formato no lee lo anterior. Guardar también
mañana cubre las visitas de la madrugada y el cron atrasado. El bucket borra los
objetos de más de 7 días. La regla de "hoy en la Argentina" pasa al módulo
liviano y la usan la API y la entrada.

### D3. Quién la sirve
`entrada.py` la lee en un hilo al arrancar. Para `GET /api/promos/vidriera` sin
parámetros la responde mientras `main` no tenga la suya en memoria, aunque ya
esté importado (el cálculo termina ~8 s después). Si la lectura sigue en curso,
el pedido la espera hasta 2 s.

### D4. Quién la escribe
La API, dentro del cálculo de la vidriera, para que haya un pedido en curso y la
CPU no esté recortada. Primero compara con la guardada: si la de hoy es igual, no
calcula mañana ni escribe. Cuando hay que escribir, el cálculo suma ~3 s.

### D5. Renovación diaria
El pipeline diario, haya o no datos nuevos, hace `curl` a la vidriera al final,
con `?renovar=1`: la entrada solo responde la guardada sin parámetros, así que
este pedido espera a la API y la CPU sigue disponible mientras calcula y guarda.
Sin eso recibiría la guardada y no se renovaría. No se usa Cloud Scheduler. Si el pipeline no corre dos días, vuelve el
comportamiento actual.

## Risks / Trade-offs

- Con datos nuevos a media jornada, la guardada puede quedar un rato con los
  anteriores → se reescribe en el próximo cálculo; la API ya puede tardar hasta
  6 h en releerlos (`TTL_CACHE_SEGUNDOS`).
- Si el pipeline encuentra una instancia caliente, guarda la de esa memoria → se
  corrige en el siguiente arranque.
- La cuenta del servicio es la de dbt → el permiso se da solo sobre este bucket.
- Operaciones de escritura: una por cambio de datos o de día, lejos del cupo
  gratis mensual.

## Migration Plan

Crear bucket y permiso, desplegar con `--no-traffic --tag nueva`, pedir
`/api/health` y la vidriera con `?renovar=1` (la deja guardada), y pasar el tráfico.
Volver atrás: quitar `BUCKET_VIDRIERA`.

## Open Questions

Ninguna que bloquee.
