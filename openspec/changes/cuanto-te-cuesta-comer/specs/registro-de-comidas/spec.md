## ADDED Requirements

### Requirement: El costo de cada anotación
Una anotación de un producto del súper SHALL guardar, el día que se anota, el precio por kilo o litro de la cadena más barata y creíble de la zona, con la regla de Nutrición por peso, y el nombre de la cadena. Una anotación de un corte, una fruta, una verdura o un producto propio SHALL usar "Tu precio" de ese alimento si existe. Sin precio, la anotación SHALL quedar sin costo y NO SHALL inventarse uno. El costo guardado NO SHALL cambiar si después cambia el precio.

#### Scenario: Yogur del súper
- **GIVEN** el yogur cuesta $ 4.000 el kilo en la cadena más barata de la zona
- **WHEN** el usuario anota 200 g
- **THEN** la anotación cuesta $ 800

#### Scenario: Producto sin precio
- **GIVEN** un producto propio sin "Tu precio"
- **WHEN** el usuario lo anota
- **THEN** la anotación no muestra costo y el día lo cuenta como "sin precio"

### Requirement: Tu precio
Para un corte, una fruta, una verdura o un producto propio, el usuario SHALL poder cargar el precio por kilo que pagó. SHALL recordarse por alimento, valer para las anotaciones siguientes y poder editarse. Al cargarlo, la página SHALL decir que es el precio que puso el usuario.

#### Scenario: El kilo de nalga
- **GIVEN** el usuario cargó que el kilo de nalga le costó $ 14.000
- **WHEN** al día siguiente anota 200 g de nalga cruda
- **THEN** la anotación cuesta $ 2.800, marcada como "tu precio"

### Requirement: Se paga lo que se compra
El costo SHALL calcularse sobre los gramos comprados. En una fruta o verdura con desperdicio conocido, los gramos comprados SHALL ser los comidos ÷ (1 − desperdicio). En un corte anotado cocido, SHALL ser los gramos cocidos × proteína cocida ÷ proteína cruda, porque el precio es del kilo crudo. La página SHALL decir en el detalle de la anotación cuántos gramos se pagaron.

#### Scenario: Una banana
- **GIVEN** el usuario pagó la banana $ 2.790 el kilo, la banana tiene 36% de desperdicio y anota una mediana de 118 g
- **WHEN** mira el costo
- **THEN** la anotación cuesta $ 514, sobre 184 g pagados

#### Scenario: Suprema al horno
- **GIVEN** la suprema cuesta $ 10.000 el kilo y tiene 22,5 g de proteína cruda y 31 g cocida, cada 100 g
- **WHEN** el usuario anota 150 g de suprema al horno
- **THEN** la anotación cuesta $ 2.067, sobre 207 g crudos

### Requirement: Lo que costó comer
El día SHALL decir en una frase cuánto costó lo anotado con precio, y cuántas anotaciones tienen precio sobre el total. Si hay proteína con precio, SHALL decir cuánto costaron 10 g de proteína ese día. SHALL nombrar la anotación que más costó. La semana SHALL mostrar el costo promedio de los días con anotaciones con precio. Con menos de la mitad de las anotaciones con precio, la frase SHALL decir que el total es parcial.

#### Scenario: Un día con casi todo con precio
- **GIVEN** hoy hay 10 anotaciones, 9 con precio, que suman $ 6.300 y 120 g de proteína
- **WHEN** el usuario mira el día
- **THEN** ve "Comer hoy te costó $ 6.300 (9 de 10 con precio). 10 g de proteína: $ 525. Lo que más costó: nalga, $ 2.800"

#### Scenario: Pocos precios
- **GIVEN** hoy hay 6 anotaciones y 2 tienen precio
- **WHEN** el usuario mira el día
- **THEN** la frase dice que es un total parcial, de 2 de 6
