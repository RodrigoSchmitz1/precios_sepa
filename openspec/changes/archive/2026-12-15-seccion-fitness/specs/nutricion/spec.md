## MODIFIED Requirements

### Requirement: Nutrición por peso
La pestaña Alimentos de Fitness SHALL ofrecer los rankings Proteína barata, Proteína liviana y Fibra barata, con una categoría opcional, y SHALL listar hasta 20 productos.
- Proteína barata y Fibra barata SHALL ordenarse del más barato al más caro por 10 g del nutriente. Proteína liviana SHALL ordenarse por gramos de proteína cada 100 kcal, de mayor a menor, y mostrar el precio sin ordenar por él.
- El primero de la lista SHALL decirse en una frase con el producto, la cadena y el valor que ordena.
- Cada fila SHALL mostrar el nombre, el tamaño, la cadena más barata, su precio, el valor que ordena y cuánto trae cada 100 g o 100 ml, y SHALL poder sumarse a Mi compra.
- Para los rankings de proteína SHALL entrar solo productos con al menos 5 g cada 100 g y en los que la proteína aporte al menos el 20% de las calorías. Para fibra, productos con al menos 3 g cada 100 g.
- NO SHALL haber un ranking de calorías más baratas.
- SHALL decir cuántos productos con tabla se compararon y la fuente con su fecha.

#### Scenario: La proteína más barata de la zona
- **GIVEN** el usuario tiene una zona elegida
- **WHEN** abre Alimentos con "Proteína barata"
- **THEN** ve en una frase el producto con los 10 g de proteína más baratos entre las cadenas de su zona, y debajo hasta 20 productos en orden

#### Scenario: Proteína liviana
- **GIVEN** un atún al natural con 26 g de proteína y 116 kcal cada 100 g, y un queso con 25 g y 360 kcal
- **WHEN** el usuario elige "Proteína liviana"
- **THEN** el atún (22,4 g cada 100 kcal) aparece antes que el queso (6,9 g cada 100 kcal)

#### Scenario: Sin calorías baratas
- **WHEN** alguien pide `/api/nutricion/ranking?nutriente=kcal`
- **THEN** recibe 422

#### Scenario: Una harina no es proteína
- **GIVEN** una harina con 10 g de proteína y 340 kcal cada 100 g, el 12% de sus calorías
- **WHEN** el usuario abre Alimentos con "Proteína barata"
- **THEN** la harina no aparece, aunque sus 10 g de proteína sean baratos

#### Scenario: Lentejas sí
- **GIVEN** unas lentejas con 24 g de proteína y 352 kcal cada 100 g, el 27% de sus calorías
- **WHEN** el usuario abre Alimentos con "Proteína barata"
- **THEN** las lentejas pueden aparecer

#### Scenario: Filtrar por categoría
- **WHEN** el usuario elige "Proteína" y la categoría "Lácteos"
- **THEN** la lista solo muestra productos de esa categoría

#### Scenario: Sumar a la compra
- **WHEN** el usuario toca "Sumar" en una fila
- **THEN** el producto queda en Mi compra y la fila dice "✓ En la lista"

