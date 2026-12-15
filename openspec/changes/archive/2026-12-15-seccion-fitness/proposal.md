## Why

La parte de comida quedó repartida en tres secciones del menú: Nutrición, Mis comidas y Frutas y verduras, cada una con su propia cara. Se revisaron en producción el 16-12 a 375 px:
- **Nutrición** abre en un ranking de productos y ofrece "las calorías más baratas". Quien cuida lo que come suele buscar lo contrario, y el primero de esa lista hoy es un arroz a $ 190 con un precio mal cargado.
- **Frutas y verduras** es una lista larga de nombres con calorías, sin una razón para entrar.
- **Mis comidas** arranca con totales en cero y un gráfico vacío. Las acciones rápidas (foto, escanear, repetir) están escondidas detrás de "Anotar una comida".

Las apps que la gente usa todos los días (Fitia, MyFitnessPal, Yazio, MacroFactor) tienen una sola sección. Arriba, cuánto te queda del día; debajo, las comidas del día con un "+" en cada una; y aparte, el progreso y la búsqueda de alimentos.

## What Changes

- **BREAKING**: una sola sección **Fitness** (`/fitness`) reemplaza Nutrición, Mis comidas y Frutas y verduras en el menú. Las direcciones viejas redirigen a la pestaña que corresponde.
- Tres pestañas:
  - **Hoy**: un anillo de calorías con lo que queda de la meta, barras de proteínas, hidratos y grasas, y cuánto costó comer. Debajo, las acciones rápidas siempre a la vista (Foto, Escanear, Buscar, Repetir ayer) y los momentos del día como tarjetas, cada una con "+".
  - **Progreso**: la semana y el mes de calorías y proteínas contra la meta, los días anotados seguidos y el costo promedio. El peso y el objetivo van en `objetivo-y-progreso`.
  - **Alimentos**: un buscador único sobre todas las bases (cortes, frutas, verduras, platos, súper con tabla y tus productos) con filtros: Proteína barata, Proteína liviana, Fibra barata, Frutas, Verduras y Platos. Cada alimento abre una ficha con valores, porciones, precio si lo hay, "Anotar" y "Sumar a la compra".
- Se saca "las calorías más baratas". Entra "Proteína liviana": gramos de proteína cada 100 kcal, de los productos con más proteína por caloría.
- Antes de programar, una maqueta a 375 px para que Rodrigo la apruebe.

## Capabilities

### New Capabilities
- `fitness`: la sección única, sus tres pestañas, las acciones rápidas y la ficha de alimento.

### Modified Capabilities
- `navegacion`: "Fitness" reemplaza las tres entradas del menú Más, y las direcciones viejas redirigen.
- `nutricion`: el ranking pasa a la pestaña Alimentos, sin calorías baratas y con proteína liviana.
- `frutas-y-verduras`: la página propia se reemplaza por los filtros Frutas y Verduras de Alimentos.

## Impact

- Frontend: `pages/FitnessPage.tsx` con sus pestañas. Se reusan `ComidasPage`, `Semana`, `Anotar`, `FotoDelPlato` y `NutricionPage` como piezas, y se sacan las páginas viejas. También cambian `router.tsx`, `diferidas.tsx`, `utils/secciones.ts`, `Layout.tsx` y los tests de navegación.
- API: `nutricion.py` (el ranking `proteina_liviana` y sacar `kcal` del ranking) y un endpoint que junta las bases para el buscador, o el buscador en el teléfono con las bases que ya baja.
- Sin BigQuery y sin costo.
- El diseño visual fino (colores, tipografía) queda para después, como pidió Rodrigo. Este change define estructura e interacción.
