# Design

## Context

- Los gastos viven en `localStorage` (`utils/gastos.ts`) y, con cuenta, se sincronizan (`utils/sincronizar.ts`).
- Ya existen la racha (`rachaDeSemanas` en `utils/resumenGastos.ts`), el reintegro marcado "Ya me llegó" (`TeTienenQueDevolver`), el presupuesto (`utils/presupuesto.ts`) y el vínculo de cada línea del ticket (`vinculo`: código, candidato o ninguno).
- Los gastos de ejemplo viven solo en memoria y no cuentan para la racha (spec de mis-gastos).
- Las piezas visuales salen de `components/paneles/` (change `gastos-y-tarjeta-con-otra-cara`, que va antes).

## Goals / Non-Goals

**Goals:**
- Un módulo puro `utils/historial.ts`, con todo el cálculo y tests, que después pueda reutilizar el servidor cuando haya premios.
- Que el usuario vea crecer algo propio cada semana.

**Non-Goals:**
- Validación en el servidor, rankings o comparación con otros usuarios. Llegan con los premios de marcas, en otro change.
- Puntos canjeables o cualquier valor monetario.

## Decisions

1. **Semana = lunes a domingo en hora de la Argentina**, la misma que usa la racha y el tope semanal. Se reutiliza su función de semana para que no haya dos definiciones.
2. **Umbrales en una constante** `NIVELES = [{nombre:'Recién llegado', semanas:1}, …]` y `INSIGNIAS` con un predicado cada una, en `utils/historial.ts`. El texto de la pantalla, la barra y los tests leen esa misma tabla.
3. **Fecha de cierre de fundadores** en `FECHA_CIERRE_FUNDADORES: string | null = null` (mismo archivo). Fundador = primer gasto real con fecha anterior al cierre, o cualquier fecha si es `null`. Se guarda `changuito.fundador.v1 = {desde:'AAAA-MM'}` en `localStorage` la primera vez. Con cuenta, se agrega al espacio sincronizado y gana el valor más viejo.
4. **"Celebrar una vez"**: los niveles e insignias ya vistos se guardan en `changuito.historial-visto.v1`. Una celebración se muestra solo si el hito no estaba visto. Con movimiento reducido, es un aviso estático.
5. **Imagen para compartir** con `canvas` (como el resultado para compartir que ya existe), con `navigator.share` cuando hay archivos y descarga si no hay. No lleva montos.
6. **"Hogar compartido"** se toma de la cuenta (hogar con 2 o más personas). Sin cuenta, la insignia se ve apagada con "Compartí tu hogar".

## Risks / Trade-offs

- [Borrar los datos del navegador borra el historial sin cuenta] → "Más info" lo dice y ofrece crear la cuenta cuando se abran al público. Mientras tanto, el Excel de gastos sirve de respaldo.
- [Se puede inflar el historial cargando gastos falsos] → Hoy no da nada canjeable. Cuando haya premios, valen solo los tickets por foto validados en el servidor. Queda anotado para ese change.
- [La promesa de prioridad crea expectativa] → El texto no dice montos ni fechas, y "Más info" lo aclara (requirement "Lo que se promete y lo que no").

## Migration Plan

Solo frontend, sin datos para migrar: el historial se calcula con los gastos existentes. Deploy normal.
