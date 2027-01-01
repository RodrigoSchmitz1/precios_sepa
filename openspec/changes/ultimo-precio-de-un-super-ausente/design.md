## Context
`int_precio_producto_cadena` guarda 14 días y el crudo 3, así que el 19/12 ya no está en BigQuery. `historico_precio_producto` es permanente, pero guarda solo los cambios: no dice qué vendía Coto el 19 ni trae sucursales u ofertas. El ZIP del 19/12 está en `%USERPROFILE%\respaldo_sepa`, que conserva 60 días.

`historico_cadenas_ausentes` ya dice quién falta y desde cuándo, y la API lo manda en `ausentes`. Hoy el front lo usa para explicar por qué no hay nada (`textoDeAusente`).

Medido en Coto del 1 al 19/12: a 14 días cambió el 12,8 % de los precios, 9,6 % en más de 5 %.

## Goals / Non-Goals

**Goals:**
- Que un súper que falta se pueda usar igual, sabiendo de qué día es cada precio.
- Que un precio viejo no pueda ganar una comparación, ni por error.

**Non-Goals:**
- Subir `dias_maximos_arrastre`: sus precios volverían a competir como si fueran de hoy.
- Arreglar SEPA o leer la tienda online de Coto.

## Decisions

**Los precios viejos van en una lista aparte.** En el índice de la API cada producto suma `precios_viejos`, separado de `precios`. Todo lo que compara lee `precios`, así que no hay que acordarse de filtrar en cada lugar. Solo lo leen las pantallas que los muestran. Un producto que vende solo Coto entra al índice con `precios` vacío: hay que revisar que nada suponga al menos uno.

**El archivo sale del ZIP y las reglas siguen en dbt.** Un script de ingesta sube las filas de esa cadena a `sepa.productos_de_ausentes` con un trabajo de carga, que no gasta cuota. Dos modelos, `ultimos_precios_de_ausentes` y `ultimas_promos_de_ausentes`, usan las mismas macros que los de siempre (mediana, nombre, tamaño, promo válida) para no escribir las reglas dos veces. Se calculan solo si cambió quién falta o su fecha.

**La fecha de fin se lee en la leyenda, y se compara al servir.** El modelo guarda `vigente_hasta`; la API filtra con la fecha de hoy. Así una oferta vence sola aunque no haya corrida.

**60 días, los mismos del respaldo.** `dias_maximos_aviso_ausente` pasa de 30 a 60 y pasa a valer para las dos cosas. Con 30, Coto desaparecería el 18/1 sin explicación.

**Mi compra.** El súper que falta va después de los que están al día y se puede elegir para armar la compra. Nunca es "Te conviene", ni en la división en dos súper.

**Inicio y Ofertas.** La pestaña de Coto deja de estar vacía: primero sus ofertas vigentes y después productos comunes a precio de lista. En "Todos" no aparece: ahí se comparan ofertas de hoy.

**El cartel es una sola frase,** en `utils/cadenasDeOtroDia.ts`, que reemplaza a `textoDeAusente`. Si la API no trae precios de esa cadena, queda el texto de ahora.

## Risks / Trade-offs

- **Alguien llega a la caja con un precio viejo** → la fecha está antes del primer precio y al lado de cada uno en las comparaciones.
- **Más memoria en la API** → unas 15.000 filas contra 247.000. Se mide antes y después.
- **Otro cambio está tocando Inicio (`aviso-de-promo-bancaria`)** → ese cambio dice "hoy no hay precios de Coto"; al unirlos, con precios viejos se ofrece armar la compra y se dice la fecha.
- **El 19/12 sale del respaldo el 17/2** → la tabla ya lo tiene cargado.

## Migration Plan
1. Archivar `avisar-cadena-ausente`.
2. Cargar el 19/12 de Coto a mano con el script y correr los dos modelos, con la estimación a la vista y OK de Rodrigo.
3. Actualizar la carpeta principal: la ingesta corre desde ahí.
4. Publicar API y app juntas.

Volver atrás: vaciar las dos tablas; queda el cartel de ahora.
