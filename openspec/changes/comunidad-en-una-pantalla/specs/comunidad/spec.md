## MODIFIED Requirements

### Requirement: La Comunidad real
`/comunidad` SHALL ser una sola pantalla, sin solapas: las marcas de la persona, pedir un desafío y todas las marcas. SHALL mostrar solo datos reales: los requisitos sobre elegidos, "Para vos", solapas, premios, videos y perfiles valen para la demostración. Los enlaces que antes abrían "Desafíos" o "Siguiendo" SHALL llevar a esa parte de la pantalla. "Atrás" SHALL volver a la misma altura, con el foco en lo que se había tocado.

#### Scenario: Volver de una marca
- **GIVEN** la persona bajó varias pantallas y abrió Skip
- **WHEN** toca "atrás"
- **THEN** ve Comunidad a la misma altura, con lo que había buscado

#### Scenario: Enlace directo
- **WHEN** abre el enlace de una marca
- **THEN** la ve completa, y "Volver" la lleva a Comunidad

#### Scenario: Enlace viejo
- **WHEN** abre `/comunidad?v=desafios`
- **THEN** ve la parte de los desafíos, sin un error
