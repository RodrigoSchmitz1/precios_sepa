# Spec Delta

## ADDED Requirements

### Requirement: Tus grupos en la portada
Debajo de las promos del día, la portada SHALL mostrar "Tus grupos": primero los grupos a los que el usuario se sumó, cada uno con su promo de hoy más fuerte cerca. Si no se sumó a ninguno, SHALL mostrar una tira con todos los grupos para elegir.

#### Scenario: Sin grupos
- **GIVEN** el usuario no se sumó a ningún grupo
- **WHEN** abre la portada
- **THEN** ve una tira con los 7 grupos y cada uno abre su página

#### Scenario: Con un grupo
- **GIVEN** el usuario se sumó a Perros y eligió zona
- **WHEN** abre la portada
- **THEN** ve Perros primero, con su promo de hoy más fuerte cerca, y después los demás grupos
