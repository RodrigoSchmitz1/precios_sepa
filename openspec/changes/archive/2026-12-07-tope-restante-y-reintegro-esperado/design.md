# Design

## Context

- `PromoBancaria` ya trae `tope` y `tope_periodo` (`compra`, `dia`, `semana`, `mes` o null). En el archivo curado hay 52 promos: 5 con tope por compra, 2 por día, 10 por semana, 8 por mes y 27 sin período.
- `pagoConPromo` (`utils/promosBancarias.ts`) aplica el tope entero en cada cálculo. El comentario del módulo lo reconoce: "no sabemos cuánto usaste".
- `pagoDelGasto` (`utils/ahorroDelMes.ts`) elige la mejor promo de la entidad ese día en esa cadena y guarda en el gasto `pago = { entidad, tipo, porcentaje, ahorro }`, congelado: un gasto viejo no se recalcula con las promos nuevas. No guarda qué promo fue ni su tope, así que hoy no se puede saber cuánto tope consumió.
- Los gastos viven en `localStorage` y, con cuenta, se sincronizan. El servidor (`api/espacio.py`) no valida el contenido de `pago`: solo el tamaño total del gasto.
- En un hogar compartido cada gasto tiene `pago_de` (el uid de quien pagó); sin hogar no hay `pago_de`.
- El plazo "10 a 30 días" está escrito a mano en `TuLista.tsx`.

## Goals / Non-Goals

**Goals:**
- Una sola función que diga cuánto tope queda en una promo para una persona en una fecha, leída por Mi compra, la portada, las promos de hoy y el guardado de gastos.
- Que el ahorro guardado deje de exagerar cuando hay varias compras en un mismo período.
- Mostrar los reintegros pendientes del mes y cuáles pasaron su plazo.

**Non-Goals:**
- Topes compartidos entre promos distintas de una entidad.
- Saber si el reintegro llegó sin que el usuario lo marque.
- Notificaciones.

## Decisions

### 1. El gasto guarda una foto de la promo que usó

`pago` suma campos opcionales: `promo_id`, `tope`, `tope_periodo` y, si es reintegro, `acredita_desde` y `acredita_hasta` (AAAA-MM-DD) y `recibido` (`"si"`, `"no"` o ausente). Así el uso del tope y los plazos se calculan con lo que valía el día de la compra, aunque la promo cambie o venza. Se mantiene la regla actual de que un gasto no se recalcula con promos nuevas.

*Alternativa descartada:* buscar la promo por id en el archivo vigente al calcular. Falla en cuanto la promo vence (cada mes) y el tope del mes anterior todavía importa en la semana que cruza el cambio de mes.

### 2. Gastos viejos: se emparejan una vez, sin inventar

Un gasto con `pago` sin `promo_id` se intenta emparejar al leer: misma entidad y mismo porcentaje, una promo vigente ese día en esa cadena (la misma regla que `pagoDelGasto`). Si hay exactamente una, se usa su tope y período. Si hay cero o más de una, ese gasto no resta tope y se trata como sin plazo conocido. No se reescribe el gasto guardado.

### 3. Uso del tope: `utils/topes.ts`

```
periodoDe(fecha, tope_periodo) -> clave ("d:2026-12-07" | "s:2026-12-07" (el lunes) | "m:2026-12")
usoDelTope(gastos, promo, fecha, yo) -> número
topeRestante(promo, gastos, fecha, yo) -> número | null   // null = sin tope por período
```

- La semana es de lunes a domingo; su clave es la fecha del lunes, calculada con `Date.UTC` sobre los números de la fecha (sin `new Date("AAAA-MM-DD")`).
- Se suman los `pago.ahorro` de los gastos del mismo período con el mismo `promo_id` (o emparejados), de la persona: `pago_de === yo` en un hogar, todos sin hogar.
- `pagoConPromo` recibe un `topeRestante` opcional; sin él se comporta como hoy (lo usan los tests y las pantallas sin gastos). Con el tope en 0 el resultado es `{ estado: "tope-usado" }`, un estado nuevo de `Pago` que "Otras opciones hoy" muestra y la mejor opción ignora.

### 4. Guardar en orden y recalcular el período

Al guardar, editar o borrar un gasto con `pago`, se recalcula el ahorro de todos los gastos de esa persona, esa promo y ese período, en orden de fecha y luego `creado`: cada uno toma `min(bruto, tope − usado antes)`. El bruto se recalcula con el `porcentaje` y el total guardados, nunca con la promo vigente. Es una función pura (`reasignarTope`) que devuelve los gastos cambiados; `GastosPage` los guarda y, con cuenta, los marca pendientes como cualquier edición.

*Por qué:* sin recalcular, borrar la primera compra de la semana dejaría la segunda con un ahorro recortado para siempre.

### 5. Plazo de acreditación

`PromoBancaria` suma `acreditacion_dias: [min, max] | null`. `api/promos_bancarias.py` valida que sean enteros entre 0 y 120 con min ≤ max. Una constante `PLAZO_REINTEGRO_GENERICO = [10, 30]` vive en `utils/promosBancarias.ts`, y `TuLista.tsx` deja de escribirlo a mano. Las fechas esperadas se calculan al guardar el gasto (fecha + min, fecha + max) en días corridos: es lo que permite el dato; si unas bases dicen "días hábiles", el curador carga un rango que lo cubra.

### 6. Tarjeta "Te tienen que devolver"

Un componente nuevo en Mis gastos, debajo de "Lo que ahorraste", que lee los gastos del mes con `pago.tipo === "reintegro"`. Estados por fila: pendiente ("llega entre … y …"), vencido (hoy > `acredita_hasta` y sin marcar), recibido, no llegó. "No me llegó" deja la fila con el enlace a la fuente de la promo, si la promo sigue en el archivo. Las marcas usan el mismo camino de edición de gastos (sin cambiar el total, así que no recalculan tope).

## Risks / Trade-offs

- **Depende de que el usuario anote todo.** Si pagó con Cuenta DNI y no lo anotó, el tope que mostramos queda alto. Mitigación: la aclaración "calculado con los gastos que anotaste en Changuito" junto a cada tope restante.
- **Topes compartidos entre promos** (una entidad con un tope mensual que abarca varias promos del archivo) quedan contados por separado y el restante sale alto. Se documenta en `docs/promos-bancarias.md` como límite conocido; si aparece en el curado, una mejora futura es un `grupo_tope` en el archivo.
- **Recalcular gastos de un período en un hogar** genera ediciones que viajan al servidor. Son pocas (un período, una persona, una promo) y usan el mismo camino que una edición a mano.
- **El ahorro guardado de gastos viejos sigue igual**: no se reasigna lo ya guardado antes de este cambio. Solo los gastos nuevos o editados entran al recalculo.

## Migration Plan

Sin migración de datos: todos los campos son opcionales. Despliegue normal con el OK de Rodrigo. El campo `acreditacion_dias` se carga de a poco en el curado mensual; mientras tanto vale el plazo genérico.

## Open Questions

- ¿La semana de los topes de las billeteras argentinas es de lunes a domingo en todas? Se asume que sí; si alguna base dice otra cosa, el archivo podría sumar el día de inicio. Revisar en el próximo curado (01-01).
