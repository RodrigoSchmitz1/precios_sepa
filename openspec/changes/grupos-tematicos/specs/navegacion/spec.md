# Spec Delta

## ADDED Requirements

### Requirement: Grupos en el menú Más
El menú Más SHALL tener la entrada "Grupos", que abre `/grupos` con todos los grupos. Los grupos a los que el usuario se sumó SHALL aparecer primero. La pantalla SHALL cargarse recién al abrirla.

#### Scenario: Abrir Grupos
- **WHEN** el usuario toca "Más" y elige "Grupos"
- **THEN** ve los 7 grupos, con los suyos primero
