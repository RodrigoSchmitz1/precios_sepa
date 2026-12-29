# Spec Delta

## MODIFIED Requirements

### Requirement: Tus gastos especiales
Con el servicio de gastos especiales prendido, Mis gastos SHALL mostrar "Gastos especiales" con un botón que abre la pantalla para crear uno, y la lista de los que se crearon o abrieron en este teléfono, cada uno con su nombre, si está terminado y el acceso para abrirlo. SHALL poder sacarse uno de la lista del teléfono sin borrarlo para los demás. Ninguno SHALL sumar al total del mes.

#### Scenario: Volver al viaje
- **GIVEN** Rodrigo creó "Bariloche 2027" en su teléfono
- **WHEN** abre Mis gastos
- **THEN** ve "Bariloche 2027" en "Gastos especiales" y tocarlo abre el gasto especial

#### Scenario: Sacarlo de la lista
- **WHEN** Rodrigo saca "Bariloche 2027" de su lista
- **THEN** ya no aparece en su teléfono, y Sofía lo sigue viendo con su link
