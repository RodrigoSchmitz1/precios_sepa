## ADDED Requirements

### Requirement: La búsqueda entiende las abreviaturas de SEPA
Las palabras de un producto SHALL incluir las completas de sus abreviaturas según el diccionario de abreviaturas. Una palabra entera buscada SHALL encontrar el producto que solo la tiene abreviada. Las reglas de "La búsqueda encuentra palabras, no pedazos" SHALL seguir valiendo.

#### Scenario: Hamburguesa abreviada en todas las cadenas
- **GIVEN** un producto que todas las cadenas describen con "HAMB"
- **WHEN** el usuario busca "hamburguesa"
- **THEN** el producto aparece

#### Scenario: Pañales no trae pan
- **WHEN** el usuario busca "pañales"
- **THEN** no aparecen productos solo porque dicen "PAN"

### Requirement: El producto se muestra con su nombre desplegado
Mismo producto, Tu lista y las tarjetas de promos SHALL mostrar el nombre desplegado según "El nombre se muestra completo sin inventar". El orden de la búsqueda por "el nombre que muestra la página" SHALL usar ese nombre.

#### Scenario: Una búsqueda que ya andaba
- **WHEN** el usuario busca "fideos"
- **THEN** los resultados siguen siendo fideos, y los que decían "FID" también se ven como "Fideos"
