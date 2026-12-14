# Spec Delta

## ADDED Requirements

### Requirement: Día de vencimiento opcional
Cada tarjeta SHALL poder tener un día de vencimiento del 1 al 31, opcional, que se carga al agregarla o al editarla. Sin día de vencimiento, la agenda de Tu mes SHALL mostrar solo el cierre. El día de vencimiento SHALL no cambiar en qué mes se paga cada cuota, que sigue saliendo del cierre.

#### Scenario: Tarjeta con vencimiento
- **GIVEN** "Visa Galicia" con cierre 25 y vencimiento 5
- **WHEN** la persona mira la agenda de Tu mes el 2
- **THEN** ve "Vence Visa Galicia" el día 5 con lo que se paga en ese resumen

#### Scenario: Tarjeta sin vencimiento
- **GIVEN** una tarjeta solo con cierre
- **WHEN** la persona mira la agenda
- **THEN** ve el cierre y no un vencimiento inventado
