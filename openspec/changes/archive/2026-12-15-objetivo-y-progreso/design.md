## Context

- Las metas son a mano (`Metas` con kcal, proteínas, hidratos y grasas). El spec decía "no calcula ni recomienda metas", una decisión de cuando Mis comidas era solo un registro.
- `comidas-en-la-cuenta` respalda en el espacio personal (`p_{uid}`) con tipos validados en `espacio.py`.
- **Referencias:** todas las apps grandes calculan metas iniciales con fórmulas parecidas. MacroFactor ajusta el gasto con el peso y lo comido, y es su principal fortaleza según las reseñas de 2026.

## Goals / Non-Goals

**Goals:**
- Que alguien que empieza tenga metas razonables en un minuto.
- Que el seguimiento diga si el plan funciona, con números del propio usuario.

**Non-Goals:**
- Planes de comidas.
- Ejercicio, pasos y relojes.
- Consejos médicos. Los cuidados son límites, no un diagnóstico.

## Decisions

### Fórmulas puras en `utils/objetivo.ts`
- **Gasto estimado:** `gastoEstimado(perfil)` con Mifflin-St Jeor (10 × kg + 6,25 × cm − 5 × edad, +5 en hombres y −161 en mujeres), por el factor de actividad: 1,2 / 1,375 / 1,55 / 1,725 / 1,9.
- **Metas sugeridas:** `metasSugeridas(perfil, objetivo)` aplica −20%, 0 o +10%, los mínimos (1.500 o 1.200), 1,6 g de proteína por kilo, 25% de grasas y el resto en hidratos.
- **Tendencia:** `tendencia(pesos)` es la media de los últimos 7 pesos anotados hasta cada fecha.
- **Ritmo:** `ritmo(tendencias)` es la pendiente por semana de los últimos 14 días, por mínimos cuadrados.
- **Ajuste:** `gastoReal(dias, pesos)` = kcal promedio − Δtendencia × 7.700 / días, con al menos 14 días con peso y comidas dentro de 21.

Las constantes (factores, porcentajes, mínimos, 7.700 kcal/kg, umbral de 150 kcal) viven arriba del archivo, y Cómo se calcula las lee de ahí. Las fechas usan `fechaLocal` y `correrDia`, sin `new Date("AAAA-MM-DD")`.
- **Alternativa descartada:** el ajuste con filtros de Kalman como MacroFactor. Es más preciso, pero difícil de explicar en una frase. La cuenta simple se muestra completa.

### Datos
- `changuito.fitness.pesos.v1` guarda `{fecha: kg}`.
- `changuito.fitness.perfil.v1` guarda `{sexo, nacimiento (año), altura, actividad, objetivo, peso_meta, embarazo_lactancia}`.

Se guarda el año de nacimiento y no la edad, para que no envejezca. En la cuenta, los tipos `peso` (un registro por mes con sus días, para pocas escrituras) y `perfil_fitness` (uno solo), validados en `espacio.py` y solo en el espacio personal.

### La pantalla
- **Progreso** arriba: la línea del peso (puntos sueltos y tendencia), la frase del ritmo y el objetivo.
- Debajo, la semana y el mes de `seccion-fitness`.
- El formulario de objetivo y perfil se abre desde Progreso y desde "Poner metas", con la sugerencia y su cuenta.

## Risks / Trade-offs

- **Sugerir metas es dar una recomendación** → se dice "estimación", se muestra la cuenta, se aplica solo con OK, hay mínimos y excepciones, y no se habla de salud más allá de eso.
- **El ajuste depende de anotar bien** → con menos de 14 días con peso y comidas no se calcula. Si en el período hay días sin anotar, se usa solo el promedio de los anotados y se dice cuántos días hubo.
- **Datos de salud** → nunca salen del espacio personal. Privacidad lo explica.
