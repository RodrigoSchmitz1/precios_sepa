## ADDED Requirements

### Requirement: Las anotaciones de antes no se recalculan solas
Una anotación guardada sin dato de hueso NO SHALL cambiar su costo. Una copia nueva o un precio cargado después SHALL contar el hueso, y el detalle SHALL decirlo.

#### Scenario: Anotación de antes
- **GIVEN** una anotación de alitas guardada sin dato de hueso
- **WHEN** el usuario mira ese día
- **THEN** el costo es el mismo que antes

## MODIFIED Requirements

### Requirement: Se paga lo que se compra
El costo SHALL calcularse sobre los gramos comprados, con la misma cuenta en el día y en el ayudante. En una fruta o verdura con desperdicio conocido, los gramos comprados SHALL ser los comidos ÷ (1 − desperdicio). En un corte anotado cocido, SHALL ser los gramos cocidos × proteína cocida ÷ proteína cruda, porque el precio es del kilo crudo. En un corte con dato de hueso, ese peso crudo SHALL dividirse además por (1 − hueso); sin dato, no se supone ninguno. La página SHALL decir en el detalle de la anotación cuántos gramos se pagaron.

#### Scenario: Una banana
- **GIVEN** el usuario pagó la banana $ 2.790 el kilo, la banana tiene 36% de desperdicio y anota una mediana de 118 g
- **WHEN** mira el costo
- **THEN** la anotación cuesta $ 514, sobre 184 g pagados

#### Scenario: Suprema al horno
- **GIVEN** la suprema cuesta $ 10.000 el kilo y tiene 22,5 g de proteína cruda y 31 g cocida, cada 100 g
- **WHEN** el usuario anota 150 g de suprema al horno
- **THEN** la anotación cuesta $ 2.067, sobre 207 g crudos

#### Scenario: Osobuco hervido
- **GIVEN** el osobuco cuesta $ 10.000 el kilo, tiene 34% de hueso y 21,8 g de proteína cruda y 33,7 g cocida
- **WHEN** el usuario anota 150 g de osobuco cocido
- **THEN** la anotación cuesta $ 3.513, sobre 351 g pagados con hueso

#### Scenario: Muslo, sin dato
- **GIVEN** el muslo no tiene dato de hueso
- **WHEN** el usuario anota 150 g de muslo crudo
- **THEN** se cuentan 150 g
