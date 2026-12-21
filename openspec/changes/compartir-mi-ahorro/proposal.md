# Proposal

## Why

El ahorro en pesos es la narrativa de Changuito, y `ahorro-por-ticket` (archivado el 19-12) ya lo guarda y lo suma. Pero hoy la única forma de contarlo es un botón "Compartir" chico, al fondo del bloque de ahorro de Tu mes, con la cifra acumulada "desde diciembre". Una frase corta en un chat de WhatsApp ("Ahorré $ 38.400 este mes con Changuito") es la forma más barata de que alguien nos conozca, y el momento en que la persona más quiere decirlo es justo después de un ticket que le ahorró mucho o cuando se cierra el mes. No hay premio ni juego: es decirle a alguien lo que a uno le pasó.

## What Changes

- La imagen de ahorro que ya existe (cuadrada, degradé de la marca, cifra grande) pasa a poder decir **"este mes"**: "Ahorré $ X en diciembre con Changuito". La versión acumulada "desde diciembre 2026" se conserva para el botón que ya está en Tu mes.
- **Se ofrece en dos momentos**, con una sola línea y un botón, sin ventanas que tapen la pantalla:
  - **Después de guardar un ticket** cuyo ahorro llega a un mínimo, dentro de la tarjeta "Ticket guardado".
  - **Al cerrar el mes**: en los primeros 5 días del mes siguiente, arriba de Tu mes, con el total del mes que terminó.
- Cada oferta tiene "Ahora no", que se recuerda en el teléfono: no vuelve a aparecer por ese mes ni por ese ticket.
- En Tu mes, "Compartir" sube junto a la cifra del ahorro (hoy está al final del bloque) y se vuelve un botón de verdad.
- El mínimo para ofrecer es una sola constante que leen el texto, la lógica y los tests.
- La imagen no lleva datos personales: solo "Changuito", la frase, la cifra, el mes y el enlace del sitio.

Fuera de alcance:

- **Puntos.** `puntos-changuito` agrega una línea de puntos a la tarjeta del ticket; la imagen no los menciona.
- Compartir con premios de marcas, links de invitación con código o seguimiento de quién llegó por cada imagen (sería un dato nuevo y pide AAIP).
- Rachas, niveles, insignias, confeti o cualquier celebración.
- Una imagen distinta por cadena, producto o categoría.
- Recalcular o tocar el cálculo del ahorro: se usa el que ya hay.

## Capabilities

### New Capabilities
- `compartir-mi-ahorro`: la imagen del ahorro del mes, qué dice y qué nunca dice, y los dos momentos en que se ofrece.

### Modified Capabilities
- `tu-mes`: "Lo que Changuito te ayudó a ahorrar" pasa a ofrecer compartir junto a la cifra, y suma la oferta al cierre del mes.
- `ahorro-por-ticket`: el resultado de un ticket con ahorro alto ofrece compartir.

## Impact

- Solo frontend: `utils/ahorroImagen.ts` (variante del mes), `utils/tuMes.ts` (ahorro de un mes y regla de cuándo ofrecer), `components/gastos/TicketRecienLeido.tsx`, `pages/TuMesPage.tsx`, y el almacenamiento local de lo descartado.
- API: sin cambios. **Ninguna consulta a BigQuery**: todo sale de los gastos que ya guarda el teléfono.
- Privacidad: la imagen se arma en el teléfono y sale solo si la persona elige dónde mandarla; no se sube nada a Changuito. La página `/privacidad` no cambia.
- Depende de `ahorro-por-ticket` (archivado): usa `ahorroDelTicket` y el ahorro guardado con cada gasto.
