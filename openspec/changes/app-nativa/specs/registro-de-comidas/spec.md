## ADDED Requirements

### Requirement: Escanear con el lector del teléfono
En la app, escanear SHALL usar el lector de códigos de Android. El código leído SHALL resolverse igual que en la web: el producto exacto de SEPA con su tabla si la tiene. Escribir el código a mano SHALL seguir disponible.

#### Scenario: Producto con tabla
- **GIVEN** el usuario está en "Anotar" en la app
- **WHEN** escanea un envase que está en SEPA y tiene tabla
- **THEN** queda elegido ese producto exacto, con su tabla, para poner la cantidad

#### Scenario: Producto sin tabla
- **WHEN** escanea un envase que no tiene tabla
- **THEN** puede cargarla, con el código ya completado

#### Scenario: El lector no está disponible
- **GIVEN** el teléfono no puede abrir el lector de Android
- **WHEN** el usuario toca escanear
- **THEN** ve que no se pudo y puede escribir el código

### Requirement: Cargar un producto propio con la foto de la tabla
El formulario de producto propio SHALL ofrecer sacar o elegir una foto de la tabla nutricional del envase. La API SHALL leer de la foto las calorías, proteínas, hidratos, azúcares, grasas, saturadas, fibra y sodio, y la base: cada 100 g, cada 100 ml o por porción con sus gramos. El formulario SHALL completarse con lo leído, y el usuario SHALL poder corregir cualquier campo antes de guardar.

#### Scenario: Tabla por porción
- **GIVEN** la foto muestra una tabla "por porción de 30 g" con 120 kcal, 3 g de proteínas, 20 g de hidratos y 3 g de grasas
- **WHEN** el usuario la saca desde el formulario
- **THEN** el formulario queda en "por porción" con 30 g y esos valores, listo para revisar y guardar

#### Scenario: Foto que no se entiende
- **GIVEN** la foto está movida o no muestra una tabla nutricional
- **WHEN** la API la lee
- **THEN** la página dice "No pudimos leer la tabla. Probá con otra foto o completala a mano" y el formulario queda como estaba

#### Scenario: Lo leído no cierra
- **GIVEN** la lectura trae 50 kcal con 20 g de proteínas y 10 g de grasas
- **WHEN** el usuario intenta guardar
- **THEN** no se guarda y ve que las calorías no cierran, con los campos a la vista para corregir

### Requirement: La tabla leída de una foto se guarda como una a mano
Guardar SHALL pasar por la misma validación que una tabla cargada a mano. Leer la foto SHALL ser gratis y no SHALL pedir cuenta.

#### Scenario: Sin cuenta
- **WHEN** alguien sin cuenta saca la foto de una tabla
- **THEN** la lectura se hace igual y el guardado aplica las mismas reglas que a mano


### Requirement: La foto de la tabla no se guarda
La foto SHALL llegar en memoria, mandarse a Gemini y descartarse. La respuesta SHALL armarse solo con los campos de la tabla y el nombre del producto. Cualquier otro texto que transcriba el modelo NO SHALL salir de la API.

#### Scenario: Texto de más en la respuesta
- **GIVEN** el modelo devuelve, además de la tabla, la dirección del fabricante
- **WHEN** la API arma la respuesta
- **THEN** la respuesta trae solo la tabla, la base y el nombre

### Requirement: Topes de lectura de tablas
La lectura de tablas SHALL compartir los topes por IP y por día de la lectura de tickets, y SHALL ir detrás del mismo interruptor. Al llegar a un tope, la página SHALL decirlo y dejar el formulario para completar a mano.

#### Scenario: Tope del día
- **GIVEN** hoy ya se llegó al tope de lecturas
- **WHEN** el usuario saca la foto de una tabla
- **THEN** ve que hoy se llegó al tope y que puede completar la tabla a mano
