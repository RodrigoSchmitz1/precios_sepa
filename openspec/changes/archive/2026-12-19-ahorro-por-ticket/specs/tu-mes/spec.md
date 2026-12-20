# Spec Delta

## MODIFIED Requirements

### Requirement: Lo que Changuito te ayudó a ahorrar
Tu mes SHALL mostrar, debajo de lo que te queda, el ahorro acumulado desde el primer gasto real: promos de góndola, promos de bancos y billeteras, y la diferencia con la cadena más cara guardada en cada ticket, con cada parte a la vista. SHALL separar lo que ya te devolvieron de lo que falta. SHALL poder compartirse como imagen con el ahorro y el nombre de Changuito, sin gastos, productos ni súper.

#### Scenario: Ahorro con reintegros pendientes
- **GIVEN** $ 45.000 de ahorro en promos y bancos, de los que $ 6.000 son reintegros que no llegaron
- **WHEN** la persona mira el ahorro
- **THEN** ve "$ 45.000 desde diciembre 2026" y "$ 6.000 todavía te los tienen que devolver"

#### Scenario: Crece con cada ticket
- **GIVEN** un acumulado de $ 45.000
- **WHEN** la persona guarda un ticket con $ 7.000 de ahorro y abre Tu mes
- **THEN** ve $ 52.000

#### Scenario: Compartir
- **WHEN** la persona toca compartir en el ahorro
- **THEN** la imagen muestra el mismo total que la pantalla y Changuito, y no muestra gastos, productos ni súper
