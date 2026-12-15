## MODIFIED Requirements

### Requirement: Totales del día y meta
La página SHALL mostrar el total del día de calorías, proteínas, hidratos y grasas. El usuario SHALL poder poner una meta diaria para cada uno de los cuatro, todas opcionales. Con meta, la página SHALL decir cuánto falta o cuánto se pasó en una frase. La página SHALL poder sugerir metas a partir del objetivo y los datos del usuario, pero una meta sugerida SHALL aplicarse solo cuando el usuario la acepta, y SHALL poder editarse.

#### Scenario: Con meta de proteína
- **GIVEN** la meta de proteína es 140 g y el día suma 100 g
- **WHEN** el usuario mira el día
- **THEN** ve "Te faltan 40 g de proteína"

#### Scenario: Meta de hidratos
- **GIVEN** la meta de hidratos es 250 g y el día suma 270 g
- **WHEN** el usuario mira el día
- **THEN** ve "Te pasaste 20 g de hidratos"

#### Scenario: Sin meta
- **GIVEN** el usuario no puso metas
- **WHEN** mira el día
- **THEN** ve solo los totales, sin frases de meta

#### Scenario: Meta sugerida sin aceptar
- **GIVEN** la app sugirió 2.200 kcal
- **WHEN** el usuario no la acepta
- **THEN** la meta de calorías sigue como estaba
