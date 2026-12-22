# Tasks

Va después de `fitness-con-estilo-nuevo`, en el mismo worktree y sin su tarea 4.1. Copiar al worktree la maqueta actualizada de `docs/maquetas/fitness-estilo/index.html` y mirar Progreso a 390 px: tocar un día, el mes, Proteínas, Cambiar y Tu peso.

## 1. Textos

- [x] 1.1 Hoy sin comparación: "calorías en 3 comidas", la meta como dato y sin porcentaje. Verificar con tests con meta, por encima, sin meta y sin comidas
- [x] 1.2 Cambiar los textos de `preguntas.ts`, `objetivo.ts`, `comidas.ts` y sacar el consejo "dia-alto" de `consejos.ts` y de sus fuentes. Verificar que sus tests esperan los textos nuevos
- [x] 1.3 Un test que recorra las frases de Fitness y falle con "te quedan … kcal", "te pasaste" o "al revés". Verificar que falla con el texto viejo

## 2. Progreso

- [x] 2.1 El foco con el ayudante, los siete días y la hoja para cambiarlo. Verificar con tests propuesto, aceptado, sin foco y sin mascota
- [x] 2.2 El estante de la semana, con selección de día y proteínas. Verificar con tests un día vacío, sin comida asignada, teclado y "Reducir movimiento"
- [x] 2.3 El mes. Verificar con tests días vacíos y selección
- [x] 2.4 Lo que más comiste, días seguidos y costo. Verificar con tests menos de tres alimentos, sin foto y sin precios
- [x] 2.5 El peso cerrado, con la curva, el objetivo, el ajuste y anotar adentro. Verificar con tests que cerrado no hay ningún peso en la página, ni para el lector de pantalla
- [x] 2.6 Primera vez, sin datos, y el esqueleto. Verificar que al cargar no salta el contenido

## 3. Cierre

- [x] 3.1 Correr en paralelo `npm test`, `npm run lint` y `npm run build` en `frontend`. Verificar que terminan sin errores
- [x] 3.2 Comparar con la maqueta a 375 y 414 px, claro y oscuro, y a 360 × 640, con axe. Verificar que no hay desplazamiento horizontal ni errores de consola
- [ ] 3.3 Medir con la CPU frenada 6 veces al entrar y cuando caen los discos. Verificar que no hay cuadros de más de 50 ms
- [x] 3.4 Registrar la regla de textos en `docs/DECISIONES.md`. Verificar que la entrada nombra este change

## Workflow follow-up

- Commit, push y deploy, solo con el OK de Rodrigo. Archivar después de `fitness-con-estilo-nuevo`.
