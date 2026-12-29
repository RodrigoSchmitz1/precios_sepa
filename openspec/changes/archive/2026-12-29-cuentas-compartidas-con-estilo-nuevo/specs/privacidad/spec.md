# Spec Delta

## ADDED Requirements

### Requirement: Lo que la página dice de dictar un gasto
La sección sobre el dictado SHALL decir que también se puede dictar un gasto compartido, que la voz la pasa a texto el navegador y que Changuito guarda solo el monto y la descripción que la persona confirma.

#### Scenario: Leer la sección
- **WHEN** alguien lee la sección de dictado
- **THEN** lee que de un gasto dictado se guarda lo que confirmó, y no el audio
