# Spec Delta

## MODIFIED Requirements

### Requirement: El detalle del producto dice qué cadena cambió el precio
En el detalle, cada cadena con un cambio para mostrar SHALL decir si subió o bajó, cuánto en porcentaje entero y la fecha en formato corto. En una fila de varias cadenas, SHALL decirse sin nombres solo si el cambio es el mismo en todas; si no, SHALL nombrar la cadena que cambió. Una cadena sin cambio para mostrar NO SHALL decir nada sobre su historia.

#### Scenario: Una baja en Día
- **GIVEN** el aceite Cocinero 1,5 L pasó en Día de $ 4.000 a $ 3.600 el 25/11
- **WHEN** el usuario abre el detalle del aceite
- **THEN** la fila de Día dice "Bajó 10% el 25/11"

#### Scenario: Cambió una sola de la fila
- **GIVEN** Disco y Jumbo cobran $ 2.350, y solo Disco cambió, con una suba de 7% el 18/12
- **WHEN** el usuario abre el detalle
- **THEN** la fila "Disco y Jumbo" dice "Disco subió 7% el 18/12"

#### Scenario: Sin cambios recientes
- **GIVEN** ninguna cadena cambió el precio del producto en los últimos 30 días
- **WHEN** el usuario abre el detalle
- **THEN** no ve ninguna línea de subió, bajó ni "sin cambios"
