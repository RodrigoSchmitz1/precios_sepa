# precio-por-categoria Specification

## Purpose

Definir cómo se clasifica la gama de un producto (económico, medio, premium) y
cómo se calcula el precio por unidad de una categoría por cadena y por zona, para
que la canasta, el nivel de cada cadena y Tu canasta partan de números estables y
reproducibles.

## Requirements

### Requirement: La gama sale del tercio de precio por unidad
La gama de un producto en una unidad de medida SHALL ser el tercio en que cae su
precio por unidad dentro de su categoría y unidad: el más barato es económico, el
del medio medio y el más caro premium. El precio por unidad del producto SHALL ser
la mediana baja exacta de los precios por unidad de todas sus filas (cadenas,
sucursales y días), sin mayoristas.

#### Scenario: Mediana con cantidad par de filas
- **GIVEN** un producto con cuatro filas a $100, $110, $130 y $500 por unidad
- **WHEN** se calcula su precio por unidad
- **THEN** el precio por unidad es $110, no el promedio $120

#### Scenario: Tres productos en una categoría
- **GIVEN** una categoría con tres productos a $10, $20 y $30 por kilo
- **WHEN** se calcula la gama
- **THEN** el de $10 es económico, el de $20 medio y el de $30 premium

### Requirement: Un empate de precio no cambia la gama entre corridas
Cuando dos productos de la misma categoría y unidad tienen el mismo precio por
unidad y caen en el borde entre dos tercios, la gama de cada uno SHALL decidirse
por su código de producto, siempre en el mismo orden.

#### Scenario: Empate en el borde de dos tercios
- **GIVEN** una categoría con tres productos al mismo precio por unidad, con códigos "a", "b" y "c"
- **WHEN** se calcula la gama dos veces
- **THEN** las dos veces "a" es económico, "b" medio y "c" premium

### Requirement: El recorte y el nivel por categoría son exactos
Los percentiles 10 y 90 que recortan los precios extremos, y la mediana del
precio por unidad de una categoría por cadena, por localidad y por sucursal,
SHALL calcularse sobre todos los valores, por rango más cercano: el percentil k es
el valor en la posición ⌈k·n/100⌉ de los n valores ordenados, y la mediana la de
⌈n/2⌉ (con cantidad par, el menor de los dos del medio).

#### Scenario: Percentiles de diez valores
- **GIVEN** diez precios por unidad de $1 a $10
- **WHEN** se calculan los percentiles del recorte
- **THEN** el percentil 10 es $1 y el 90 es $9

#### Scenario: Mediana del nivel con cantidad par
- **GIVEN** cuatro precios por unidad de $100, $110, $130 y $500 dentro del recorte
- **WHEN** se calcula el nivel
- **THEN** el nivel es $110

### Requirement: Los mismos datos dan la misma gama y los mismos precios por categoría
Dos cálculos de la gama, del nivel por cadena y del precio por localidad y por
sucursal hechos sobre los mismos datos de SEPA SHALL dar exactamente el mismo
resultado, fila por fila.

#### Scenario: Reconstrucción con los mismos datos
- **GIVEN** la gama y los precios por categoría ya calculados
- **WHEN** se vuelven a calcular sin que cambie el crudo
- **THEN** ninguna gama, precio, percentil ni cantidad de muestras cambia
