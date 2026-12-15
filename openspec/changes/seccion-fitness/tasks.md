## 1. Maqueta

- [x] 1.1 `docs/maquetas/fitness.html` a 375 px: Hoy (anillo, barras, costo, acciones rápidas, momentos), Progreso y Alimentos (buscador, filtros y ficha), con datos de ejemplo
- [x] 1.2 Aprobación de Rodrigo; ajustar el diseño y los specs con lo que pida

## 2. Partir sin cambiar nada

- [x] 2.1 Sacar de `ComidasPage` las piezas `ResumenDelDia`, `TarjetasDeMomentos` y el día, con los tests en verde
- [x] 2.2 Sacar de `FrutasYVerdurasPage` y `NutricionPage` las listas y el detalle a componentes reusables

## 3. API

- [x] 3.1 `RANKINGS`: sacar `kcal`, sumar `proteina_liviana` (proteínas cada 100 kcal, mismos mínimos, orden descendente) y que `nutriente=kcal` dé 422. Tests con el atún y el queso

## 4. Fitness

- [x] 4.1 `pages/FitnessPage.tsx`, diferida, con las rutas hijas y las tres pestañas
- [x] 4.2 Hoy: anillo, barras de macros, costo del día, acciones rápidas (sin la foto con el interruptor apagado) y tarjetas de momentos con "+"
- [x] 4.3 Progreso: semana y mes de calorías y proteínas contra la meta, días seguidos y costo promedio
- [x] 4.4 Alimentos: buscador sin tildes sobre todas las bases, filtros y `FichaDeAlimento`
- [x] 4.5 Menú Más con "Fitness" y los redirects de `/comidas`, `/nutricion` y `/frutas-y-verduras`; sacar las páginas viejas
- [x] 4.6 Cómo se calcula: proteína liviana y el ranking sin calorías baratas
- [x] 4.7 Tests: redirects, anillo con y sin meta, "+" en un momento, repetir ayer, buscar "pollo", filtro Frutas, ficha de la banana, días seguidos

## 5. Cierre

- [x] 5.1 Tests, eslint, tsc y build; que cada pestaña quede en su propio chunk
- [x] 5.2 Probar a 375 y 414 px y en WebKit 414x896, midiendo elementos
- [ ] 5.3 `openspec validate seccion-fitness`; commit, deploy y archivado solo con el OK de Rodrigo
