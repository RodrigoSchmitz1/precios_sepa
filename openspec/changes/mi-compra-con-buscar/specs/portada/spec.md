# Spec Delta

## MODIFIED Requirements

### Requirement: Camino al ahorro en la primera visita
Sin lista, la tarjeta de la cifra de la portada SHALL ofrecer armar la compra y llevar a Mi compra. NO SHALL ofrecer ni mostrar una compra de ejemplo.

#### Scenario: Primera visita a la portada
- **WHEN** alguien abre la portada por primera vez con una zona elegida
- **THEN** ve la cifra con la canasta y la opción de armar su compra, sin una compra cargada sola

#### Scenario: Después de ver el ejemplo
- **GIVEN** el teléfono tenía guardada una compra de ejemplo de antes
- **WHEN** la persona abre la portada
- **THEN** la ve como si no tuviera lista

### Requirement: La portada abre con una cifra de ahorro propia
Lo primero de la portada SHALL ser una sola cifra en pesos sobre la persona. Con ahorro anotado en el mes (el total que calcula la app para Tu mes) SHALL decir "Este mes ahorraste $ X". Si no, SHALL decir "Esta semana podés ahorrar $ X en tu zona": la cadena más cara menos la más barata de la zona, sin mayoristas, nombrando las dos y de qué compra sale.

#### Scenario: De qué compra sale
- **WHEN** hay lista
- **THEN** la cuenta parte del súper que conviene en Mi compra y lo compara con la cadena más cara que tenga los mismos productos
- **AND** sin lista usa la canasta básica mensual de un adulto en las sucursales de la zona dividida 4,3, y lo dice
- **AND** si no todas las categorías de la canasta se pueden comparar en la zona, dice cuántas entran de cuántas

#### Scenario: Mientras carga
- **WHEN** los datos de la zona todavía no llegaron
- **THEN** no se muestra otra cifra en su lugar

#### Scenario: Sin lista ni tickets
- **GIVEN** la zona es Palermo, sin lista, y la canasta mensual sale $ 200.000 en la cadena más barata y $ 236.120 en la más cara
- **WHEN** la persona abre la portada
- **THEN** ve "Esta semana podés ahorrar $ 8.400 en tu zona", las dos cadenas y que es la canasta básica de un adulto por semana

#### Scenario: Con lista
- **GIVEN** la lista sale $ 54.619 en la más barata y $ 61.000 en la más cara de la zona
- **WHEN** abre la portada
- **THEN** la cifra es $ 6.381, dice que es con sus productos y lleva a Mi compra

#### Scenario: Con ahorro en el mes
- **GIVEN** en el mes hay $ 23.000 entre descuentos y promos de banco
- **WHEN** abre la portada
- **THEN** ve "Este mes ahorraste $ 23.000"

#### Scenario: Sin zona
- **GIVEN** no hay zona elegida ni ahorro en el mes
- **WHEN** abre la portada
- **THEN** no ve una cifra del país ni nombres de cadenas, y puede elegir su zona desde ahí

#### Scenario: Sin comparación posible
- **GIVEN** la zona tiene una sola cadena, o no hay dos cadenas con los mismos productos, o los datos no llegaron
- **WHEN** abre la portada
- **THEN** no ve un "podés ahorrar" inventado, y lo demás de la portada se ve igual
