# Spec Delta

## ADDED Requirements

### Requirement: El ticket también carga tus comidas
Después de guardar un ticket, la página SHALL decir cuántos de sus productos quedaron listos para anotar en Fitness (los vinculados a SEPA con tabla válida) y ofrecer ir a anotarlos. Si ninguno quedó listo, NO SHALL decir nada de Fitness.

#### Scenario: Ticket con comida
- **GIVEN** el ticket guardado tiene 14 renglones y 9 están vinculados a productos con tabla
- **WHEN** el usuario lo guarda
- **THEN** ve "9 productos quedaron listos para anotar en Fitness" y un botón que abre "Lo que compraste"

#### Scenario: Ticket sin comida
- **GIVEN** el ticket guardado es de una ferretería
- **WHEN** el usuario lo guarda
- **THEN** no ve ningún mensaje de Fitness
