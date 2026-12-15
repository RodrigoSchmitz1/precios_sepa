## Why

Cuando un producto no tiene tabla, hoy hay que copiarla del envase campo por campo: calorías, proteínas, hidratos, grasas, y si se quiere, azúcares, saturadas, fibra y sodio. Fitia y las apps grandes cobran el premium por escanear o cargar productos. Changuito ya lee tickets con IA y puede leer la tabla del envase de la misma forma, gratis. Además, cada tabla leída puede alimentar las tablas compartidas, así que la base crece con el uso.

## What Changes

- En el formulario de producto propio aparece "Sacar foto de la tabla". La API manda la foto a Gemini, que devuelve los valores, la base (cada 100 g, 100 ml o por porción con sus gramos) y el nombre si se lee.
- El formulario se completa con lo leído y el usuario lo revisa antes de guardar. La validación es la de siempre: si la tabla no cierra, se dice cuál regla falla.
- Si la foto no se entiende, se dice y el formulario queda para completar a mano.
- La foto no se guarda: llega, se lee y se descarta, igual que los tickets.
- Hay topes por IP y por día, compartidos con la lectura de tickets, y el mismo interruptor.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `registro-de-comidas`: el producto propio se puede cargar desde una foto de la tabla del envase.

## Impact

- API: `api/tabla_del_envase.py`, con el pedido a Gemini, la limpieza de la respuesta y la base; `POST /api/nutricion/leer-tabla` en `main.py`; reusa `tickets.Topes` y `achicarFoto`; tests con lecturas falsas.
- Frontend: `components/comidas/FormularioProducto.tsx` (botón, estado de lectura y campos completados) y `api/client.ts`.
- Costo: un pedido a Gemini por foto, dentro de los topes que ya se usan para los tickets. Sin BigQuery.
- Fuera de alcance: la foto de un plato de comida (otro change, más adelante) y leer la lista de ingredientes u octógonos.
