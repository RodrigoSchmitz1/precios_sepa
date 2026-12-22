# Proposal

## Why

El resultado del ticket ya funciona a pantalla completa (`resultado-del-ticket`), pero con la letra, los colores y los iconos anteriores. Cuando Inicio cambie con `estilo-nuevo-e-inicio`, esta pantalla va a parecer de otra app, y es la que más tiene que lucirse.

**Referencia visual:** `docs/maquetas/estilo/index.html#ticket` (también en https://claude.ai/artifact/DnJC8619Ep4CA7fL1uk9de). Reemplaza en lo visual a `docs/maquetas/resultado-del-ticket.html`.

**Depende de `estilo-nuevo-e-inicio`:** usa sus tokens, su letra de cartel y sus iconos.

## What Changes

- **La cifra del ahorro** va con letra de cartel y en lima. Las barras usan los colores de la maqueta.
- **El papel se queda.** Al terminar la lectura, el papel del ticket baja y pasa a ser la parte de abajo, con los puntos, el gasto y Fitness. Hoy desaparece y queda solo un talón arriba.
- **Fondo índigo pleno**, sin el brillo violeta, y el papel blanco también en modo oscuro.
- **Iconos** del juego nuevo en lugar de los dibujados a mano y del "✓".
- **"Listo"** pasa al violeta de la marca, fijo abajo sobre el papel.

Fuera de alcance:

- Las reglas ya implementadas: tiempos de lectura y de espera, una sola celebración, cuándo se muestran los puntos, elegir la zona, el foco y Escape.
- Los textos, salvo la división en dos zonas.
- Prender la lectura de fotos en producción: hasta entonces esta pantalla no se ve ahí.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `ahorro-por-ticket`: el papel del ticket sigue a la vista en el resultado, y el resultado sigue el estilo común.

## Impact

- **Frontend:** `components/gastos/TicketRecienLeido.tsx` e `index.css` (las animaciones del ticket).
- **Tests:** `TicketRecienLeido.test.tsx` y `e2e/ticket.spec.ts`, solo donde miran la forma.
- **Dependencias, API, pipeline y BigQuery:** sin cambios.
