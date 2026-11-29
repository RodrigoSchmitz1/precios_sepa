## MODIFIED Requirements

### Requirement: Promos bancarias de hoy en la portada
Con una zona elegida, la portada SHALL mostrar "Con qué pagar esta semana" debajo de las promos del día, sin sacar su título de la primera pantalla. SHALL tener chips por día de la semana, con hoy elegido. Con lista, SHALL arrancar por la mejor opción del día elegido: súper, tarjeta y total de la lista. Debajo SHALL ir las promos de ese día en las cadenas de la zona, con la cadena, el porcentaje, la entidad y, en una línea, si es en caja o reintegro, el canal y el tope. Las que el usuario no puede usar por segmento SHALL verse atenuadas.

#### Scenario: Un jueves en Palermo
- **GIVEN** la zona es Palermo y hoy es jueves
- **WHEN** el usuario abre la portada
- **THEN** ve las promos bancarias de los jueves de las cadenas con sucursal cerca de Palermo, y no las de cadenas que no están en su zona

#### Scenario: Mañana
- **WHEN** el usuario toca el chip del día siguiente
- **THEN** ve las promos de ese día y la mejor opción recalculada

#### Scenario: Tu mejor opción hoy
- **GIVEN** es viernes, el usuario marcó la Cuenta Digital y su lista sale $ 56.767 en Market
- **WHEN** abre la portada
- **THEN** lee "Tu compra en Market con Cuenta Digital: $ 48.252" y cuánto ahorra contra pagar sin promo

### Requirement: Con qué pagar tu compra
Con lista y zona, Mi compra SHALL usar la mejor promo bancaria del día que el usuario puede usar en la cifra principal y en "Otras opciones hoy". SHALL mostrar dos cifras cuando es reintegro: cuánto paga en caja y cuánto le devuelven después, con el tope aplicado. El canal SHALL ser sucursal por defecto.

#### Scenario: Reintegro con tope
- **GIVEN** la lista sale $ 54.619 en Día y hoy hay 20 % de reintegro con MODO en Día, con tope de $ 10.000
- **WHEN** el usuario, con MODO marcado, abre Mi compra
- **THEN** lee que en Día paga $ 54.619 en caja y le devuelven $ 10.000 en 10 a 30 días, porque el 20 % sería $ 10.924 y el tope es $ 10.000

#### Scenario: Descuento en caja
- **GIVEN** hoy hay 25 % de descuento en caja con Banco Ciudad en Coto, sin tope, y la lista sale $ 57.212 en Coto
- **WHEN** el usuario, con Banco Ciudad marcado, abre Mi compra
- **THEN** lee que en Coto paga $ 42.909 en caja
