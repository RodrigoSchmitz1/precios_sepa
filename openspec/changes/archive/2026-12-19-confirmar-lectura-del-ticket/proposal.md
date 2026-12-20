# Proposal

## Why

El 18-12 Gemini 3.5 Flash-Lite corrió los nombres un renglón en un ticket de DIA y la suma igual cerró con el total: ningún control automático lo detecta, solo la persona. La pantalla "Revisá el ticket" ya existe, pero no sirve para esto: muestra el nombre del producto vinculado en vez del texto leído, no deja ver la foto, no permite corregir un renglón (solo sacarlo) y "Guardar" queda al final de la lista. Es requisito antes de prender la lectura de tickets.

## What Changes

- La revisión pasa a ser una pantalla corta: súper, fecha y total arriba, los renglones en el orden del ticket y **"Está bien, guardar"** siempre a la vista, a un toque.
- Cada renglón muestra **el texto leído del ticket** y su importe; el producto reconocido va debajo, como dato secundario.
- La foto leída se puede ver y ampliar desde la revisión, para comparar. Sigue sin guardarse.
- Tocar un renglón permite corregir nombre, cantidad e importe, pasarlo a descuento o sacarlo. Se puede agregar un renglón que faltó y sacar o corregir un descuento.
- **Correr los nombres**: desde un renglón, subir o bajar un lugar los nombres sin mover los importes, con deshacer. Es el arreglo del caso medido.
- Si la fecha no se pudo leer, la pantalla lo dice en vez de poner la de hoy en silencio.

Fuera de alcance: volver a vincular con SEPA un nombre corregido a mano, la tarjeta corta de otros comercios (ya muestra comercio, fecha y total), puntos, y cualquier detección automática del corrimiento. Sin rachas, niveles ni insignias.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `mis-gastos`: cambia "Revisar antes de guardar" y se suman requisitos para comparar con el papel, corregir renglones y correr nombres.

## Impact

- Solo frontend: `frontend/src/components/gastos/CargarTicket.tsx` (la revisión pasa a su propio archivo), utilidades nuevas para editar renglones, tests y `frontend/e2e/ticket.spec.ts`.
- En la API, solo la limpieza de la lectura: la columna "(21,00)" del IVA no forma parte del nombre (se vio al probar con tickets reales). Sin cambios en el pedido a Gemini ni en los marts. **Costo cero en BigQuery** y ninguna llamada nueva a Gemini.
