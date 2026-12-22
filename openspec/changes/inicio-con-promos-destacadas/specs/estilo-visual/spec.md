# Spec Delta

## MODIFIED Requirements

### Requirement: Movimiento medido
Cada pantalla SHALL tener como mucho un efecto protagonista. Los movimientos SHALL durar hasta 300 ms, y hasta 500 ms los de una capa que ocupa la pantalla. Las promos destacadas de Inicio SHALL poder caer y rebotar en hasta 1 segundo, al aparecer y al cambiar de súper. Las listas para recorrer precios, como las tarjetas de Inicio y las promos de un súper, SHALL NOT moverse solas, rebotar ni inclinarse. Con "Reducir movimiento" SHALL mostrarse el estado final sin desplazamientos. Ninguna animación SHALL impedir tocar.

#### Scenario: Reducir movimiento
- **GIVEN** el teléfono tiene "Reducir movimiento"
- **WHEN** la persona abre una promo de Inicio
- **THEN** la ficha aparece completa, sin crecer

#### Scenario: Cambiar de súper con "Reducir movimiento"
- **GIVEN** el teléfono tiene "Reducir movimiento"
- **WHEN** la persona toca otro súper
- **THEN** la promo nueva aparece en su lugar, sin caer

#### Scenario: Agregar mientras rebota
- **WHEN** la persona toca "Agregar" antes de que la promo termine de rebotar
- **THEN** se agrega en el momento

#### Scenario: Recorrer todas las promos
- **WHEN** la persona baja por las promos de Carrefour
- **THEN** las tarjetas están quietas y solo se hunden apenas al tocarlas
