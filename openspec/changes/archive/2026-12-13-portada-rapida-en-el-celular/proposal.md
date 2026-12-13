# Proposal

## Why

La portada tarda en la primera visita. Se midió en producción el 12-12-2026: la página queda lista en 1,2 s, pero `/api/promos/vidriera` tardó 3,5 s con la caché vacía y 0,23 s en la segunda visita. El mapa no es la causa, porque la portada no lo descarga.

En el celular, la tarjeta de ejemplo (Coca Cola 2,25 L, "+63 % según dónde lo compres") aparece sola al final de la página, después de 4.000 px de promos y sin título. Es el mejor gancho de la portada y hoy casi nadie llega a verlo.

## What Changes

- La vidriera nacional de promos y sus filas por súper se calculan al arrancar cada instancia de la API, y cada vez que llega un índice nuevo o cambia el día, en segundo plano. La primera visita deja de esperar ese cálculo.
- En el celular, la tarjeta de ejemplo pasa al primer tramo de la portada, debajo del buscador y de "¿Dónde te conviene tu compra?", en una versión de un renglón con una frase que la presenta. Deja de estar al final.
- Se mide y se deja escrito cuánto tarda la portada en frío y en caliente (celular y escritorio), con un umbral que se vigila en cada deploy.
- El mapa no se saca: se comprobó que no pesa en la portada. Se confirma que siga cargándose solo donde se usa.

## Capabilities

### New Capabilities
- `rendimiento-de-la-portada`: cuánto puede tardar la portada en la primera visita y qué se calcula antes de que llegue el visitante.

### Modified Capabilities
- `portada`: dónde va la tarjeta de ejemplo en el celular.

## Impact

- `api/main.py`: `_ciclo_de_vida` y la caché `_vidriera_nacional` (y la de filas por súper), que hoy se llenan con el primer pedido.
- `frontend/src/components/Presentacion.tsx`: el bloque `lg:hidden` del final que hoy muestra `TarjetaEjemplo`.
- `docs/DECISIONES.md`: tiempos medidos antes y después.
- Sin costo de BigQuery: el cálculo usa el índice que la API ya tiene en memoria.
