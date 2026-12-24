# Design

## Context

Ver proposal.md. El peso ya se guarda por mes en el teléfono (`utils/comidasGuardadas.ts`) y se respalda como registro `pe-AAAA-MM`, validado en `api/espacio.py`. La estimación de gasto real sale de lo comido y del cambio de peso, así que ya incluye el ejercicio.

## Goals / Non-Goals

**Goals:** anotar en pocos toques y ver distancia y calorías estimadas.

**Non-Goals:** otros deportes, GPS o relojes, desnivel, gráfico en Progreso, ajustar metas por actividad.

## Decisions

- **Ritmo en minutos por km**, dos campos (minutos y segundos), precargados con el último usado de esa actividad. Alternativa descartada: elegir "suave / fuerte", que no permite calcular la distancia.
- **Fórmula del ACSM neta** (0,5 y 1 kcal por kg y km): es la de terreno llano sin el gasto en reposo, que ya está en la meta. Alternativa: tablas MET, que incluyen el reposo y piden interpolar.
- **Se guarda el peso usado en cada anotación**, para que un peso nuevo no reescriba el pasado.
- **Un registro por mes** (`ac-AAAA-MM`, tipo `actividad`), como el peso. Cada entrada: id, fecha, qué, minutos, segundos por km y kilos (opcional). Máximo 200 por mes.
- **Las reglas viven en `utils/actividad.ts`**; la API solo valida tipos y rangos, con los mismos límites.

## Risks / Trade-offs

- [La estimación ignora desnivel y forma física] → se nombra como estimación en terreno llano.
- [La API vieja rechaza el tipo nuevo] → desplegar API y app juntas, como siempre.
