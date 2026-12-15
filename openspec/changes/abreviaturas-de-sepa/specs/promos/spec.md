## ADDED Requirements

### Requirement: El buscador de promos encuentra palabras, con abreviaturas
El buscador de productos de Promos (mapa, página de una categoría y página de un súper) SHALL buscar con las reglas de búsqueda de Mismo producto: palabras, plural y ortografía tolerada, sin distinguir mayúsculas ni tildes. Las palabras de la promo SHALL incluir las completas de sus abreviaturas y cómo describen ese producto las otras cadenas. El orden SHALL seguir siendo el de la página.

#### Scenario: Hamburguesa
- **GIVEN** una promo "HAMB CLASICA X12 SWIFT"
- **WHEN** el usuario busca "hamburguesa"
- **THEN** esa promo aparece

#### Scenario: Lo que dice otra cadena
- **GIVEN** una promo "HAMB PARRI 2UD" cuyo producto otra cadena describe "HAMBURGUESA PARRILLERAS UNION GANADERA X 2 UNI"
- **WHEN** el usuario busca "union ganadera"
- **THEN** esa promo aparece

#### Scenario: Pan no es empanada
- **WHEN** el usuario busca "pan" en Promos
- **THEN** no aparecen tapas de empanada

#### Scenario: Sin tildes
- **WHEN** el usuario busca "jabón" o "jabon"
- **THEN** aparecen las mismas promos, también las que dicen "JAB"

### Requirement: Buscar promos no consulta BigQuery
Ninguna búsqueda de promos SHALL consultar BigQuery: todas SHALL resolverse en memoria sobre el índice del mapa.

#### Scenario: Endpoint viejo retirado
- **WHEN** alguien pide `/api/promos?busqueda=leche`
- **THEN** responde 404 y no se ejecuta ninguna consulta
