# Design

## Context

El precalentado carga de a uno, en una vCPU: mapa, zonas, vidriera, Mismo producto y sucursales (ver `_arrancar_precalentado` en `api/main.py`). En la 00094, en frío: imports 2,2 s, mapa a los 6,8 s, vidriera a los 10,1 s, Mismo producto a los 25,6 s y sucursales a los 31,8 s.

Medido en la PC el 13-12 (no son los tiempos de Cloud Run):

| Paso | Mismo producto | Sucursales |
|---|---|---|
| Leer el mart (255 mil / 490 mil filas) | 5,1 s | 5,0 s |
| Leer `mart_cambio_precio` | 2,4 s | |
| Armar el índice | 4,1 s | 0,4 s |
| Cargarlo ya armado (`marshal.loads` + `gunzip`) | 0,4 s | 0,07 s |
| Tamaño comprimido | 9,8 MB | 3,1 MB |

En el armado, `normalizar` y `palabras` son ~6,7 de 9,7 s (con el perfilador), casi todo recorriendo cada carácter para sacar tildes.

## Goals / Non-Goals

**Goals:** cumplir los umbrales del spec sin costo y sin cambiar ninguna respuesta.

**Non-Goals:** reordenar el precalentado; achicar los índices; guardar el índice del mapa (cambia con la fecha y las promos ya cumplen).

## Decisions

### D1. Primero, sacar tildes sin recorrer el texto que no las tiene
Si el texto es ASCII (`str.isascii()`), `normalizar` se saltea la descomposición. No suma infraestructura y ayuda también cuando no hay índice guardado (la primera instancia después de cada corrida). Se mide antes de seguir. Alternativa descartada: normalizar en dbt, porque duplica la regla del buscador.

### D2. Guardar el índice armado con `marshal` comprimido
El índice son tipos básicos, `marshal` lo carga 10 veces más rápido que armarlo y no ejecuta código al leer, a diferencia de `pickle`. Su formato depende de la versión de Python: por eso la clave incluye la revisión. Alternativas descartadas: JSON (pierde conjuntos y tuplas, y carga más lento) y meter el índice en la imagen (queda viejo al día siguiente).

### D3. La clave es la revisión y la fecha de modificación de las tablas
`get_table` devuelve `modified` sin consultar (gratis). El objeto es `indices/<revision>/<nombre>` con esas fechas adentro; si no coinciden con las actuales, se descarta. No hace falta borrar nada a mano: el bucket borra a los 7 días.

### D4. Guarda quien arma, y el pipeline lo provoca
Igual que la vidriera: la instancia que arma un índice lo guarda. El paso diario del workflow suma un pedido que espera los dos índices, para que se guarden con un pedido en curso (sin pedidos, Cloud Run recorta la CPU). Si una instancia caliente tiene el índice en caché de antes de la corrida, no lo guarda con las fechas nuevas: la clave se toma al leer, no al guardar.

El pedido es `GET /api/datos/indices`: si las fechas de las tablas cambiaron desde que se cargó lo que hay en memoria, lo recarga (y guarda); si no, no hace nada, así que repetirlo no cuesta.

## Risks / Trade-offs

- [Pico de memoria al serializar ~48 MB] → medir en local y en Cloud Run; el máximo medido hoy es 48 % de 1 GiB.
- [Cargado con `marshal` ocupa más que armado] → medirlo antes de desplegar.
- [Las estimaciones son de la PC] → el umbral se comprueba en producción; con los números de la PC, la búsqueda quedaría cerca de 18 s.
- [Primera instancia tras datos nuevos sin índice guardado] → arma como hoy, ayudada por D1.

## Migration Plan

Desplegar sin tráfico, pedir los índices para que se guarden, comprobar los objetos y pasar el tráfico (`DEPLOY.md`). Para volver atrás: sacar `BUCKET_VIDRIERA` apaga también la vidriera; alcanza con volver a la revisión anterior.
