## ADDED Requirements

### Requirement: Recordar la compra que se llevó al súper
Al tocar "Cargar en el carrito de {súper}", el teléfono SHALL guardar una compra pendiente con el súper, cada producto que se llevó (código, nombre, cantidad y precio en esa cadena) y el total estimado. Una sola compra pendiente SHALL existir a la vez: llevar otra SHALL reemplazarla. La compra pendiente SHALL NOT salir del teléfono.

#### Scenario: Llevar la compra a Día
- **GIVEN** la lista tiene 12 productos y la cifra es "$ 54.984 en Día"
- **WHEN** el usuario toca "Cargar en el carrito de Día"
- **THEN** el teléfono guarda una compra pendiente en Día con los productos que Día tiene online y el total estimado

#### Scenario: Llevar otra compra
- **GIVEN** hay una compra pendiente en Día
- **WHEN** el usuario lleva su compra a Carrefour
- **THEN** la compra pendiente pasa a ser la de Carrefour
