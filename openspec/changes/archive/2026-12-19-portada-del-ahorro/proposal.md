## Why

La app gana plata con los tickets, y la gente los sube si siente que ahorra. Hoy la portada abre con un título, un buscador y promos: no dice en un segundo cuánta plata puede ahorrar quien la mira. El documento "Changuito: estrategia y próximos cambios" (19-12) pide que la narrativa sea el ahorro: un número en pesos, propio.

## What Changes

- La primera pantalla del celular queda con tres cosas: una cifra en pesos, "Hoy conviene" y el botón para subir el ticket.
- **La cifra** dice "Este mes ahorraste $ X" si en el mes hay ahorro anotado (descuentos de tickets y promos del banco). Si no, "Esta semana podés ahorrar $ X en tu zona": la cadena más barata de la zona contra la más cara, con la lista propia; sin lista, con la canasta básica de una semana (la mensual por adulto dividida 4,3).
- **"Hoy conviene"**: tres promos fuertes del día cerca de la persona, cada una con la promo de banco o billetera que vale hoy en esa cadena.
- **El botón** de ticket, con la frase "Sacale foto al ticket: te decimos cuánto podías ahorrar y sumás puntos".
- El buscador, el resto de las promos, el ejemplo de "Mismo producto" y el mapa bajan. Gastos y Fitness siguen a un toque como motivos para volver.
- La tarjeta "tu compra" actual se integra en la cifra: deja de comparar con la siguiente cadena y compara con la más cara.

Fuera de alcance: guardar el ahorro por ticket contra el súper más caro (`ahorro-por-ticket`), puntos (`puntos-changuito`), prender la lectura de fotos, rachas, niveles e insignias.

Riesgo aceptado por Rodrigo (19-12): la frase se publica completa aunque la lectura de fotos está apagada y los puntos todavía no existen.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `portada`: cambia qué se ve primero, qué compara la tarjeta de tu compra y dónde quedan promos, buscador y ejemplo.

## Impact

- Frontend: `components/Presentacion.tsx`, `components/TarjetaTuLista.tsx`, `pages/PromosPage.tsx`, `components/VidrieraPromos.tsx` y utilidades nuevas para la cifra y "Hoy conviene", con sus tests.
- Sin cambios de API ni de pipeline. Cero consultas nuevas a BigQuery: se usan la vidriera, la cotización de la lista, la canasta y las promos bancarias que la portada ya pide.
- `docs/DECISIONES.md`.
