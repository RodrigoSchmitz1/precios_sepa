# Proposal

## Why

Mis gastos y Tarjeta van a ser lo primero que prueben amigos y familia cuando se prenda la lectura de tickets. Hoy se ven como formularios y listas: un recuadro violeta con el total y abajo tarjetas blancas con barras de colores, párrafos ("Con tickets de dos meses vas a ver…") y una Tarjeta que abre con un formulario vacío. Funcionan, pero no transmiten que la app hace algo inteligente con tus datos. Rodrigo quiere que se vean más tecnológicas y llamativas, con la misma línea en las dos.

## What Changes

- Un lenguaje visual común para las pantallas personales (Mis gastos, Tarjeta y, más adelante, Socios fundadores):
  - un panel principal oscuro con la cifra grande animada;
  - indicadores en mosaico;
  - gráficos SVG propios con entrada animada;
  - una frase por bloque en lugar de párrafos;
  - esqueletos mientras carga;
  - respeto por "reducir movimiento".
- **Mis gastos:**
  - el panel del mes reúne total, presupuesto (anillo), lo que te ahorraste y lo que te tienen que devolver;
  - "En qué gastaste" pasa a un gráfico animado;
  - los bloques se reordenan por importancia y los que no tienen datos se pliegan en una línea;
  - al guardar un ticket leído hay una animación de "ticket leído" que muestra los productos vinculados con SEPA.
- **Tarjeta:**
  - cada tarjeta se ve como una tarjeta física dibujada, con el nombre, el cierre y lo que se paga este mes;
  - "Lo que viene" pasa a una línea de meses con barras;
  - sin tarjetas, se ve un ejemplo dibujado en lugar del formulario vacío, y el formulario se abre desde el ejemplo.
- Sin dependencias nuevas de gráficos: SVG y CSS sobre Tailwind.

## Capabilities

### New Capabilities
- `paneles-personales`: el lenguaje visual compartido de las pantallas con datos del usuario (panel principal, mosaico de indicadores, cifras animadas, estados de carga y vacío, movimiento reducido).

### Modified Capabilities
- `mis-gastos`: el panel del mes, el orden de los bloques, los bloques vacíos plegados y la animación al guardar un ticket.
- `tarjeta-de-credito`: la tarjeta dibujada, "Lo que viene" como línea de meses y el ejemplo cuando no hay tarjetas.

## Impact

- `frontend/src/pages/GastosPage.tsx` y `frontend/src/components/gastos/*` (en especial `GraficosDelMes`, `EnQueGastaste`, `PresupuestoDelMes`, `TeTienenQueDevolver`, `TicketGuardado`).
- `frontend/src/pages/TarjetaPage.tsx` y `frontend/src/components/tarjeta/*` (`TusTarjetas`, `LoQueViene`).
- `frontend/src/index.css`: utilidades nuevas (`panel-oscuro`, animaciones con `prefers-reduced-motion`).
- Tests de `GastosPage.test.tsx` y `TarjetaPage.test.tsx` que leen textos que cambian.
- Sin cambios en la API ni en BigQuery.
