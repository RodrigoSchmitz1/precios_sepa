## Why

Rodrigo quiere que Fitness acompañe un plan: saber si va logrando su objetivo, no solo sumar lo que comió. Hoy no hay registro de peso, ni objetivo, ni forma de saber qué meta ponerse. La regla actual dice que la página "no calcula ni recomienda metas", y por eso alguien que empieza no sabe qué escribir. Todas las apps de referencia calculan metas iniciales. MacroFactor, que cobra unos USD 72 por año, se destaca por ajustarlas con el peso real y lo comido. En Changuito eso puede ser gratis.

## What Changes

- **Registro de peso**: anotar el peso del día, con la tendencia promedio de 7 días para que un día aislado no confunda.
- **Objetivo**: bajar, mantener o subir, con peso meta opcional.
- **Metas sugeridas** (cambia la regla de hoy): con sexo, edad, altura, peso, actividad y objetivo, la app propone calorías y macros con una fórmula conocida (Mifflin-St Jeor y 1,6 g de proteína por kilo). Dice que es una estimación, y el usuario las acepta o las edita. Sin esos datos, todo sigue como hoy, con metas a mano.
- **Ajuste con tus datos**: con 14 días o más de peso y comidas anotadas, la app estima cuánto gasta el usuario en realidad (lo comido contra cómo cambió el peso) y propone ajustar la meta, con la cuenta a la vista.
- **Progreso**: la línea del peso con su tendencia, el ritmo por semana y, si hay peso meta, cuándo se llegaría a ese ritmo.
- **Cuidados**: no sugiere menos de 1.500 kcal en hombres ni de 1.200 en mujeres, ni bajar más de 1% del peso por semana. Para menores de 18, embarazo o lactancia no calcula metas y recomienda un profesional.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `registro-de-comidas`: las metas pueden venir sugeridas por la app, siempre con el OK del usuario.
- `fitness`: peso, objetivo, metas sugeridas, ajuste y progreso.

## Impact

- Frontend: `utils/objetivo.ts` (fórmulas, tendencia, ajuste y ritmo; todo puro y con tests), `utils/comidasGuardadas.ts` (peso y perfil) y la pestaña Progreso y el formulario de objetivo en Fitness.
- API: tipos nuevos `peso` y `perfil_fitness` en el espacio personal, con su validación.
- Depende de `seccion-fitness`.
- Sin BigQuery y sin costo.
- Privacidad: peso, edad y sexo son datos de salud. Quedan en el teléfono y, con sesión, solo en el espacio personal. Se dice en Privacidad.
