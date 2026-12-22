# Spec Delta

## MODIFIED Requirements

### Requirement: Ticket leído
Al guardar un gasto desde la foto de un ticket, Mis gastos SHALL mostrar una animación de "ticket leído" de 2 segundos como máximo, sea cual sea la cantidad de líneas: las líneas aparecen una a una y cada producto vinculado con SEPA lleva una marca y su foto si la hay. Un toque SHALL saltearla. Después SHALL quedar el resultado del ticket (capability `ahorro-por-ticket`), con cuántos productos se reconocieron. Con "Reducir movimiento" SHALL mostrarse directamente el resultado.

#### Scenario: Ticket con 20 líneas, 15 vinculadas
- **GIVEN** un ticket leído con 20 líneas, 15 vinculadas por código o por candidato
- **WHEN** el usuario confirma y guarda
- **THEN** ve las líneas aparecer, las vinculadas con su marca, y termina en el resultado con "15 de 20 productos reconocidos"

#### Scenario: Ticket largo
- **GIVEN** un ticket de 60 líneas
- **WHEN** el usuario confirma y guarda
- **THEN** a los 2 segundos ya está en el resultado

#### Scenario: Saltear
- **WHEN** el usuario toca la animación
- **THEN** pasa directo al resultado
