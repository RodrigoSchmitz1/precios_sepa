# Spec Delta

## ADDED Requirements

### Requirement: Tu historial en el menú Más
El menú Más SHALL tener la entrada "Tu historial", primera de la lista, con el nivel actual del usuario al lado ("Constante"). SHALL abrir la pantalla Tu historial en `/historial`, que también se abre desde la tarjeta de socios fundadores de Mis gastos. Como las demás secciones fuera de la barra, SHALL cargarse recién al abrirla.

#### Scenario: Abrir desde el menú
- **GIVEN** el usuario tiene 5 semanas con compras
- **WHEN** toca "Más"
- **THEN** ve "Tu historial · Constante" primero y, al tocarlo, abre `/historial`

#### Scenario: No pesa al abrir la app
- **WHEN** un visitante abre la portada
- **THEN** no se descarga el código de la pantalla Tu historial
