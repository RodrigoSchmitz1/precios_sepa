# Tasks

## 1. Cálculo y datos

- [x] 1.1 Sumar `comparacion` opcional a `Gasto` y que la comparación devuelva la cadena completa más cara; armar la foto con sus umbrales (cobertura, 2 cadenas completas, 7 días). Verificar con tests en `comparacionTicket.test.ts`, uno por cada caso de "Cuándo no se compara".
- [x] 1.2 Sumar la parte de zona en `ahorroDelMes` y en `ahorroAcumulado`. Verificar con tests: las tres partes, diferencia negativa, reintegro no llegado y gastos viejos sin el campo.
- [x] 1.3 Guardar la foto al guardar un ticket de foto, completarla desde la cotización del mes si faltó y descartarla al editar líneas o total. Verificar con tests de `GastosPage`: con zona, sin zona, cotización caída y después disponible.
- [x] 1.4 Medir la regla con los tickets reales de `datos_privados/tickets/` en una zona: cuánto da la diferencia contra la más cara en % de cada ticket y qué cadena es. Verificar anotando el resultado en `docs/DECISIONES.md`; si algún ticket da un valor que no se explica por precios, frenar y mostrárselo a Rodrigo antes de seguir.

## 2. Pantallas

- [x] 2.1 Resultado en `TicketRecienLeido`: ahorro con sus partes, línea de la más barata, "Cómo se calcula", invitación a elegir zona y la línea de gastos y comidas. Verificar con tests de cada escenario de "Resultado después de cada ticket" y "Un ticket, gastos y comidas".
- [x] 2.2 Tercer renglón en "Lo que ahorraste" y rótulo "Ahorraste" en el panel de Mis gastos. Verificar con test que panel y bloque muestran el mismo total.
- [x] 2.3 En Tu mes, subir el bloque de ahorro, mostrar las tres partes con la cifra animada y actualizar "Cómo se calcula". Verificar con `TuMesPage.test.tsx` que la pantalla y la imagen para compartir dicen el mismo total.
- [x] 2.4 Actualizar el texto de privacidad. Verificar con `PrivacidadPage.test.tsx`.

## 3. Verificación

- [x] 3.1 Extender `e2e/ticket.spec.ts` con ticket falso: guardar y ver el resultado, y que Tu mes sume. Verificar que corre en local.
- [x] 3.2 Recorrer a 375 y 414 px el guardado de un ticket y Tu mes, sin desplazamiento horizontal. Verificar con capturas.
- [x] 3.3 Correr tests de frontend y lint, y confirmar en los logs locales que guardar un ticket no dispara consultas a BigQuery. Verificar que todo pasa.
