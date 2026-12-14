# Proposal

## Why

La primera versión de este change (implementada el 14-12-2026, sin commit) armó "Tu historial" con niveles, insignias, celebraciones y racha. Al verla, Rodrigo la descartó: premia el acto de cargar y no ayuda en nada. Da una imagen de juego, cuando Changuito tiene que ser la herramienta con la que la gente tiene controlados sus gastos.

La frecuencia se consigue de otra forma: cada carga tiene que mejorar enseguida una respuesta que la persona necesita, como cuánto le queda por día hasta fin de mes o qué pasa con su plata esta semana.

Socios fundadores sigue, pero chico: el distintivo y la promesa de prioridad en los premios de marcas.

## What Changes

- **"Tu mes"** (`/mes`) reemplaza a "Tu historial". Es una pantalla del mes en curso, que mira hacia adelante:
  - **Lo que te queda:** el presupuesto menos lo gastado, por día hasta fin de mes, y el ritmo ("a este paso terminás $ 30.000 arriba"), con un gráfico de gasto acumulado contra la línea del presupuesto.
  - **Agenda de la plata:** los próximos 7 días con lo que pasa con tu dinero:
    - qué día conviene cada súper con tus bancos;
    - cuándo cierra y vence cada tarjeta;
    - cuándo llega cada reintegro;
    - qué gastos fijos vencen.
  - **Mes completo:** un calendario del mes con los días que tienen compras. Si una semana ya cerrada tiene menos compras que tu semana habitual, pregunta "¿te falta alguna?" y ofrece anotarla.
  - **Lo que Changuito te ayudó a ahorrar:** el ahorro acumulado desde tu primer gasto (promos, bancos y la cadena más barata), cuánto ya te devolvieron y cuánto falta. Es la tarjeta que se comparte como imagen.
  - **Hasta dos frases del mes**, cada una con su gráfico: "vas 18 % arriba en Almacén", "pagaste $ 12.000 de más en lácteos por comprar en Coto".
- **Socios fundadores queda chico:** "Socio fundador desde diciembre 2026" en el panel de Tu mes, más el cartel "tu historial cuenta desde hoy" con "Más info".
- **Se sacan:** niveles, insignias, celebraciones, racha visible y "Tu historial". **BREAKING** sobre lo implementado sin commit: la ruta `/historial` redirige a `/mes`.
- Las tarjetas suman un **día de vencimiento opcional**, para la agenda.
- **No se pide el ingreso.** Es el dato más privado y como dato declarado es poco confiable. "Lo que te queda" sale del presupuesto que fija la persona.

## Capabilities

### New Capabilities
- `tu-mes`: lo que te queda, la agenda de la plata, el mes completo, el ahorro acumulado y las frases del mes.
- `socios-fundadores`: el distintivo de fundador, el cartel y lo que se promete (y lo que no). Sin niveles ni insignias.

### Modified Capabilities
- `navegacion`: el menú Más suma "Tu mes".
- `tarjeta-de-credito`: día de vencimiento opcional en cada tarjeta.
- `mis-gastos`: el panel del mes enlaza a Tu mes, y el cartel de socios fundadores lleva ahí.

## Impact

- Se rehace lo implementado sin commit:
  - `frontend/src/utils/historial.ts` pasa a `utils/tuMes.ts`. Se quedan el cálculo de semanas, el ahorro y el registro de fundador; se van `NIVELES`, `INSIGNIAS`, `novedades` y `marcarVisto`.
  - `pages/HistorialPage.tsx` pasa a `TuMesPage.tsx`.
  - Se borra `components/historial/Celebracion.tsx`; `CartelSocios.tsx` se queda.
  - Cambian `MenuMas.tsx`, `router.tsx`, `diferidas.tsx` y `PrivacidadPage`.
- Se reutilizan:
  - `utils/presupuesto.ts` y `utils/reintegros.ts`;
  - `utils/gastosFijos.ts` (día de cada fijo) y `utils/tarjetas.ts` (cierre);
  - `utils/topes.ts` y las promos bancarias (`dias`, `entidad`);
  - `utils/comparacionTicket.ts` y las piezas de `components/paneles/`.
- Sin API nueva ni BigQuery. Todo se calcula en el teléfono.
- En el árbol de trabajo hay cambios sin commit de `mismo-producto-rapido-en-frio` (en `api/` y `docs/`): al commitear, separar los archivos de cada change.
