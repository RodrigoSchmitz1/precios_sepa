## Context

- `utils/comidasGuardadas.ts` guarda en `localStorage`:
  - `changuito.comidas.v1`, un `Record<fecha, Anotacion[]>`;
  - las metas;
  - los productos propios;
  - el estado crudo o cocido recordado por corte.

  `Anotacion` copia `por100`, así que el día no cambia si cambia la base.
- `Metas` es `{ kcal?, proteinas? }`, y `frasesDeMeta` arma las frases.
- `Anotar.tsx` (480 líneas) arranca en el buscador. No hay recientes, momentos ni copiar.
- Fitia, la app que usa Rodrigo, cobra el premium para repetir comidas.

## Goals / Non-Goals

**Goals:**
- Anotar un día típico en menos de 30 segundos cuando se parece a ayer.
- Ver la tendencia de la semana en una frase y un gráfico.

**Non-Goals:**
- Calcular metas por peso u objetivo.
- Respaldo en la nube (`comidas-en-la-cuenta`).
- Foto de la comida.
- Agua y ejercicio.

## Decisions

### `momento` es opcional en `Anotacion`
El campo nuevo es `momento?: "desayuno" | "almuerzo" | "merienda" | "cena" | "colacion"`. Las anotaciones viejas no se migran: sin `momento` van a "Sin momento". `momentoPorHora(fecha)` vive en `utils/comidas.ts`, con los cortes de hora como constante, y lo usan la página y los tests. La clave de guardado no cambia (`v1`), porque el campo es opcional y `esAnotacion` no lo exige.

### Recientes y frecuentes se calculan, no se guardan
`recientesYFrecuentes(dias, hoy)` recorre los últimos 30 días ya guardados. La clave de un alimento es `origen` más `codigo` si hay, o `origen` más `nombre`. Los recientes salen por fecha y hora de la anotación (el `id` empieza con `Date.now()` en base 36). Los frecuentes salen por cantidad de días en que aparece; a igualdad, gana el más reciente. Si un alimento está entre los recientes, no se repite en frecuentes. Como no se guarda nada nuevo, no se puede desincronizar.

### Repetir copia, no enlaza
Las copias tienen `id` nuevo y los mismos `gramos`, `porcion`, `momento` y `por100`. "Deshacer" borra los `id` recién creados. Copiar a un día que ya tiene cosas suma; nunca reemplaza.

### Comidas guardadas
Van en una clave nueva, `changuito.comidas.guardadas.v1`, como `[{ id, nombre, partes: Anotacion[] }]` sin fecha. Tope de 50 comidas y 20 partes por comida, en constantes. Al anotar una, se abre la lista de partes con sus gramos editables y "Anotar todo".

### La semana
`semana(dias, hasta, nutriente)` devuelve 7 filas `{fecha, valor | null}` y el promedio de las que no son `null`. El gráfico es de barras simples en SVG, como los demás de la app, con la meta como línea punteada. La frase sigue la regla de la interfaz que habla: una frase y el gráfico, sin párrafos.

### Las metas
`Metas` suma `hidratos?` y `grasas?`, y `frasesDeMeta` cubre los cuatro. El formulario suma dos campos opcionales.

## Risks / Trade-offs

- `Anotar.tsx` ya es grande → los recientes y las comidas guardadas van en componentes nuevos (`components/comidas/Recientes.tsx` y `ComidasGuardadas.tsx`).
- Con meses de datos, `localStorage` crece: unas 15 anotaciones por día son unos 4 KB por día, 1,5 MB por año, debajo de los 5 MB del navegador. Recientes y semana leen solo los últimos 30 días. El respaldo en la nube, que llega con el otro change, cubre el riesgo de perder datos.
- La hora de corte de los momentos no sirve para todos (quien cena a las 23) → es solo una propuesta y se cambia con un toque.
