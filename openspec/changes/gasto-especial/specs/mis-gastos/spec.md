# Spec Delta

## ADDED Requirements

### Requirement: Tus gastos especiales
Con el servicio de gastos especiales prendido, Mis gastos SHALL mostrar una tarjeta "Gastos especiales" con el botón "Nuevo gasto especial" y la lista de los gastos especiales que se crearon o abrieron en este teléfono, cada uno con su nombre, si está cerrado y el link para abrirlo. SHALL poder sacarse uno de la lista del teléfono sin borrarlo para los demás. Ninguno SHALL sumar al total del mes.

#### Scenario: Volver al viaje
- **GIVEN** Rodrigo creó "Bariloche 2027" en su teléfono
- **WHEN** abre Mis gastos
- **THEN** ve "Bariloche 2027" en "Gastos especiales" y tocarlo abre el gasto especial

#### Scenario: Sacarlo de la lista
- **WHEN** Rodrigo saca "Bariloche 2027" de su lista
- **THEN** ya no aparece en su teléfono, y Sofía lo sigue viendo con su link
