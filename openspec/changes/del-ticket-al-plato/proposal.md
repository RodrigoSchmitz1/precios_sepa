# Proposal

## Why

La foto del plato hace que Changuito pague una lectura de Gemini cada vez que alguien come, y Fitness va a ser gratis: es el único costo que crece todos los días sin traer ingresos. Lo que sí vale plata es el ticket del súper. Si lo que compraste aparece listo para anotar cuando comés, una sola foto del ticket registra el gasto y deja cargada la comida de la semana. Así Fitness empuja a subir tickets en vez de gastar en fotos (decisión de Rodrigo del 16-12, ver la memoria "Modelo de ingresos").

## What Changes

- **Lo que compraste** en "Anotar": los productos de los tickets de los últimos 14 días que están vinculados a SEPA y tienen tabla válida aparecen primero, con nombre, tamaño, calorías y proteínas del envase. Un toque elige el producto con porciones de **¼, ½, ¾ o el paquete entero**, o gramos a mano.
- La anotación toma **el precio que pagaste en ese ticket**, sin cargar "Tu precio" a mano.
- Lo que ya comiste de un paquete se descuenta: cuando sumás el paquete entero (por la cantidad comprada), deja de aparecer. Muestra "te queda la mitad" de forma aproximada.
- **Acción rápida "Del súper"** en Hoy, en lugar de la foto del plato. Se ve solo si hay productos para anotar.
- Al guardar un ticket, Mis gastos dice cuántos productos quedaron listos para anotar en Fitness.
- **BREAKING:** se quita la **foto del plato**, es decir el botón, la pantalla, `POST /nutricion/leer-plato` con imagen y sus pruebas. Se mantienen:
  - contar el plato con palabras, sin foto;
  - las preguntas de aclaración, corregir con palabras, tus comidas de siempre y tus porciones, que ahora parten del texto;
  - la base de 85 platos en el buscador;
  - la foto de la tabla nutricional, para un producto sin tabla.
- Las anotaciones viejas con `desde: "foto"` siguen siendo válidas. Las nuevas desde un ticket se marcan `desde: "ticket"`.
- El change `foto-del-plato`, que quedó sin archivar, se archiva como reemplazado. Sus tareas de medir 10 fotos reales ya no hacen falta.

Fuera de alcance: escanear la heladera, cosas sin vincular a SEPA o sin tabla (se ofrece cargar la tabla, como hoy), vender o mandar al servidor lo que se come, y gastos compartidos (ya existe).

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `registro-de-comidas`:
  - nuevo requisito "Lo que compraste", con porciones de paquete, precio del ticket y lo que queda;
  - "Contar el plato con palabras" pasa a ser solo texto;
  - los escenarios de preguntas, corregir, comidas de siempre y porciones dejan de suponer una foto.
- `fitness`: "Acciones rápidas a la vista" cambia "Foto del plato" por "Del súper".
- `mis-gastos`: al guardar un ticket, la página dice cuántos productos quedaron para anotar en Fitness.

## Impact

- **Frontend:**
  - archivo nuevo `utils/loQueCompraste.ts`, que arma la lista con los gastos guardados en el teléfono;
  - `components/comidas/Anotar.tsx` (sección nueva y sin foto);
  - `components/fitness/AccionesRapidas.tsx`;
  - `TicketRecienLeido.tsx` o el guardado del ticket;
  - borrar `components/comidas/FotoDelPlato.tsx` y su test;
  - `api/client.ts` (sacar `leerPlato` con imagen);
  - tipo de anotación (`desde`).
- **API:**
  - `POST /nutricion/leer-plato` deja de aceptar imagen y queda solo con texto (o pasa a otra ruta);
  - `api/foto_del_plato.py` se reduce al texto;
  - `api/espacio.py` acepta `desde: "ticket"`;
  - los datos nutricionales del producto salen del índice que ya está en memoria, sin consultas a BigQuery.
- **Costos:** baja el gasto en Gemini: se van las fotos de platos y queda el texto, que es mucho más barato y opcional.
- **Coordinación:** hay trabajo de otra sesión sin commit (ayudante-fitness) en `Hoy.tsx`, `client.ts` y `espacio.py`. Hay que tocarlos sin pisar lo ajeno.
