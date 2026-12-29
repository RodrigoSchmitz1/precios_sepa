# Spec Delta

## MODIFIED Requirements

### Requirement: Inicio y Ofertas en el celular
En el celular, la portada SHALL ser Inicio, una sola pantalla corta, y `/ofertas` SHALL ser la pantalla de las ofertas por súper y góndola, a un toque desde Inicio. Los avisos de la persona SHALL verse en Inicio, debajo de las destacadas, solo cuando hay alguno. En la computadora, la portada SHALL mostrar todo junto.

#### Scenario: Llegar a las demás ofertas
- **WHEN** la persona toca "Todas las ofertas" en Inicio
- **THEN** ve `/ofertas` con los súper de su zona, sus góndolas y el acceso al mapa

#### Scenario: Ver todo lo de un súper
- **WHEN** toca "Ver todo lo de Día" en Inicio
- **THEN** ve la misma pantalla con Día elegido

#### Scenario: Sin avisos
- **GIVEN** la persona no tiene avisos
- **WHEN** abre Inicio
- **THEN** no ve un hueco ni un título de avisos
