## ADDED Requirements

### Requirement: Más barato como vidriera de categorías
Más barato SHALL mostrar arriba, en una línea, la cadena que gana en más categorías y en cuántas. Debajo SHALL ir una tarjeta por categoría, con la foto de un producto típico, el nombre, la cadena que gana con su color y en qué porcentaje de lo que vende. Un selector SHALL filtrar por rubro: Alimentos, Limpieza, Higiene y Otros. Tocar una tarjeta SHALL mostrar el detalle cadena por cadena.

#### Scenario: Abrir Más barato en Palermo
- **GIVEN** la zona es Palermo
- **WHEN** el usuario abre Más barato
- **THEN** ve "Market (Carrefour), la que gana en más cosas cerca tuyo" y tarjetas con foto para cada categoría de Alimentos

#### Scenario: Cambiar de rubro
- **WHEN** el usuario elige Limpieza
- **THEN** ve solo las categorías de limpieza

#### Scenario: Ver una categoría
- **WHEN** el usuario toca la tarjeta de Yerba mate
- **THEN** ve cada cadena con su porcentaje, como hasta ahora
