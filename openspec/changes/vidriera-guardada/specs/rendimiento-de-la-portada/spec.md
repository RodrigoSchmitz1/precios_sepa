## ADDED Requirements

### Requirement: Las promos sin zona no esperan a que la API cargue
Una instancia nueva SHALL responder el pedido de la vidriera sin zona con la
última vidriera guardada, sin esperar los datos en memoria, siempre que sea de la
fecha de hoy en la Argentina y la haya calculado la misma versión desplegada. En
cualquier otro caso el pedido MUST responderse como hasta ahora, sin error.

#### Scenario: Hay una vidriera de hoy
- **WHEN** alguien sin zona entra a una instancia nueva y hay una vidriera
  guardada para hoy
- **THEN** recibe las promos antes de que la API termine de cargar, con el mismo
  contenido que habría calculado con esos datos

#### Scenario: La guardada no sirve
- **WHEN** no hay vidriera guardada, es de otra fecha o de otra versión, o el
  almacenamiento no contesta en 2 s
- **THEN** el pedido espera a la API y responde 200 como antes

#### Scenario: Con zona
- **WHEN** el pedido trae latitud y longitud
- **THEN** se calcula para esa zona, como hasta ahora

#### Scenario: La API ya tiene la suya
- **WHEN** la instancia ya calculó la vidriera
- **THEN** responde la de la memoria y no la guardada

### Requirement: La vidriera guardada se renueva sola
El sistema SHALL guardar la vidriera sin zona cada vez que calcula una distinta
de la guardada, y el proceso diario de datos MUST pedirla al terminar. Guardarla
MUST NOT disparar consultas en BigQuery, y si falla la respuesta no cambia.

#### Scenario: Llegan datos nuevos
- **WHEN** el proceso diario termina
- **THEN** pide la vidriera y queda guardada la de hoy y la de mañana

#### Scenario: No se puede guardar
- **WHEN** el almacenamiento rechaza la escritura
- **THEN** el pedido responde igual y queda el motivo en el registro
