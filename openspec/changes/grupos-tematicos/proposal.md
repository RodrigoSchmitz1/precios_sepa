# Proposal

## Why

La comunidad de Changuito no tiene todavía nada visible. Rodrigo eligió, el 12-12-2026, empezar por grupos temáticos donde el comprador tiene una necesidad fuerte y es fácil darle seguimiento: Sin TACC, vegetarianos y veganos, proteicos y bajos en calorías, alimento para perros, pañales, cerveza y vino. Son también los grupos donde las marcas pymes van a querer estar más adelante (premios y concursos). Hoy cada producto de esos grupos ya está en SEPA, pero mezclado con todo lo demás.

## What Changes

- Siete grupos temáticos definidos en un solo archivo de datos. Cada grupo tiene sus categorías de SEPA y sus palabras que incluyen o excluyen productos.
- Una página por grupo (`/grupos/<id>`) con:
  - los productos del grupo más baratos en tu zona (o en el país);
  - las promos de hoy de esos productos cerca;
  - un botón "Sumarme" que guarda el grupo como tuyo.
- "Tus grupos" en la portada, debajo de las promos del día: los grupos a los que te sumaste primero y, si no hay ninguno, una tira para elegir.
- Al sumarse a un grupo se ofrece vigilar sus productos más comprados (los avisos de oferta que ya existen).
- Un cartel en cada grupo: "Las marcas de este grupo van a poder sumar premios para sus socios fundadores", enlazado a Tu historial.
- Para los grupos que dependen de la descripción (Sin TACC, vegetariano y vegano, proteico y bajo en calorías), la página dice cómo se eligieron los productos y que puede haber otros aptos que no lo dicen.

## Capabilities

### New Capabilities
- `grupos-tematicos`: qué es un grupo, cómo se eligen sus productos, qué muestra su página, cómo se suma un usuario y qué se dice sobre la precisión de cada grupo.

### Modified Capabilities
- `portada`: suma "Tus grupos" debajo de las promos del día.
- `navegacion`: el menú Más suma "Grupos".

## Impact

- `api/datos/grupos.json` (nuevo), `api/grupos.py` (nuevo, filtra el índice de mismo producto y las promos del índice del mapa, en memoria) y los endpoints `GET /api/grupos` y `GET /api/grupos/{id}`.
- Frontend: `GruposPage`/`GrupoPage` (diferidas), una sección en `Presentacion`/`PromosPage` y una entrada en `MenuMas.tsx`. Los grupos elegidos se guardan en `localStorage` y, con cuenta, en el espacio sincronizado.
- Sin BigQuery: todo sale de índices que la API ya tiene en memoria.
- Relación con `socios-fundadores` (el cartel enlaza a Tu historial): conviene implementarlo después.
