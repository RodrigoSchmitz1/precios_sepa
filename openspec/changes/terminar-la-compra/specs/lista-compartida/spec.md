# Spec Delta

## ADDED Requirements

### Requirement: Quién pidió cada producto
En un hogar, cada producto que sumó otra persona SHALL decir su nombre en la lista. Lo propio SHALL NOT llevar nombre, y sin hogar SHALL NOT verse ninguno. Cambiar la cantidad o tachar SHALL NOT cambiar quién lo pidió. Si esa persona ya no está en el hogar, el producto SHALL quedar sin nombre. El link para compartir SHALL NOT llevar los nombres.

#### Scenario: Lo pidió Sofía
- **GIVEN** Sofía dictó "manteca" y Rodrigo sumó yerba
- **WHEN** Rodrigo abre Mi compra
- **THEN** la manteca dice "Sofía" y la yerba no dice nada

#### Scenario: Cambia la cantidad otro
- **GIVEN** la manteca la pidió Sofía
- **WHEN** Rodrigo la pasa a 2
- **THEN** sigue diciendo "Sofía"
