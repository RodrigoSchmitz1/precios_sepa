# Progreso nuevo y calorías sin juicio

## Why

Dos comentarios de Rodrigo sobre Fitness: decir "Te quedan 1.078 kcal" puede hacerle mal a alguien con un trastorno alimentario, y Progreso quedó menos trabajado que el resto. Además abre con el peso en grande, que tiene el mismo problema.

## What Changes

La referencia visual es la pestaña Progreso de `docs/maquetas/fitness-estilo/`.

- **Las calorías se muestran sin comparar.** Se van "Te quedan", "Te pasaste", el porcentaje de la meta y "al revés de tu objetivo". Hoy dice "calorías en 3 comidas"; la meta queda como dato, sin cuenta.
- **Progreso abre con el foco de la semana:** el ayudante sostiene una barra con un disco por cada día cumplido.
- **Tu semana es un estante de pesas:** cada día, una pila con un disco por comida. Tocar un día lo separa y muestra sus números. El mes, un disco por día.
- **"Lo que más comiste"**, con fotos, y dos bloques: días seguidos y costo por día.
- **El peso va al final y cerrado:** se ve solo si la persona lo abre.

Fuera de alcance: los cálculos, lo guardado, la API, las metas sugeridas y un modo sin calorías.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `fitness`: el resumen de Hoy, Progreso y el registro de peso.
- `ayudante`: el tono, que ahora incluye no contar lo que falta o sobra.

## Impact

- **Frontend:** `Progreso.tsx`, `FocoDeLaSemana.tsx`, `AnotarPeso.tsx`, componentes nuevos para el estante, el mes y los bloques; textos en `utils/objetivo.ts`, `utils/comidas.ts` y `utils/ayudante/{preguntas,consejos,fuentes}.ts`, con sus tests.
- **Depende de** `fitness-con-estilo-nuevo`: va después, en el mismo worktree. Reemplaza su tarea 4.1.
- Sin dependencias nuevas.
