# Spec Delta

## ADDED Requirements

### Requirement: Gastos y Tarjetas, una al lado de la otra
`/gastos` y `/tarjeta` SHALL tener arriba las pestañas "Gastos" y "Tarjetas", con la abierta marcada. Cambiar de pestaña SHALL cambiar la dirección, de modo que "atrás" y los enlaces directos funcionen. Cada una SHALL cargarse sin esperar a la otra.

#### Scenario: De Gastos a Tarjetas
- **WHEN** la persona toca "Tarjetas" en Gastos
- **THEN** está en `/tarjeta`, y "atrás" la devuelve a Gastos
