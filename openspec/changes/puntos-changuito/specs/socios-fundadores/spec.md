## MODIFIED Requirements

### Requirement: Lo que se promete y lo que no
El cartel de socios fundadores SHALL decir que el historial cuenta desde hoy y que, cuando lleguen premios de marcas, se ofrecen primero a quienes tienen más meses con su mes completo. Cuando los puntos estén activos, el cartel SHALL poder decir que los socios fundadores suman el doble de puntos hasta el cierre. SHALL no mencionar montos, niveles, premios concretos ni fechas. "Más info" SHALL aclarar que el historial no es dinero ni se canjea, y que no se comparte con marcas sin un permiso aparte.

#### Scenario: Leer el cartel
- **WHEN** la persona toca "Más info" en el cartel
- **THEN** lee que el historial no se canjea por dinero y que nada se comparte sin su permiso

#### Scenario: Puntos activos
- **GIVEN** los puntos están activos
- **WHEN** una socia fundadora lee el cartel
- **THEN** lee que suma el doble de puntos y no lee ningún monto, premio ni fecha
