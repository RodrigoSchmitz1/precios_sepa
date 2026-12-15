# registro-de-comidas Specification

## Purpose

Anotar lo que se comió con los gramos, con cortes frescos, productos del súper y productos propios, y ver el total del día contra una meta opcional. Todo queda en el teléfono.

## Requirements

### Requirement: Base de cortes frescos
`GET /api/nutricion/cortes` SHALL devolver los cortes de pollo y vaca con su nombre argentino, grupo y valores cada 100 g crudo y, si los hay, cocidos con la forma de cocción. También SHALL devolver la fecha, la fuente, la licencia y los umbrales de validación. Al cargar, la API SHALL descartar los valores que no pasen la misma validación que las tablas de Open Food Facts. Servir los cortes NO SHALL consultar BigQuery.

#### Scenario: Pedir los cortes
- **WHEN** alguien pide `/api/nutricion/cortes`
- **THEN** recibe, entre otros, "Pechuga sin piel (suprema)" con 120 kcal y 22,5 g de proteína cada 100 g crudo y 165 kcal y 31 g cocida al horno, más la fuente "USDA FoodData Central"

#### Scenario: Un valor que no cierra
- **GIVEN** el archivo de cortes trae un corte cuyas calorías no cierran con sus macros
- **WHEN** la API arranca
- **THEN** ese corte no aparece y los demás sí

### Requirement: Calcular por gramos
Al elegir un alimento y escribir los gramos, la página SHALL mostrar calorías, proteínas, hidratos y grasas de esa cantidad: el valor cada 100 g por los gramos dividido 100, con las calorías en enteros y los gramos con un decimal y coma. Los gramos SHALL ser un entero de 1 a 2000. Al cambiar los gramos, los valores SHALL recalcularse al instante, sin pedir nada a la API.

#### Scenario: Una suprema cocida
- **WHEN** el usuario elige "Pechuga sin piel (suprema)", cocida, y escribe 150 g
- **THEN** ve 248 kcal y 46,5 g de proteína

#### Scenario: Gramos fuera de rango
- **WHEN** el usuario escribe 0 o 5000
- **THEN** no puede anotarlo y ve que los gramos van de 1 a 2000

### Requirement: Crudo o cocido
Para un corte con valores crudos y cocidos, la página SHALL pedir que se elija si los gramos son de la carne cruda o ya cocida, y SHALL recordar la elección para ese corte. Un corte sin valores cocidos SHALL decir que solo se puede pesar crudo. Si el corte tiene una nota (por ejemplo, que es sin la grasa de afuera), SHALL mostrarse junto al resultado.

#### Scenario: Primera vez con un corte
- **GIVEN** el usuario nunca anotó vacío
- **WHEN** elige "Vacío"
- **THEN** ve las opciones "Crudo" y "Cocido a la parrilla" sin ninguna marcada, y la nota de que es sin la grasa de afuera

#### Scenario: La segunda vez
- **GIVEN** la última vez anotó vacío cocido
- **WHEN** vuelve a elegir "Vacío"
- **THEN** "Cocido a la parrilla" ya está marcado

### Requirement: Anotar lo que comiste
El usuario SHALL poder anotar un alimento con sus gramos en el día de hoy o en otro día que elija. Cada anotación SHALL guardar el nombre, el estado (crudo o cocido), los gramos y los valores cada 100 g que se usaron, para que el día no cambie si después cambia la base. Una anotación SHALL poder editarse (gramos) y borrarse. El día SHALL ser el del calendario del teléfono, no el de UTC.

#### Scenario: Corregir los gramos
- **GIVEN** el usuario anotó 200 g de nalga cocida
- **WHEN** cambia los gramos a 150
- **THEN** la anotación y el total del día se recalculan

#### Scenario: Anotar tarde a la noche
- **GIVEN** son las 23:30 en la Argentina
- **WHEN** el usuario anota una cena
- **THEN** queda en el día de hoy, no en el de mañana

### Requirement: Totales del día y meta
La página SHALL mostrar el total del día de calorías, proteínas, hidratos y grasas. El usuario SHALL poder poner una meta diaria de calorías y otra de proteínas, ambas opcionales. Con meta, la página SHALL decir cuánto falta o cuánto se pasó en una frase. La página NO SHALL calcular ni recomendar metas.

#### Scenario: Con meta de proteína
- **GIVEN** la meta de proteína es 140 g y el día suma 100 g
- **WHEN** el usuario mira el día
- **THEN** ve "Te faltan 40 g de proteína"

#### Scenario: Sin meta
- **GIVEN** el usuario no puso metas
- **WHEN** mira el día
- **THEN** ve solo los totales, sin frases de meta

### Requirement: Productos del súper con tabla
El buscador de alimentos SHALL ofrecer, además de los cortes, los productos de SEPA que tienen tabla válida, por nombre o escaneando el código. Un producto de SEPA sin tabla SHALL aparecer con la opción de cargar su tabla como producto propio.

#### Scenario: Escanear un yogur con tabla
- **GIVEN** el yogur escaneado tiene tabla de Open Food Facts
- **WHEN** el usuario lo escanea desde Mis comidas
- **THEN** se elige ese yogur y solo falta poner los gramos

#### Scenario: Escanear un producto sin tabla
- **WHEN** el usuario escanea un producto que no tiene tabla
- **THEN** ve "No tenemos su tabla" y el botón para cargarla desde el envase

### Requirement: Productos propios
El usuario SHALL poder crear un producto con nombre, código de barras opcional y tabla cada 100 g o por porción de los gramos que diga el envase. Calorías, proteínas, hidratos y grasas SHALL ser obligatorios, y azúcares, saturadas, fibra y sodio, opcionales. Antes de guardar, la tabla llevada a 100 g SHALL pasar las mismas reglas que las tablas de Open Food Facts, con los umbrales que da la API. Si no pasa, SHALL decir cuál falla. Crear productos propios SHALL ser gratis y no SHALL pedir cuenta.

#### Scenario: Copiar la tabla por porción
- **WHEN** el usuario carga una barra con 25 g por porción, 100 kcal, 5 g de proteína, 12 g de hidratos y 3,5 g de grasa
- **THEN** se guarda con 400 kcal, 20 g de proteína, 48 g de hidratos y 14 g de grasa cada 100 g

#### Scenario: Una tabla que no cierra
- **WHEN** el usuario carga 50 kcal con 20 g de proteína y 10 g de grasa cada 100 g
- **THEN** no se guarda y ve que las calorías no cierran con las proteínas, los hidratos y las grasas

### Requirement: Todo queda en el teléfono
Las anotaciones, las metas y los productos propios SHALL guardarse solo en el teléfono, sin cuenta y sin mandarlos a la API. Si el almacenamiento falla (por ejemplo, en modo incógnito), la página SHALL avisarlo y seguir funcionando durante la visita. El usuario SHALL poder borrar todo lo de Mis comidas desde la página.

#### Scenario: Modo incógnito
- **GIVEN** el navegador no deja guardar
- **WHEN** el usuario anota una comida
- **THEN** la ve en el día y un aviso dice que se pierde al cerrar

### Requirement: Fuente a la vista
Mis comidas y Cómo se calcula SHALL nombrar las fuentes: USDA FoodData Central (dominio público) para los cortes, Open Food Facts (ODbL) para los productos del súper y "cargado por vos" para los productos propios. SHALL decir que los cortes son valores de referencia y que la grasa real depende de cuánta grasa tenga la pieza.

#### Scenario: Ver de dónde sale un valor
- **WHEN** el usuario mira una anotación de entraña
- **THEN** ve que el valor es de referencia del USDA
