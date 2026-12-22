# Proposal

## Why

La guía del rediseño (https://claude.ai/artifact/2T1PKw6u4jwr1xwGPUNpbJ) pone el resultado del ticket como el momento de mayor emoción de la app: "tiene que sentirse como un premio". Hoy es un panel más dentro de Mis gastos: el ahorro aparece después de hasta casi 5 segundos de animación, entre desgloses y links. Los puntos se anuncian en otro lugar, debajo del botón de la foto, y la oferta de compartir contradice la regla "nada de compartir sin premio".

**Referencia visual:** `docs/maquetas/estilo/index.html#ticket` (también en https://claude.ai/artifact/DnJC8619Ep4CA7fL1uk9de). Es la fuente de tamaños, espacios, colores, textos y curvas de movimiento.

**Depende de `estilo-nuevo-e-inicio`:** usa sus iconos, su letra de cartel, el lima y Motion. Se implementa después.

## What Changes

- **Pantalla completa.** Al guardar un ticket de súper con foto, el resultado tapa la pantalla (en la computadora, una columna centrada) y se cierra con "Listo".
- **El ticket de papel es el efecto protagonista.** El papel sube con sus renglones, se lee, y vuelve a bajar: queda como la parte de abajo del resultado.
- **La lectura animada dura 2 segundos como mucho**, sin importar cuántas líneas tenga el ticket. Se sigue pudiendo saltear.
- **Tres partes que entran una después de otra, sin tocar nada:**
  1. **Tu ahorro:** la cifra grande, contando hacia arriba, con un solo brillo. Debajo, la frase de la cadena más barata y un gráfico de tres barras: la más cara de tu zona, lo que pagaste y la más barata.
  2. **Tus puntos**, solo con los puntos prendidos: "+7 puntos Changuito", o por qué ese ticket no sumó.
  3. **Dónde quedó:** el gasto en Mis gastos y los productos listos para Fitness, con un toque para verlos.
- **El desglose del ahorro** (zona, promos de góndola, banco) y "¿Cómo se calcula?" quedan juntos, a un toque.
- **El mensaje de puntos se muda** desde debajo del botón de la foto a esta pantalla. Si la persona la cierra antes de que llegue la respuesta, el mensaje aparece donde está hoy.
- **Sin zona elegida**, un botón abre el selector ahí mismo, y al elegirla el ahorro se completa en la misma pantalla.
- **Se saca "Compartir mi ahorro" del resultado del ticket.** El cierre de mes en Tu mes lo conserva.

Fuera de alcance:

- La pantalla "Revisá el ticket" y el lector.
- El resultado de un ticket de otro comercio y el de un monto anotado a mano.
- Las reglas y la API de los puntos, y prenderlos.
- La barra de abajo, los iconos del resto de la app, la portada y Comunidad.
- Prender la lectura de fotos en producción.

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
- **Dependencias:** ninguna más que las de `estilo-nuevo-e-inicio` (`motion` y `lucide-react`).
- **En producción:** la lectura de fotos está apagada, así que esta pantalla no se va a ver hasta que se prenda.
