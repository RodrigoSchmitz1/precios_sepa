# Proposal

## Why

Para que los mismos hogares carguen tickets todas las semanas hace falta una razón para volver que no sea plata. Pagar por ticket se descartó el 06-12 para no competir con DeYappa. El 12-12, Rodrigo eligió la idea de "Socios fundadores": un historial que cuenta desde el primer ticket, con nivel e insignias por constancia y la promesa de que, cuando lleguen las marcas, los premios se ofrecen primero a quienes tienen más historial. Es lo primero visible de la comunidad, y conviene que esté antes de probar con amigos y familia.

## What Changes

- **Tu historial:** semanas con compras cargadas, tickets leídos por foto, productos reconocidos, ahorro conseguido y racha actual, calculados con los gastos que ya hay.
- **Nivel por constancia**, con cuatro escalones por semanas con compras (no por cantidad de tickets) y una barra de cuánto falta para el siguiente.
- **Insignias** por hitos reales: primer ticket por foto, 4 semanas seguidas, primer reintegro cobrado, presupuesto cumplido, hogar compartido, entre otros.
- **Distintivo "Socio fundador"** para quien carga su primer gasto real antes de la fecha de cierre de fundadores. La fecha es configurable y hoy está abierta.
- **Cartel "Socios fundadores: tu historial cuenta desde hoy"** en Mis gastos, con "Más info". Promete prioridad en los premios de marcas que lleguen, sin puntos canjeables, montos ni fechas.
- **Pantalla "Tu historial"** desde el menú Más y desde el panel de Mis gastos, con el nivel, las insignias y un botón para compartir una insignia como imagen.

## Capabilities

### New Capabilities
- `socios-fundadores`: el historial del usuario, el nivel por constancia, las insignias, el distintivo de fundador y lo que se promete (y lo que no).

### Modified Capabilities
- `navegacion`: el menú Más suma "Tu historial".

## Impact

- `frontend/src/utils/historial.ts` (nuevo, puro y con tests), a partir de `gastos.ts`, la racha existente, los topes y reintegros, y el presupuesto.
- `frontend/src/pages/HistorialPage.tsx` (nuevo), una tarjeta en `GastosPage.tsx` y una entrada en `MenuMas.tsx`.
- Usa las piezas de `components/paneles/` del change `gastos-y-tarjeta-con-otra-cara`, que va antes.
- Con cuenta, la fecha de alta como fundador se guarda en el espacio sincronizado para que no se pierda al cambiar de teléfono.
- Sin API nueva ni BigQuery. Sin datos nuevos que salgan del teléfono.
