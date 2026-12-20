# Proposal

## Why

La narrativa de Changuito pasa a ser el ahorro: un número en pesos, propio, que crece. Hoy la comparación de un ticket contra la zona se calcula al abrirlo y se descarta, así que ese número no se puede acumular y, al guardar un ticket, la persona solo ve que cargó un gasto.

## What Changes

- Al guardar un ticket de súper leído desde foto, se calcula y **queda guardado con el gasto** cuánto salían esos productos en el súper más caro y en el más barato de la zona (precio de lista contra precio de lista).
- El **ahorro de un ticket** es: la diferencia contra el súper más caro de la zona, más los descuentos impresos, más la promo o el reintegro del banco. La parte de promos y banco sigue saliendo de los datos que ya se guardan.
- Después de guardar, la tarjeta "Ticket guardado" muestra el resultado con números: cuánto ahorraste, dónde salía menos ("En Coto este ticket te salía $ 2.300 menos") y que con esa foto también quedaron tus gastos y tus comidas.
- "Tu mes" muestra el **ahorro acumulado** con las tres partes, arriba en la página y animado al crecer.
- "Lo que ahorraste" y el panel de Mis gastos suman la misma tercera parte, para que el sitio no diga dos cifras de ahorro distintas.
- La página de privacidad dice que la comparación de cada ticket se guarda con el gasto.

Fuera de alcance:

- **Puntos.** El saldo, el tope diario y la antirrepetición son del change `puntos-changuito`, que depende de este. Ese change agrega la línea de puntos a la tarjeta del resultado y tiene que modificar la spec `socios-fundadores`, que hoy prohíbe mencionar puntos en su cartel.
- Compartir desde la tarjeta del ticket (`compartir-mi-ahorro`), la portada (`portada-del-ahorro`), la pantalla para confirmar la lectura (`confirmar-lectura-del-ticket`) y prender `FOTOS_DE_TICKETS` (`prender-lectura-de-tickets`).
- Recalcular tickets viejos: los precios de entonces ya no están.
- Rachas, niveles, insignias o celebraciones. Changuito Empresas no cambia y no recibe datos de tickets.

## Capabilities

### New Capabilities
- `ahorro-por-ticket`: cómo se calcula y se guarda el ahorro de un ticket y el resultado que se muestra al guardarlo.

### Modified Capabilities
- `tu-mes`: el ahorro acumulado incluye la diferencia contra el súper más caro guardada en cada ticket, y sube en la página.
- `mis-gastos`: "Lo que ahorraste en el mes" y "Panel del mes" suman esa misma parte; el aviso de Fitness pasa a formar parte del resultado del ticket.
- `privacidad`: la comparación de cada ticket se guarda con el gasto.

## Impact

- Solo frontend: `types`, `utils/comparacionTicket.ts`, `utils/ahorroDelMes.ts`, `utils/tuMes.ts`, `TicketRecienLeido`, `LoQueAhorraste`, `GastosPage`, `TuMesPage`, `PrivacidadPage`, `utils/ahorroImagen.ts` (misma cifra).
- API: sin cambios. Se usa la cotización de lista que ya existe, desde índices en memoria; **ninguna consulta a BigQuery**. La sincronización ya acepta el campo nuevo dentro del gasto.
- La tarjeta del resultado solo aparece con la lectura de tickets prendida (`FOTOS_DE_TICKETS`); hasta entonces se prueba con los tickets falsos locales.
