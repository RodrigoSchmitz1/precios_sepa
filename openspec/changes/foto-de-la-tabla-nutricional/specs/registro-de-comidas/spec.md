## ADDED Requirements

### Requirement: Cargar un producto propio con la foto de la tabla
El formulario de producto propio SHALL ofrecer sacar o elegir una foto de la tabla nutricional del envase. La API SHALL leer de la foto las calorías, proteínas, hidratos, azúcares, grasas, saturadas, fibra y sodio, y la base: cada 100 g, cada 100 ml o por porción con sus gramos. El formulario SHALL completarse con lo leído, y el usuario SHALL poder corregir cualquier campo antes de guardar. Guardar SHALL pasar por la misma validación que una tabla cargada a mano. Leer la foto SHALL ser gratis y no SHALL pedir cuenta.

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
