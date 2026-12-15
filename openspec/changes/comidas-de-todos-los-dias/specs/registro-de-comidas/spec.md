## MODIFIED Requirements

### Requirement: Totales del día y meta
La página SHALL mostrar el total del día de calorías, proteínas, hidratos y grasas. El usuario SHALL poder poner una meta diaria para cada uno de los cuatro, todas opcionales. Con meta, la página SHALL decir cuánto falta o cuánto se pasó en una frase. La página NO SHALL calcular ni recomendar metas.

#### Scenario: Con meta de proteína
- **GIVEN** la meta de proteína es 140 g y el día suma 100 g
- **WHEN** el usuario mira el día
- **THEN** ve "Te faltan 40 g de proteína"

#### Scenario: Meta de hidratos
- **GIVEN** la meta de hidratos es 250 g y el día suma 270 g
- **WHEN** el usuario mira el día
- **THEN** ve "Te pasaste 20 g de hidratos"

#### Scenario: Sin meta
- **GIVEN** el usuario no puso metas
- **WHEN** mira el día
- **THEN** ve solo los totales, sin frases de meta

## ADDED Requirements

### Requirement: Momentos del día
Cada anotación SHALL tener un momento: desayuno, almuerzo, merienda, cena o colación. Al anotar, la página SHALL proponer el momento según la hora local del teléfono (desayuno de 5 a 10:59, almuerzo de 11 a 15:59, merienda de 16 a 19:59, cena de 20 a 4:59) y el usuario SHALL poder cambiarlo. El día SHALL mostrarse agrupado por momento, con el subtotal de calorías y proteínas de cada uno. Una anotación guardada antes de este cambio, sin momento, SHALL mostrarse en "Sin momento".

#### Scenario: Anotar a la mañana
- **GIVEN** son las 8:30 en el teléfono
- **WHEN** el usuario abre "Anotar"
- **THEN** el momento propuesto es "Desayuno"

#### Scenario: Anotación vieja
- **GIVEN** una anotación guardada antes de que existieran los momentos
- **WHEN** el usuario mira ese día
- **THEN** la ve en "Sin momento", con sus valores intactos

### Requirement: Repetir lo de ayer
La página SHALL ofrecer "Repetir lo de ayer" cuando el día que se mira está vacío y el anterior tiene anotaciones. SHALL copiar todas las anotaciones del día anterior con sus gramos, momentos y valores. Cada momento con anotaciones el día anterior SHALL poder repetirse solo ("Repetir el desayuno de ayer"), y cada anotación SHALL poder copiarse al día que se mira. Repetir SHALL ser gratis, no SHALL pedir cuenta y SHALL poder deshacerse con un toque mientras el aviso esté a la vista.

#### Scenario: Repetir el día entero
- **GIVEN** ayer tiene 6 anotaciones y hoy está vacío
- **WHEN** el usuario toca "Repetir lo de ayer"
- **THEN** hoy tiene las mismas 6 anotaciones con sus gramos y momentos, y un aviso ofrece "Deshacer"

#### Scenario: Repetir solo el desayuno
- **GIVEN** ayer el desayuno tuvo café con leche y dos tostadas, y hoy ya hay un almuerzo
- **WHEN** el usuario toca "Repetir el desayuno de ayer"
- **THEN** hoy suma el café con leche y las dos tostadas en Desayuno, y el almuerzo queda como estaba

### Requirement: Recientes y frecuentes
Al abrir "Anotar", antes de escribir, la página SHALL mostrar hasta 8 alimentos recientes y hasta 8 frecuentes de los últimos 30 días, sin repetir entre las dos listas. Cada uno SHALL traer los gramos o la porción de la última vez, y tocarlo SHALL dejarlo listo para confirmar con esos gramos. Un alimento se identifica por su origen y su nombre o código. Los cálculos SHALL hacerse en el teléfono con lo guardado.

#### Scenario: El pollo de todos los días
- **GIVEN** el usuario anotó 200 g de suprema cocida en 12 de los últimos 30 días
- **WHEN** abre "Anotar"
- **THEN** ve "Suprema cocida, 200 g" entre los frecuentes, y con un toque más queda anotada

### Requirement: Comidas guardadas
El usuario SHALL poder guardar las anotaciones de un momento como una comida con nombre, y anotarla después desde "Anotar" con un toque. Antes de confirmar, SHALL poder cambiar los gramos de cada parte o sacar alguna. Una comida guardada SHALL copiar los valores de cada parte: si la base cambia, la comida guardada no cambia. SHALL poder renombrarse y borrarse. "Borrar todo lo de Mis comidas" SHALL borrarlas también.

#### Scenario: Guardar el desayuno
- **GIVEN** hoy el desayuno tiene café con leche y dos tostadas con queso
- **WHEN** el usuario toca "Guardar como comida" y la llama "Mi desayuno"
- **THEN** al día siguiente "Mi desayuno" aparece en "Anotar" y con un toque suma las tres partes en Desayuno

### Requirement: La semana
La página SHALL mostrar los últimos 7 días que terminan en el día que se mira, con un gráfico de barras de calorías o de proteínas (el usuario elige) y una frase con el promedio de los días con anotaciones. Si hay meta del nutriente, la frase SHALL compararla con el promedio y el gráfico SHALL marcar la meta con una línea. Los días sin anotaciones NO SHALL contar en el promedio y SHALL verse vacíos, no en cero.

#### Scenario: Proteína de la semana
- **GIVEN** la meta de proteína es 140 g, y en 5 de los últimos 7 días hay anotaciones que promedian 132 g
- **WHEN** el usuario mira la semana con "Proteínas"
- **THEN** ve "Esta semana promediaste 132 g de proteína, 8 menos que tu meta (5 días anotados)" y dos días vacíos
