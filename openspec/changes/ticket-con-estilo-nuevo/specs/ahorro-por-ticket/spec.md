# Spec Delta

## ADDED Requirements

### Requirement: El ticket de papel acompaña el resultado
El papel que muestra los renglones durante la lectura SHALL quedar a la vista en el resultado, como la parte de abajo, con los puntos si corresponden, el gasto y Fitness. El ahorro y el gráfico SHALL ir arriba, sobre fondo oscuro. El papel SHALL ser blanco también en modo oscuro. "Listo" SHALL verse siempre, sin tapar ni dejar asomar texto. Con "Reducir movimiento" el papel SHALL aparecer directamente en su lugar.

#### Scenario: Termina la lectura
- **WHEN** termina la lectura de un ticket con ahorro
- **THEN** el papel baja, arriba aparece la cifra y en el papel quedan el gasto y Fitness

#### Scenario: Productos reconocidos
- **GIVEN** un ticket de Carrefour de $ 53.796 con 15 de 20 productos reconocidos
- **WHEN** la persona mira el papel
- **THEN** lee Carrefour, $ 53.796 y "15 de 20 productos reconocidos" junto al gasto

#### Scenario: Teléfono chico
- **GIVEN** un teléfono de 360 × 640
- **WHEN** la persona ve el resultado
- **THEN** ve "Listo" sin desplazarse y puede desplazar el resto

#### Scenario: Puntos apagados
- **GIVEN** los puntos apagados
- **WHEN** la persona ve el papel
- **THEN** la primera fila es la del gasto, sin un hueco
