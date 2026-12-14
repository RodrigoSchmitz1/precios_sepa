# Spec Delta

## ADDED Requirements

### Requirement: Tu mes en el menú Más
El menú Más SHALL tener la entrada "Tu mes", primera de la lista, que abre `/mes`. La pantalla SHALL abrirse también desde el panel del mes de Mis gastos y desde el cartel de socios fundadores. La dirección `/historial` SHALL redirigir a `/mes`. Como las demás secciones fuera de la barra, SHALL cargarse recién al abrirla.

#### Scenario: Abrir desde el menú
- **WHEN** la persona toca "Más" y elige "Tu mes"
- **THEN** se abre `/mes`

#### Scenario: Dirección vieja
- **WHEN** alguien abre `/historial`
- **THEN** termina en `/mes`

#### Scenario: No pesa al abrir la app
- **WHEN** un visitante abre la portada
- **THEN** no se descarga el código de Tu mes
