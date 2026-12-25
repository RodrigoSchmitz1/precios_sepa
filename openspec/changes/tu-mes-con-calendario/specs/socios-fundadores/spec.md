# Spec Delta

## MODIFIED Requirements

### Requirement: Distintivo de socio fundador
Quien carga su primer gasto real antes de la fecha de cierre de fundadores SHALL ver "Socio fundador desde <mes y año>" al pie de Tu mes. La fecha de cierre SHALL estar en un solo lugar de la configuración y, mientras no esté definida, el distintivo SHALL seguir abierto. Con cuenta, la fecha de alta SHALL guardarse en el espacio sincronizado y SHALL ganar la más vieja.

#### Scenario: Alta antes del cierre
- **GIVEN** no hay fecha de cierre definida
- **WHEN** la persona carga su primer gasto real en diciembre de 2026
- **THEN** ve "Socio fundador desde diciembre 2026" en Tu mes

#### Scenario: Cambio de teléfono con cuenta
- **GIVEN** una socia fundadora con cuenta entra desde otro teléfono
- **WHEN** se sincroniza
- **THEN** conserva la fecha de alta original
