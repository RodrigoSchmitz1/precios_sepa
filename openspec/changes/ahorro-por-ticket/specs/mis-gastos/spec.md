# Spec Delta

## MODIFIED Requirements

### Requirement: Lo que ahorraste en el mes
Mis gastos SHALL mostrar cuánto ahorró el usuario en el mes, partido en promos de góndola (los descuentos de los tickets), promos de su banco o billetera (lo guardado con cada gasto) y la diferencia con la cadena más cara de la zona (lo guardado con cada ticket). SHALL decir también cuánto más podía ahorrar: la diferencia entre lo pagado y la cadena más barata de la zona con la mejor promo de ese día que el usuario puede usar, cuando se puede calcular.

#### Scenario: Un mes con promos de los dos tipos
- **GIVEN** en noviembre los tickets traen $ 2.994 de descuentos y dos gastos guardan $ 4.310 de promos bancarias, sin comparaciones guardadas
- **WHEN** el usuario abre noviembre
- **THEN** ve "Lo que ahorraste: $ 7.304", con $ 2.994 de promos de góndola y $ 4.310 de tu banco o billetera

#### Scenario: Con diferencia de zona
- **GIVEN** además un ticket guarda $ 3.500 de diferencia con la cadena más cara
- **WHEN** el usuario abre noviembre
- **THEN** ve $ 10.804, con $ 3.500 en su propio renglón

#### Scenario: Sin promos bancarias marcadas
- **GIVEN** ningún gasto del mes dice con qué se pagó
- **WHEN** el usuario abre el mes
- **THEN** no ve un importe de banco y ve una invitación a marcar con qué paga

### Requirement: Panel del mes
Mis gastos SHALL abrir con el panel principal del mes. La cifra grande es el total gastado. Los indicadores son:
- el presupuesto, como un anillo con el porcentaje usado (solo si hay presupuesto);
- lo que ahorraste, con las mismas partes que "Lo que ahorraste en el mes";
- lo que te tienen que devolver;
- la cantidad de compras.

Un indicador sin dato SHALL no ocupar lugar.

#### Scenario: Con presupuesto y reintegros pendientes
- **GIVEN** un presupuesto de $ 400.000, $ 260.000 gastados y $ 12.000 de reintegros pendientes
- **WHEN** el usuario abre Mis gastos
- **THEN** el panel muestra $ 260.000, un anillo del 65 % y "Te tienen que devolver $ 12.000"

#### Scenario: Sin presupuesto
- **GIVEN** el usuario no cargó presupuesto
- **WHEN** abre Mis gastos
- **THEN** el anillo no aparece y los demás indicadores ocupan su lugar

### Requirement: El ticket también carga tus comidas
Después de guardar un ticket, la página SHALL decir, dentro del resultado del ticket, cuántos de sus productos quedaron listos para anotar en Fitness (los vinculados a SEPA con tabla válida) y ofrecer ir a anotarlos. Si ninguno quedó listo, NO SHALL decir nada de Fitness.

#### Scenario: Ticket con comida
- **GIVEN** el ticket guardado tiene 14 renglones y 9 están vinculados a productos con tabla
- **WHEN** el usuario lo guarda
- **THEN** ve "9 productos quedaron listos para anotar en Fitness" y un botón que abre "Lo que compraste"

#### Scenario: Ticket sin comida
- **GIVEN** el ticket guardado es de una ferretería
- **WHEN** el usuario lo guarda
- **THEN** no ve ningún mensaje de Fitness
