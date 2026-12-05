# Spec Delta

## ADDED Requirements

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
