# tablas-de-usuarios Specification

## Purpose

Compartir la tabla nutricional de un producto entre usuarios, validada por la API y apagada detrás de un interruptor hasta que haya cuentas y aviso de privacidad.

## Requirements

### Requirement: Interruptor de tablas compartidas
Compartir y ver tablas cargadas por usuarios SHALL depender de un interruptor de la API que arranca apagado. Con el interruptor apagado, los endpoints de tablas de usuarios SHALL responder 404 y la página NO SHALL mostrar el botón de compartir. Mis comidas y los productos propios SHALL funcionar igual.

#### Scenario: Interruptor apagado
- **GIVEN** el interruptor está apagado
- **WHEN** el usuario crea un producto propio
- **THEN** se guarda en su teléfono y no ve la opción de compartirlo

### Requirement: Compartir una tabla
Con el interruptor prendido, un usuario con sesión iniciada SHALL poder compartir la tabla de un producto propio que tenga código de barras. El código SHALL tener solo dígitos, de 8 a 14. Un código de 13 dígitos que empiece con 2 NO SHALL aceptarse, porque es interno de la cadena. Antes de compartir por primera vez, la página SHALL avisar que la tabla queda a la vista de todos, sin su nombre. Cada cuenta SHALL tener a lo sumo una tabla por código: volver a compartir reemplaza la anterior.

#### Scenario: Compartir sin sesión
- **GIVEN** el usuario no inició sesión
- **WHEN** toca "Compartir la tabla"
- **THEN** se le pide iniciar sesión y la tabla no se manda

#### Scenario: Un código interno de la cadena
- **WHEN** el usuario intenta compartir la tabla de un producto con código 2012345000017
- **THEN** recibe un aviso de que los productos que se pesan no se pueden compartir

### Requirement: La API valida lo que recibe
La API SHALL aplicar a cada tabla compartida las mismas reglas que a las de Open Food Facts, con los mismos umbrales. Una tabla que no pasa SHALL rechazarse con 422 y el motivo. Una cuenta NO SHALL poder compartir más de 50 tablas por día. Compartir NO SHALL consultar BigQuery.

#### Scenario: Tabla con valores imposibles
- **WHEN** alguien manda una tabla con 120 g de proteína cada 100 g
- **THEN** recibe 422 y la tabla no se guarda

#### Scenario: Demasiadas tablas
- **GIVEN** una cuenta ya compartió 50 tablas hoy
- **WHEN** manda otra
- **THEN** recibe 429 y la tabla no se guarda

### Requirement: Consenso entre usuarios
Dos tablas del mismo código SHALL considerarse coincidentes si sus calorías difieren en un 10% o menos y sus proteínas, hidratos y grasas difieren en 1 g o menos, o en un 10% o menos. La tabla que se muestra SHALL ser la del grupo más grande de tablas coincidentes y SHALL decir cuántas personas coincidieron. Una tabla cargada por una sola persona SHALL mostrarse como "sin confirmar".

#### Scenario: Tres personas cargan el mismo yogur
- **GIVEN** dos personas cargaron 95 kcal y 3,1 g de proteína, y una cargó 950 kcal
- **WHEN** alguien busca ese yogur
- **THEN** ve la tabla de 95 kcal "cargada por usuarios, coinciden 2 personas"

#### Scenario: Una sola carga
- **GIVEN** una sola persona cargó la tabla de un producto
- **WHEN** otro usuario lo busca
- **THEN** ve la tabla marcada "cargada por usuarios, sin confirmar"

### Requirement: Open Food Facts primero
Si un código tiene tabla válida de Open Food Facts, la API SHALL devolver esa tabla y NO SHALL devolver la de los usuarios. Las tablas de usuarios NO SHALL usarse en el ranking de Nutrición por peso hasta que un change lo decida.

#### Scenario: El producto ya tiene tabla oficial
- **GIVEN** un producto tiene tabla de Open Food Facts y también una cargada por usuarios
- **WHEN** alguien lo anota en Mis comidas
- **THEN** se usa la de Open Food Facts

### Requirement: Borrar la cuenta borra sus tablas
Al borrar la cuenta, la API SHALL borrar las tablas que esa cuenta compartió, y los conteos de consenso SHALL dejar de contarla.

#### Scenario: Borrar la cuenta
- **GIVEN** una cuenta compartió la tabla de un producto que solo ella cargó
- **WHEN** borra su cuenta
- **THEN** ese producto vuelve a no tener tabla de usuarios
