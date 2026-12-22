# Spec Delta

## MODIFIED Requirements

### Requirement: Panel principal con la cifra que importa
Cada pantalla personal SHALL abrir con una sola cifra grande, una frase que la explica en una línea y, debajo, como máximo cuatro indicadores. En Tarjetas, la rueda de tarjetas SHALL ir antes de la cifra. La cifra SHALL animarse desde cero hasta su valor en menos de 900 ms la primera vez que se ve en la sesión; al cambiar, SHALL correr desde el valor anterior.

#### Scenario: Abrir Mis gastos con datos
- **GIVEN** el usuario tiene gastos en diciembre
- **WHEN** abre Mis gastos
- **THEN** ve el total del mes como cifra grande, que llega a su valor en menos de 900 ms, con una frase de una línea y hasta cuatro indicadores

#### Scenario: Cambiar de mes
- **GIVEN** la cifra muestra $ 900.000
- **WHEN** el usuario pasa a un mes de $ 700.000
- **THEN** la cifra baja de $ 900.000 a $ 700.000, sin volver a cero
