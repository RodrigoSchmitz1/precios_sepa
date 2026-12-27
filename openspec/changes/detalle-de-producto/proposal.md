# Detalle de producto con estilo nuevo

## Why

El detalle responde "¿dónde sale menos y cuánto?", pero lo dice en un titular largo, una tira de puntos, cuatro cifras, un rango y una lista, y no muestra el producto. Sumarlo a la compra queda en el medio de todo eso. Es una de las últimas pantallas sin el estilo nuevo, y se llega a ella desde casi toda la app.

## What Changes

La referencia visual es `docs/maquetas/producto-estilo/index.html`, aprobada el 26-12-2026.

- **El producto grande, su precio y dónde está**, arriba de todo. Si una oferta cerca gana, el precio grande es el de la oferta, con la sucursal, la distancia y hasta cuándo vale.
- **"Sumar a mi compra" en la primera pantalla.** Después de sumarlo, el mismo lugar cambia la cantidad.
- **Una sola comparación:** una lista donde cada barra es cuánto más se paga contra el precio de arriba. Reemplaza a la tira de puntos, las cuatro cifras y el rango del país.
- **Las cadenas con el mismo precio van juntas**, aunque sean de empresas distintas.
- **El resto del país y los mayoristas**, plegados con su precio más bajo a la vista.
- **La nutrición en cuatro números**, con la tabla completa a un toque.
- **Lo que pagaste la última vez**, de los tickets guardados en el teléfono.
- **Volver lleva a la pantalla de la que se vino**, no siempre a Mi compra.

Fuera de alcance: cómo se calculan los precios, las promos y las alternativas; la ficha chica de Mi compra; avisar que Coto dejó de venir en SEPA, que va en un change propio.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `mismo-producto`: la respuesta de arriba, la lista con barras, sumar, la última compra y volver.
- `promos`: la oferta cerca que gana pasa a ser el precio grande.
- `historia-de-precio`: el cambio se dice más corto y en filas agrupadas.
- `avisos-de-oferta`: el botón del detalle es más corto.
- `compartir`: qué frase se comparte, porque ya no hay un titular.
- `nutricion`: cuatro números a la vista y el resto plegado.

## Impact

- **Frontend:** `MismoProductoPage`, `NutricionDelProducto`, `BloqueMayoristas`, `BotonAvisame`, `Layout` (el encabezado en el celular) y componentes nuevos en `components/producto/`.
- **API y BigQuery:** nada. No hay pedidos nuevos ni datos nuevos que salgan del teléfono.
- **Sin dependencias nuevas** ni de otros changes: `terminar-la-compra` ya está en `main`.
