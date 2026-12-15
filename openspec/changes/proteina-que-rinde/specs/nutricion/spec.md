## MODIFIED Requirements

### Requirement: Nutrición por peso
La sección "Nutrición por peso" SHALL dejar elegir un nutriente (proteína, calorías o fibra) y, opcionalmente, una categoría, y SHALL listar hasta 20 productos ordenados del más barato al más caro por ese nutriente.
- El titular SHALL decir en una frase el primero de la lista: el producto, la cadena y el precio del nutriente.
- Cada fila SHALL mostrar el nombre, el tamaño, la cadena más barata, su precio, el precio del nutriente y cuánto trae cada 100 g o 100 ml. Cada fila SHALL poder sumarse a Mi compra.
- Para proteína SHALL entrar solo productos con al menos 5 g cada 100 g y en los que la proteína aporte al menos el 20% de las calorías (4 × proteínas ÷ kcal). Para fibra, productos con al menos 3 g cada 100 g.
- SHALL decir cuántos productos con tabla se compararon y que los datos son de Open Food Facts, con la fecha en que se bajaron.

#### Scenario: La proteína más barata de la zona
- **GIVEN** el usuario tiene una zona elegida
- **WHEN** abre Nutrición por peso con "Proteína"
- **THEN** ve como titular el producto con los 10 g de proteína más baratos entre las cadenas de su zona, con la cadena y el precio, y debajo hasta 20 productos en orden

#### Scenario: Una harina no es proteína
- **GIVEN** una harina con 10 g de proteína y 340 kcal cada 100 g, el 12% de sus calorías
- **WHEN** el usuario abre Nutrición por peso con "Proteína"
- **THEN** la harina no aparece, aunque sus 10 g de proteína sean baratos

#### Scenario: Lentejas sí
- **GIVEN** unas lentejas con 24 g de proteína y 352 kcal cada 100 g, el 27% de sus calorías
- **WHEN** el usuario abre Nutrición por peso con "Proteína"
- **THEN** las lentejas pueden aparecer

#### Scenario: Filtrar por categoría
- **WHEN** el usuario elige "Proteína" y la categoría "Lácteos"
- **THEN** la lista solo muestra productos de esa categoría

#### Scenario: Sumar a la compra
- **WHEN** el usuario toca "Sumar" en una fila
- **THEN** el producto queda en Mi compra y la fila dice "✓ En la lista"
