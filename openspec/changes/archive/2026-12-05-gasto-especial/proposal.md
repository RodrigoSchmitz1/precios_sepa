# Proposal

## Why

Un viaje con amigos o una salida grupal tiene sus propias cuentas: uno paga la cabaña, otro la nafta, otro el súper del viaje, y al final nadie sabe cuánto le debe a quién. Esos gastos no son del mes de la casa, así que cargarlos en Mis gastos ensucia el total y los análisis. Y los amigos no van a crearse una cuenta para anotar una cena.

Rodrigo pidió el 05-12 un "Gasto especial": un grupo de gastos aparte de los diarios, que se comparte con un link y en el que cada uno anota lo que pagó.

## What Changes

- **Crear un gasto especial** desde Mis gastos: un nombre ("Bariloche 2027") y los nombres de los participantes. Se crea en el servidor y devuelve un link para compartir (WhatsApp o copiar).
- **Sumarse con el link, sin cuenta.** Quien abre el link elige quién es de la lista o se suma con su nombre. El teléfono lo recuerda.
- **Anotar gastos** con descripción, monto, fecha, quién pagó y entre quiénes se reparte (todos por defecto, o algunos). Cualquiera con el link puede anotar, editar y borrar.
- **Saldo y cómo quedar a mano.** Cuánto puso cada uno, cuánto le tocaba y la menor cantidad de pagos para quedar a mano ("Juan le paga $ 12.300 a Sofía"). "Saldado" anota un pago entre participantes.
- **Aparte de los gastos diarios.** No suma al mes de Mis gastos, ni al saldo del hogar, ni a ningún análisis. Mis gastos solo muestra la lista "Tus gastos especiales", con los que creaste o abriste en este teléfono.
- **Cerrar el gasto especial** cuando terminó: queda para leer y no se pueden anotar más gastos (se puede reabrir).
- **Privacidad y abuso.** El link lleva una clave larga en la parte que no viaja al servidor (`#`). Quien tenga el link ve y edita, y la app lo dice al crear y al compartir. Topes de participantes, gastos y creaciones por día. Un gasto especial sin uso 180 días se borra. `/privacidad` lo explica.
- **Costo cero.** Firestore en su capa gratis a través de la API, con un documento por gasto especial (una lectura por apertura), compartiendo el tope diario de las cuentas. Interruptor `ESPECIALES_ACTIVOS`, apagado hasta que Rodrigo lo prenda.

**Fuera de alcance:**
- sumar mi parte a Mis gastos (otro change, si hace falta);
- monedas distintas del peso dentro de un mismo gasto especial;
- fotos de tickets dentro del gasto especial;
- ver los cambios al instante (se actualiza al abrir, al volver a la pantalla y con "Actualizar");
- anotar sin conexión.

## Capabilities

### New Capabilities
- `gasto-especial`: grupos de gastos compartidos por link, sin cuenta, con saldo y pagos para quedar a mano.

### Modified Capabilities
- `mis-gastos`: la lista "Tus gastos especiales" y el acceso a crear uno, sin sumar al mes.
- `privacidad`: qué se guarda de un gasto especial, quién lo ve y cuándo se borra.

## Impact

- API: módulo nuevo `api/especial.py` (rutas `/api/especiales/...`), con el almacén, los topes y el uso diario de `cuenta.py`; tests con el almacén en memoria.
- Frontend: página `/especial/:id` (perezosa), `utils/especial.ts`, componentes en `components/especial/`, tarjeta en Mis gastos; el saldo reutiliza `utils/saldoHogar.ts`.
- Cloud Run: variable `ESPECIALES_ACTIVOS` (se suma con `--update-env-vars`, sin pisar las de cuentas).
- BigQuery y dbt: sin cambios.
