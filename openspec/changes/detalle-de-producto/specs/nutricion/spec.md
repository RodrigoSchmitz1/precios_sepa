# Spec Delta

## MODIFIED Requirements

### Requirement: La nutrición en el detalle del producto
El detalle de un producto SHALL mostrar su nutrición.
- Con tabla, SHALL mostrar a la vista calorías, proteína, azúcar y grasas cada 100 g o 100 ml, las que tenga, y plegados los demás valores y el precio de 10 g de proteína.
- Sin tabla, SHALL decir "Todavía no tenemos su tabla nutricional" y NO SHALL mostrar valores estimados.
- SHALL decir que los datos son de Open Food Facts y pueden tener errores.

#### Scenario: Escanear un yogur con tabla
- **WHEN** el usuario escanea un yogur que tiene tabla y abre su detalle
- **THEN** ve los cuatro valores cada 100 g, y en "Ver la tabla completa" el resto y el precio de 10 g de proteína

#### Scenario: Falta un valor
- **GIVEN** la tabla no informa el azúcar
- **WHEN** el usuario abre el detalle
- **THEN** ve los otros tres valores, y no un cero

#### Scenario: Un producto sin tabla
- **WHEN** el usuario abre un producto que no tiene tabla
- **THEN** lee "Todavía no tenemos su tabla nutricional"
