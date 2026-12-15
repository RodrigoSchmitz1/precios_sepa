## ADDED Requirements

### Requirement: Con dos empresas, el precio de menos de la mitad no es creíble
Si un producto tiene precio en exactamente dos empresas de supermercado, el precio más bajo NO SHALL ser creíble cuando es menor que el piso creíble (hoy 0,5) por el precio de la otra empresa. Ese precio SHALL quedar marcado como sin verificar, como cualquier precio fuera de rango, y NO SHALL usarse para el más barato, la brecha, los rankings ni el costo de Mis comidas. El precio más alto de las dos SHALL seguir siendo creíble. Con tres empresas o más, SHALL seguir la regla de la mediana. Con una sola, el precio SHALL seguir siendo creíble.

#### Scenario: Arroz a $ 190 contra $ 1.320
- **GIVEN** un arroz tiene precio solo en California ($ 190) y La Agrícola Regional ($ 1.320)
- **WHEN** se arma el mart
- **THEN** el precio de California queda sin verificar, y el más barato del producto es el de La Agrícola Regional, con brecha 0

#### Scenario: Dos precios parecidos
- **GIVEN** un producto tiene precio solo en dos empresas, $ 1.200 y $ 1.400
- **WHEN** se arma el mart
- **THEN** los dos son creíbles
