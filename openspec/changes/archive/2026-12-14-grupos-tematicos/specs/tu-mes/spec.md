# Spec Delta

## ADDED Requirements

### Requirement: Lo que comprás seguido
Tu mes SHALL mostrar el bloque "Lo que comprás seguido" con hasta 3 grupos, ordenados por lo gastado en el mes. Un grupo SHALL entrar si:
- las líneas de tickets del mes vinculadas a productos de ese grupo suman al menos $ 5.000;
- y esas líneas vienen de al menos 2 compras distintas en los últimos 60 días.

Cada grupo SHALL mostrar:
- lo gastado este mes en el grupo;
- un gráfico chico contra el mismo tramo del mes anterior;
- si en las cadenas de la zona los mismos productos salían al menos $ 1.000 menos, "En <cadena> te salían $ X". Se usa el mismo cálculo y la misma cobertura mínima que lo pagado de más en las frases del mes.

Sin grupos que cumplan, el bloque SHALL no aparecer. Los gastos cargados a mano, sin líneas de producto, SHALL no contar para los grupos. El bloque SHALL no pedir datos al usuario ni ofrecer sumarse a nada.

#### Scenario: Pañales más baratos en otra cadena
- **GIVEN** este mes la persona gastó $ 38.000 en pañales en dos tickets de Carrefour
- **AND** en Coto, en su zona, esos mismos pañales sumaban $ 31.500
- **WHEN** abre Tu mes
- **THEN** ve "Pañales este mes: $ 38.000" con su gráfico y "En Coto te salían $ 31.500"

#### Scenario: Una sola compra de vino
- **GIVEN** la persona compró vino una sola vez en los últimos 60 días
- **WHEN** abre Tu mes
- **THEN** Vino no aparece en el bloque

#### Scenario: Sin tickets
- **GIVEN** la persona solo cargó gastos a mano
- **WHEN** abre Tu mes
- **THEN** no ve el bloque "Lo que comprás seguido"
