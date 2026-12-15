## 1. Cuentas en el teléfono

- [x] 1.1 `momentoPorHora` y los cortes de hora en `utils/comidas.ts`, con tests de los bordes (4:59, 5:00, 10:59, 11:00, 19:59, 20:00)
- [x] 1.2 `Metas` con hidratos y grasas, y `frasesDeMeta` para los cuatro, con tests
- [x] 1.3 `recientesYFrecuentes(dias, hoy)`: hasta 8 y 8, sin repetir, solo de los últimos 30 días, con los gramos de la última vez. Tests de orden, empate y alimentos con y sin código
- [x] 1.4 `semana(dias, hasta, nutriente)`: 7 filas con `null` en los días vacíos y promedio de los días anotados, con tests
- [x] 1.5 `copiarAnotaciones(origen, destino, momento?)`: ids nuevos, suma sin reemplazar, con tests

## 2. Guardado

- [x] 2.1 `momento` opcional en `Anotacion`, aceptado por `esAnotacion`; las anotaciones viejas se leen igual (test con datos v1 sin momento)
- [x] 2.2 Comidas guardadas en `changuito.comidas.guardadas.v1` con topes de 50 comidas y 20 partes; "Borrar todo" las borra. Tests

## 3. Pantalla

- [x] 3.1 El día agrupado por momento con subtotales y "Sin momento" para lo viejo
- [x] 3.2 Elegir el momento al anotar, propuesto por la hora
- [x] 3.3 "Repetir lo de ayer", repetir un momento y copiar una anotación, con "Deshacer"
- [x] 3.4 `components/comidas/Recientes.tsx` al abrir "Anotar"
- [x] 3.5 `components/comidas/ComidasGuardadas.tsx`: guardar un momento como comida, anotarla con las partes editables, renombrar y borrar
- [x] 3.6 Metas de hidratos y grasas en el formulario
- [x] 3.7 La semana: selector de calorías o proteínas, barras en SVG con la línea de la meta y la frase
- [x] 3.8 Tests de la página: repetir ayer y deshacer, repetir el desayuno, un frecuente con un toque, una comida guardada, la semana con dos días vacíos

## 4. Cierre

- [x] 4.1 `npx vitest run`, eslint, `tsc -b --noEmit`, build y `openspec validate comidas-de-todos-los-dias`
- [x] 4.2 Probar a 375 y 414 px y en WebKit 414x896; medir que anotar un día igual a ayer lleva 2 toques
- [ ] 4.3 Commit, deploy y archivado solo con el OK de Rodrigo
