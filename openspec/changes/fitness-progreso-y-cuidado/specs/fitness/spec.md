## MODIFIED Requirements

### Requirement: El resumen de Hoy
Hoy SHALL abrir con las calorías del día en grande, en cuántas comidas, y una barra de pesas con un disco por comida anotada, de tamaño según sus calorías y con su color. NO SHALL decir cuánto falta o cuánto se pasó de la meta de calorías, ni mostrar un porcentaje. Debajo SHALL mostrar proteínas, hidratos y grasas con sus metas, la meta de calorías como dato y lo que costó comer. Sin meta de calorías SHALL ofrecer poner una.

#### Scenario: Con meta de calorías
- **GIVEN** la meta es 2.200 kcal y el día suma 1.550 en 3 comidas
- **WHEN** el usuario abre Hoy
- **THEN** ve 1.550, "calorías en 3 comidas" y un disco por cada comida anotada

#### Scenario: Por encima de la meta
- **GIVEN** la meta es 2.200 kcal y el día suma 2.350
- **WHEN** el usuario abre Hoy
- **THEN** ve 2.350 igual que cualquier otro día, sin aviso ni cambio de color

#### Scenario: Sin meta de calorías
- **GIVEN** el usuario no puso meta de calorías
- **WHEN** abre Hoy con 1.550 kcal anotadas
- **THEN** ve 1.550 y "Poner una meta diaria"

#### Scenario: Sin animación
- **GIVEN** el teléfono no puede mostrar la animación o la descarga falla
- **WHEN** el usuario abre Hoy
- **THEN** ve el dibujo del ayudante, las calorías y las comidas, y puede anotar igual

### Requirement: Progreso
Progreso SHALL abrir con el foco de la semana y los días en que se cumplió. Después SHALL mostrar la semana, cada día como una pila con un disco por comida, con las calorías; las proteínas y el mes SHALL estar a un toque. Tocar un día SHALL mostrar sus valores por comida. También SHALL mostrar lo más comido del mes, los días seguidos anotando y el costo promedio por día. NO SHALL comparar un día con la meta. Los días sin anotaciones NO SHALL contar en los promedios.

#### Scenario: Días seguidos
- **GIVEN** el usuario anotó algo en cada uno de los últimos 12 días
- **WHEN** abre Progreso
- **THEN** ve "12 días seguidos anotando"

#### Scenario: Abrir el mes
- **WHEN** el usuario toca "Mes" en Progreso
- **THEN** ve un disco por cada uno de los últimos 30 días y el promedio del mes

#### Scenario: Tocar un día
- **GIVEN** el martes suma 2.205 kcal, con 880 en el almuerzo
- **WHEN** el usuario toca el martes
- **THEN** ve 2.205 kcal, "el martes" y 880 en Almuerzo, sin comparación con la meta

#### Scenario: Un día sin anotar
- **WHEN** el usuario toca un día sin anotaciones
- **THEN** ve que ese día no anotó, sin reto

### Requirement: Registro de peso
El usuario SHALL poder anotar su peso del día en kilos, con un decimal, entre 30 y 300 kg. Un segundo peso del mismo día SHALL reemplazar al primero. Progreso SHALL mostrar los pesos y la tendencia, que es el promedio de los últimos 7 pesos anotados hasta cada día, solo cuando el usuario abre "Tu peso". Cerrado NO SHALL mostrar ningún peso.

#### Scenario: Un día aislado
- **GIVEN** los últimos 7 pesos son 80,0, 79,8, 79,9, 79,6, 79,7, 79,5 y 81,0
- **WHEN** el usuario abre "Tu peso" en Progreso
- **THEN** la tendencia dice 79,9 kg, y el 81,0 se ve como un punto suelto

#### Scenario: Entrar sin abrirlo
- **GIVEN** el usuario tiene pesos anotados
- **WHEN** entra a Progreso
- **THEN** ve "Tu peso" cerrado y ningún número de kilos

### Requirement: Objetivo
El usuario SHALL poder elegir un objetivo: bajar, mantener o subir de peso, con un peso meta opcional. Con peso meta y al menos 14 días de tendencia, "Tu peso" SHALL decir el ritmo por semana y la fecha en que se llegaría a ese ritmo, en formato es-AR. Si el ritmo va en contra del objetivo, SHALL decir solo el ritmo, sin señalarlo.

#### Scenario: Bajando
- **GIVEN** el objetivo es bajar a 75 kg, la tendencia es 79,0 kg y baja 0,5 kg por semana
- **WHEN** el usuario abre "Tu peso" en Progreso
- **THEN** ve "Bajás 0,5 kg por semana. A este ritmo llegás a 75 kg en 8 semanas" y la fecha

#### Scenario: Ritmo contrario
- **GIVEN** el objetivo es bajar y la tendencia sube 0,3 kg por semana
- **WHEN** el usuario abre "Tu peso"
- **THEN** ve "Subís 0,3 kg por semana." y nada más
