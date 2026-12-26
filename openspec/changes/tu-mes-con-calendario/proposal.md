# Tu mes con un solo calendario

## Why

Ver cuánto ahorró es la razón para volver a cargar un ticket, y hoy Tu mes lo muestra segundo y en chico. Además reparte el mes en bloques separados (el gráfico del presupuesto, los próximos 7 días y los días con compras) que hablan de las mismas fechas. El menú "Más" es una lista de nombres que obliga a entrar para saber algo.

## What Changes

La referencia visual es `docs/maquetas/mes-estilo/index.html`, aprobada el 25-12-2026.

- **El ahorro primero**, el del mes, con sus partes en bloques y compartir al lado de la cifra. Se puede ver también el acumulado.
- **Un solo calendario** con las compras y lo que viene. Tocar un día muestra su detalle. Reemplaza al gráfico del presupuesto y a la lista de 7 días con días vacíos.
- **El presupuesto en una frase**, y se cambia ahí mismo.
- **Dos comparaciones** en lugar de tres bloques: lo que en otro súper salía menos y cómo viene el mes contra el anterior.
- **Quien recién llega** ve solo cómo empezar.
- **El menú "Más"** abre con Tu mes, Tarjetas y Tu hogar, que ya dicen su dato. Lo de consulta queda abajo.

Fuera de alcance: cambiar cómo se calcula el ahorro, el ritmo o la semana habitual; las pantallas a las que lleva el menú.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `tu-mes`: el orden de la pantalla, el calendario, las comparaciones y el primer uso.
- `navegacion`: el contenido del menú "Más".
- `socios-fundadores`: el distintivo va al pie de Tu mes.

## Impact

- **Frontend:** `TuMesPage`, `utils/tuMes.ts`, `MenuMas`, `utils/secciones.ts`, `utils/ahorroImagen.ts`, y la hoja de anotar de Gastos, que acepta una fecha.
- **API y BigQuery:** nada. No hay pedidos nuevos ni datos nuevos que salgan del teléfono.
- **Depende de** `terminar-la-compra`, que cambia la barra. Sin dependencias nuevas.
