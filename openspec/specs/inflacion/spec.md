# inflacion Specification

## Purpose
Medir cuánto se movieron los precios de supermercado en el mes, por categoría y
para la canasta básica, y comunicar sobre qué alcance se midió.

## Requirements

### Requirement: La inflación es nacional
La página de Inflación SHALL medir con todas las cadenas de súper del país, sin
mayoristas, tenga o no el usuario una zona elegida, y SHALL decir que es de todo
el país cuando hay una zona elegida.

#### Scenario: Inflación con zona elegida
- **GIVEN** la zona es "Palermo, CABA"
- **WHEN** el usuario abre Inflación
- **THEN** ve las mismas cifras que sin zona, con una aclaración de que son de todo el país

#### Scenario: Los mayoristas no mueven el índice
- **GIVEN** el interruptor de mayoristas se enciende
- **WHEN** corre dbt
- **THEN** el índice de ese día es el mismo que sin mayoristas

### Requirement: Los mismos datos dan el mismo índice
El factor diario del índice de cada cadena y categoría SHALL ser el mismo, hasta
el último decimal, en dos cálculos hechos sobre los mismos datos de SEPA. El
precio de cada producto en el día SHALL ser la mediana baja exacta de sus filas, y
la media geométrica de los relativos SHALL sumarse de forma exacta, sin depender
del orden en que se sumen.

#### Scenario: Reconstrucción con los mismos datos
- **GIVEN** el factor de una fecha ya calculado
- **WHEN** se vuelve a calcular esa fecha sin que cambie el crudo
- **THEN** el factor, la fecha base y la cantidad de productos pareados son idénticos

#### Scenario: Precio del producto en el día con cantidad par
- **GIVEN** un producto de una cadena con cuatro filas en el día a $100, $110, $130 y $500 por unidad
- **WHEN** se arma el pareo del índice
- **THEN** el precio del producto ese día es $110
