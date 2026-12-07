# Spec Delta

## MODIFIED Requirements

### Requirement: Con qué pagar tu compra
Con lista y zona, Mi compra SHALL usar la mejor promo bancaria del día que el usuario puede usar en la cifra principal y en "Otras opciones hoy". SHALL mostrar dos cifras cuando es reintegro: cuánto paga en caja y cuánto le devuelven después, con el tope aplicado. El tope aplicado SHALL ser el tope restante del período de la promo (ver "Tope restante de cada promo"), no el tope entero. El plazo del reintegro SHALL salir del plazo de acreditación de la promo o, si no lo tiene, del plazo genérico. El canal SHALL ser sucursal por defecto.

#### Scenario: Reintegro con tope
- **GIVEN** la lista sale $ 54.619 en Día y hoy hay 20 % de reintegro con MODO en Día, con tope de $ 10.000 por compra
- **WHEN** el usuario, con MODO marcado, abre Mi compra
- **THEN** lee que en Día paga $ 54.619 en caja y le devuelven $ 10.000 en 10 a 30 días, porque el 20 % sería $ 10.924 y el tope es $ 10.000

#### Scenario: Descuento en caja
- **GIVEN** hoy hay 25 % de descuento en caja con Banco Ciudad en Coto, sin tope, y la lista sale $ 57.212 en Coto
- **WHEN** el usuario, con Banco Ciudad marcado, abre Mi compra
- **THEN** lee que en Coto paga $ 42.909 en caja

#### Scenario: Tope semanal ya usado en parte
- **GIVEN** una promo de 20 % de reintegro con Cuenta DNI en Día, tope $ 10.000 por semana, y el usuario anotó el lunes un gasto en Día pagado con Cuenta DNI que guardó $ 8.000 de ahorro
- **WHEN** el miércoles de esa semana abre Mi compra con una lista de $ 40.000 en Día
- **THEN** lee que le devuelven $ 2.000, con la aclaración "te quedan $ 2.000 de tope esta semana"

#### Scenario: Tope agotado
- **GIVEN** el usuario ya usó todo el tope semanal de una promo
- **WHEN** abre Mi compra esa semana
- **THEN** esa promo no aparece como mejor opción y, en "Otras opciones hoy", dice "tope de esta semana usado"

## ADDED Requirements

### Requirement: Tope restante de cada promo
Para cada promo con tope por día, semana o mes, Changuito SHALL calcular el tope restante del período actual restando del tope el ahorro guardado en los gastos de ese período que usaron esa promo. El día SHALL ser el día calendario; la semana, de lunes a domingo; el mes, el mes calendario. Un tope por compra SHALL tomarse entero en cada compra. En un hogar compartido SHALL contar solo los gastos que pagó el usuario, porque el tope es de cada titular. Un gasto que no se puede emparejar con una promo SHALL no restar tope. El cálculo SHALL hacerse en el navegador, sin consultas nuevas.

#### Scenario: Las promos de hoy muestran lo que queda
- **GIVEN** una promo de MODO en Carrefour con tope de $ 15.000 por mes y gastos de este mes con $ 6.000 de ahorro de esa promo
- **WHEN** el usuario, con MODO marcado, mira las promos de hoy
- **THEN** la promo dice "Te quedan $ 9.000 de $ 15.000 este mes"

#### Scenario: La semana empieza el lunes
- **GIVEN** un gasto del domingo que usó $ 10.000 de un tope semanal
- **WHEN** el usuario abre Mi compra el lunes siguiente
- **THEN** el tope de esa promo está entero otra vez

#### Scenario: El gasto de la pareja no consume tu tope
- **GIVEN** el usuario comparte un hogar y su pareja anotó un gasto que pagó ella con Cuenta DNI
- **WHEN** el usuario mira cuánto tope le queda en esa promo
- **THEN** el gasto de la pareja no resta

#### Scenario: Sin gastos anotados
- **GIVEN** el usuario no anotó ningún gasto con esa entidad en el período
- **WHEN** mira la promo
- **THEN** ve el tope entero, con la aclaración de que se calcula con los gastos que anotó en Changuito

### Requirement: Plazo de acreditación curado
Cada promo de reintegro SHALL poder tener en el archivo curado un plazo de acreditación en días (mínimo y máximo), tomado de sus bases. Sin ese dato SHALL usarse un plazo genérico de 10 a 30 días, definido en un solo lugar y leído por todas las pantallas. El archivo SHALL validar que el mínimo no supere al máximo.

#### Scenario: Promo con plazo en sus bases
- **GIVEN** las bases de una promo dicen que el reintegro se acredita dentro de los 7 días hábiles, y el archivo guarda 7 a 10 días
- **WHEN** aparece en Con qué pagar
- **THEN** dice "te devuelven $ X en 7 a 10 días"

#### Scenario: Promo sin plazo cargado
- **WHEN** una promo de reintegro no tiene plazo en el archivo
- **THEN** las pantallas dicen "en 10 a 30 días"
