# Spec Delta

## ADDED Requirements

### Requirement: Lo que la página dice de los gastos especiales
`/privacidad` SHALL tener una sección sobre los gastos especiales que diga: que se guardan en el servidor de Changuito (Firestore de Google, en Estados Unidos) los nombres de los participantes y los gastos que anotan; que los ve y los edita cualquiera que tenga el link; que no se piden cuenta, mail ni teléfono; y que se borran a los 180 días sin uso.

#### Scenario: Leer la sección
- **WHEN** alguien abre `/privacidad`
- **THEN** lee qué se guarda de un gasto especial, que quien tiene el link lo ve y que se borra a los 180 días sin uso
