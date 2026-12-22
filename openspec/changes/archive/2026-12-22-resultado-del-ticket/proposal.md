# Proposal

## Why

La guía del rediseño (https://claude.ai/artifact/2T1PKw6u4jwr1xwGPUNpbJ) pone el resultado del ticket como el momento de mayor emoción de la app: "tiene que sentirse como un premio". Hoy es un panel más dentro de Mis gastos: el ahorro aparece después de hasta casi 5 segundos de animación, entre desgloses y links. Los puntos se anuncian en otro lugar, debajo del botón de la foto, y la oferta de compartir contradice la regla "nada de compartir sin premio".

## What Changes

- **Pantalla completa.** Al guardar un ticket de súper con foto, el resultado tapa la pantalla (en la computadora, una columna centrada) y se cierra con "Listo".
- **La lectura animada dura 2 segundos como mucho**, sin importar cuántas líneas tenga el ticket. Se sigue pudiendo saltear.
- **Tres partes que entran una después de otra, sin tocar nada:**
  1. **Tu ahorro:** la cifra grande, contando hacia arriba, con un solo brillo. Debajo, la frase de la cadena más barata y un gráfico de tres barras: la más cara de tu zona, lo que pagaste y la más barata.
  2. **Tus puntos**, solo con los puntos prendidos: "+7 puntos Changuito", o por qué ese ticket no sumó.
  3. **"También quedaron tus gastos y tus comidas"**, con un toque para verlos.
- **El desglose del ahorro** (zona, promos de góndola, banco) y "¿Cómo se calcula?" quedan juntos, a un toque.
- **El mensaje de puntos se muda** desde debajo del botón de la foto a esta pantalla. Si la persona la cierra antes de que llegue la respuesta, el mensaje aparece donde está hoy.
- **Sin zona elegida**, un botón abre el selector ahí mismo, y al elegirla el ahorro se completa en la misma pantalla.
- **Se saca "Compartir mi ahorro" del resultado del ticket.** El cierre de mes en Tu mes lo conserva.

Fuera de alcance:

- La pantalla "Revisá el ticket" y el lector.
- El resultado de un ticket de otro comercio y el de un monto anotado a mano.
- Las reglas y la API de los puntos, y prenderlos.
- La barra de abajo, los iconos del resto de la app, la portada y Comunidad.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `ahorro-por-ticket`: el resultado pasa a pantalla completa con sus partes en orden, una única celebración corta, los puntos y el selector de zona. Se elimina la oferta de compartir.
- `mis-gastos`: "Ticket leído" tiene un tope de 2 segundos y termina en la pantalla del resultado.
- `compartir-mi-ahorro`: la oferta deja de existir por ticket y queda solo en el cierre de mes.

## Impact

- **Frontend:** `components/gastos/TicketRecienLeido.tsx` (se rehace), `components/gastos/CargarTicket.tsx` (avisa el resultado de los puntos), `pages/GastosPage.tsx` (lo pasa a la pantalla), `utils/ofertasDescartadas.ts` (se va la parte de tickets) e `index.css` (animaciones).
- **Tests:** `TicketRecienLeido.test.tsx`, el bloque "ticket leído" de `GastosPage.test.tsx` y `e2e/ticket.spec.ts`.
- **API, pipeline y BigQuery:** sin cambios ni consultas nuevas.
- **Dependencias:** ninguna nueva.
- **Otras sesiones:** hay otra trabajando en la portada y Comunidad. Este cambio no toca esos archivos; en común quedan `index.css` y `GastosPage.tsx`.
