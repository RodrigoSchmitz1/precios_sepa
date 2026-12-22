# Spec Delta

## ADDED Requirements

### Requirement: Las promos de un súper en tarjetas en el celular
En el celular, la página de promos de un súper SHALL mostrarlas en dos columnas con las tarjetas de Inicio: foto, descuento, nombre, precio de promo, precio de lista y lo que cambia la compra. La tarjeta SHALL decir también dónde vale la promo, hasta cuándo y qué respaldo tiene. Tocar una con código SHALL llevar al producto. Los filtros, el buscador, los órdenes y "Avisame" SHALL seguir como están. En la computadora, la página NO SHALL cambiar.

#### Scenario: Mirar todo lo de Carrefour en la góndola
- **GIVEN** la persona está en Carrefour con el celular
- **WHEN** toca "Ver todo lo de Carrefour" en Inicio
- **THEN** ve dos columnas de tarjetas con foto y precio, quietas, y puede filtrar por rubro

#### Scenario: Tarjeta sin foto
- **GIVEN** una promo de verdulería sin foto
- **WHEN** aparece en la página del súper
- **THEN** la tarjeta mide lo mismo que las demás y muestra un icono

#### Scenario: Avisame
- **WHEN** la persona toca "Avisame" en una tarjeta
- **THEN** queda vigilado sin abrir el producto
