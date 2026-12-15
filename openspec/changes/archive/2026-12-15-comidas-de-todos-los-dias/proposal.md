## Why

Mis comidas ya calcula bien, pero anotar sigue siendo lento: cada comida se busca de cero y solo se ve el día. Rodrigo anota todo lo que come todos los días, y para alguien así lo que decide qué app usa es la velocidad. Fitia, la app que usa hoy, cobra el premium para repetir lo de ayer. Si en Changuito eso es gratis y más rápido, hay una razón concreta para cambiarse.

## What Changes

- **Momentos del día**: desayuno, almuerzo, merienda, cena y colación. Al anotar se propone uno según la hora del teléfono y se puede cambiar. El día se agrupa por momento.
- **Repetir**: "Repetir lo de ayer" copia el día anterior entero o un solo momento ("el desayuno de ayer"). Cada anotación se puede copiar a hoy con un toque.
- **Recientes y frecuentes**: al abrir "Anotar", antes de buscar, se ven los últimos alimentos usados y los más frecuentes de los últimos 30 días, con los gramos de la última vez.
- **Comidas guardadas**: se guarda un momento entero como comida con nombre ("Mi desayuno", "Milanesa con puré") y se anota con un toque. Cada parte se puede ajustar antes de confirmar.
- **Metas de hidratos y grasas**, opcionales, además de las de calorías y proteínas. La página sigue sin calcular ni recomendar metas.
- **La semana**: una frase y un gráfico de barras de los últimos 7 días, de calorías o de proteínas. Por ejemplo: "Esta semana promediaste 132 g de proteína, 8 menos que tu meta".
- Todo gratis, sin cuenta y en el teléfono, como hoy. El respaldo en la nube va en `comidas-en-la-cuenta`.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `registro-de-comidas`: se suman metas de hidratos y grasas, momentos del día, repetir, recientes, comidas guardadas y la semana.

## Impact

- Frontend: `utils/comidas.ts` (metas, semana, recientes, momento por hora), `utils/comidasGuardadas.ts` (campo `momento`, comidas guardadas), `pages/ComidasPage.tsx`, `components/comidas/Anotar.tsx` y sus tests.
- Las anotaciones viejas no tienen momento: se muestran en "Sin momento" y nada se pierde.
- Sin API, sin BigQuery y sin costo.
- Fuera de alcance: la foto de la comida (otro change, más adelante), el respaldo en la nube y el agua.
