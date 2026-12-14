# Design

## Context

- La primera versión de este change quedó implementada sin commit el 14-12. Incluye:
  - `utils/historial.ts`, con semanas, ahorro, productos reconocidos, `NIVELES`, `INSIGNIAS`, `novedades`, `marcarVisto` y el registro de fundador con su sincronización;
  - `pages/HistorialPage.tsx`;
  - `components/historial/CartelSocios.tsx` y `Celebracion.tsx`;
  - la ruta `/historial` y la entrada del menú.
- Los datos que hacen falta ya existen en el teléfono:
  - presupuesto (`utils/presupuesto.ts`, `avancePresupuesto`);
  - reintegros con `acredita_desde` y `acredita_hasta` (`utils/reintegros.ts`);
  - gastos fijos con `dia` (`utils/gastosFijos.ts`, `fechaDelMes`);
  - tarjetas con cierre y cuotas (`utils/tarjetas.ts`, Lo que viene);
  - promos bancarias con `dias` y `entidad`, y las entidades que marcó la persona en Mis tarjetas;
  - topes restantes (`utils/topes.ts`);
  - la comparación de un ticket con otras cadenas (`utils/comparacionTicket.ts`).
- Las piezas visuales están en `components/paneles/` (archivado `gastos-y-tarjeta-con-otra-cara`).
- En el árbol también hay cambios sin commit de `mismo-producto-rapido-en-frio`.

## Goals / Non-Goals

**Goals:**
- Reutilizar lo implementado que sirve y sacar todo lo de juego.
- Que cada bloque de Tu mes sea una función pura con tests, y que la página solo los muestre.

**Non-Goals:**
- Pedir el ingreso (decisión del 14-12).
- Recordatorios o notificaciones push: otro change, cuando la app se instale como PWA o con Capacitor.
- Calcular la prioridad de premios: solo queda posible ("meses con el mes completo"), no se implementa.

## Decisions

1. **`utils/historial.ts` pasa a `utils/tuMes.ts`** (con `git mv` para no perder la historia), con un módulo por bloque: `loQueTeQueda`, `agendaDeLaPlata`, `mesCompleto`, `ahorroAcumulado` y `frasesDelMes`. Se borran `NIVELES`, `INSIGNIAS`, `novedades`, `marcarVisto`, `olvidarVisto` y `Celebracion.tsx`, junto con sus tests. El registro de fundador se queda tal cual.
2. **Lo que te queda reutiliza `avancePresupuesto`**, el mismo cálculo del anillo de Mis gastos, para que las dos pantallas digan lo mismo. Los días restantes cuentan hoy y usan `hoyEnArgentina`. La proyección es lineal (gastado ÷ días transcurridos × días del mes): simple y explicable en "¿Cómo se calcula?".
3. **La agenda es una lista de eventos tipados** (`promo`, `cierre`, `vencimiento`, `reintegro`, `fijo`), cada uno con `fecha`, `texto`, `monto?` y `destino`, armados por funciones puras y ordenados por día. Para las promos se usan los `dias` de la semana de cada promo vigente, filtradas por las entidades de Mis tarjetas y con el tope restante de `topes.ts`. Para el vencimiento de tarjeta se suma el campo opcional `vence` (1-31) en `tarjetas.ts`, validado como `cierre`.
4. **Mes completo:** la semana es de lunes a domingo, la misma que usan los topes. Se reutiliza la función de semana existente. Las semanas marcadas "está completa" se guardan en `changuito.semanas-completas.v1`.
5. **Ahorro acumulado:** suma lo que ya calcula `ahorroDelMes` mes a mes desde el primer gasto real. "Te tienen que devolver" sale de `reintegrosDelMes` en estado pendiente o vencido. La imagen para compartir reutiliza el canvas que se hizo para las insignias, con otro contenido.
6. **Frases del mes:** dos reglas fijas con umbrales en constantes (`UMBRAL_RUBRO = 0.15`, `MINIMO_RUBRO = 10000`, `MINIMO_DE_MAS = 5000`). El "mismo tramo del mes anterior" son los días 1 a N de ese mes. Para lo pagado de más se usa `compararConPrecios` sobre los tickets del mes, solo con cadenas de la zona.
7. **Ruta `/mes` con `/historial` redirigido**, diferida en `diferidas.tsx`. La entrada del menú dice "Tu mes", sin nivel.

## Risks / Trade-offs

- [La agenda vacía para quien no cargó tarjetas ni bancos] → Una invitación concreta por cada tipo que falta, que lleva a cargarlo. El escenario está en la spec.
- [Proyección lineal exagerada a principio de mes (un súper grande el día 2)] → Mostrar el ritmo recién desde el día 7 del mes. Antes, solo lo que queda por día.
- [Mezclar archivos de dos changes al commitear] → La última tarea separa explícitamente los archivos de este change.

## Migration Plan

Solo frontend. Los datos guardados no cambian. Si alguien llegó a ver la primera versión, la clave `changuito.historial-visto.v1` queda sin uso y se borra al abrir Tu mes.
