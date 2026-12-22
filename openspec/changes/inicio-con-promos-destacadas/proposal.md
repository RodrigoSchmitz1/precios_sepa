# Proposal

## Why

Fitness y Gastos quedaron con una pieza fuerte cada uno, e Inicio, que es lo primero que se ve, es la pantalla más quieta de la app. Rodrigo aprobó el 22-12-2026 la maqueta `docs/maquetas/inicio-estilo/index.html`: la cinemática del carrito lleva a la mejor promo en grande, que cae y rebota, y abajo sigue el formato de hoy.

La regla que pidió: el efecto innovador va en unas pocas promos destacadas. Quien está en Carrefour y quiere mirar todo lo que tiene descuento lo hace con un diseño sobrio.

## What Changes

- **Promos destacadas arriba.** Hasta 6 del súper elegido, de a una: el producto recortado delante del descuento gigante, sobre el violeta, con nombre, precio y "Agregar". Al llegar y al cambiar de súper caen y rebotan; se pasan con el dedo.
- **La bienvenida pasa a ser el comienzo de la página.** Es la misma cinemática del carrito, una sola vez por teléfono. Al deslizar, la promo sube por encima, sin tocar "Ver las promos".
- **Abajo, el formato actual.** Buscador, el ahorro del mes en una fila, más promos en tarjetas, "Ver todo lo de…" y "Todas las ofertas".
- **El ahorro deja de ser lo primero.** La cifra grande sobre violeta pasa a una fila debajo del buscador.
- **"Ver todo lo de…" con las mismas tarjetas, quietas,** en dos columnas y con foto en el celular. Conserva filtros, buscador, los dos órdenes y "Avisame".
- **Fotos más grandes solo para las destacadas,** y recorte del fondo en el teléfono. Si el recorte no es confiable, la foto va entera sobre una tarjeta blanca.

Queda fuera:

- El efecto de vidriera curvada, que va a Comunidad en otro cambio.
- La figurita que se despega y vuela a Mi compra.
- La computadora, `/ofertas`, la ficha por dentro y las páginas de categoría.
- Qué promos se eligen como destacadas: lo decide la API como hoy.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `portada`: la primera pantalla del celular pasa a ser la de las promos destacadas; cambian el orden, la frase del ahorro, las promos de Inicio y la bienvenida.
- `estilo-visual`: el movimiento permite un rebote más largo, solo en las promos destacadas.
- `fotos-de-producto`: un segundo tamaño de foto, y el recorte del fondo.
- `promos`: se agrega que la página de cada súper muestre tarjetas con foto en el celular.

## Impact

- **Frontend**: `components/portada/`, `pages/PromosPage.tsx`, `pages/PromosSuperPage.tsx`, `components/ListadoPromos.tsx`, `components/Layout.tsx`, `BarraCelular.tsx`, `utils/urlFoto.ts` y sus tests. Sin dependencias nuevas.
- **API**: `api/fotos.py` y `GET /api/fotos/{id}`, con un tamaño opcional. La vidriera no cambia. Cero consultas a BigQuery.
- **e2e**: `ciclo.spec.ts` toca "Saltar" en la bienvenida.
- **Orden**: `estilo-nuevo-e-inicio` se archiva antes, porque este cambio modifica requisitos que ese agrega. No toca los archivos de `ticket-con-estilo-nuevo`, Gastos ni Fitness.
- **Deploy**: API y app van juntas.
