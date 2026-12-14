# socios-fundadores Specification

## Purpose

Reconocer a quienes empiezan a usar Changuito antes del lanzamiento público con un distintivo de socio fundador, y prometer, sin montos ni fechas, que van a tener prioridad cuando lleguen premios de marcas.

## Requirements

### Requirement: Distintivo de socio fundador
Quien carga su primer gasto real antes de la fecha de cierre de fundadores SHALL ver "Socio fundador desde <mes y año>" en el panel de Tu mes. La fecha de cierre SHALL estar en un solo lugar de la configuración y, mientras no esté definida, el distintivo SHALL seguir abierto. Con cuenta, la fecha de alta SHALL guardarse en el espacio sincronizado y SHALL ganar la más vieja.

#### Scenario: Alta antes del cierre
- **GIVEN** no hay fecha de cierre definida
- **WHEN** la persona carga su primer gasto real en diciembre de 2026
- **THEN** ve "Socio fundador desde diciembre 2026" en Tu mes

#### Scenario: Cambio de teléfono con cuenta
- **GIVEN** una socia fundadora con cuenta entra desde otro teléfono
- **WHEN** se sincroniza
- **THEN** conserva la fecha de alta original

### Requirement: Lo que se promete y lo que no
El cartel de socios fundadores SHALL decir que el historial cuenta desde hoy y que, cuando lleguen premios de marcas, se ofrecen primero a quienes tienen más meses con su mes completo. SHALL no mencionar puntos, niveles, montos, premios concretos ni fechas. "Más info" SHALL aclarar que el historial no es dinero ni se canjea, y que no se comparte con marcas sin un permiso aparte.

#### Scenario: Leer el cartel
- **WHEN** la persona toca "Más info" en el cartel
- **THEN** lee que el historial no se canjea por dinero y que nada se comparte sin su permiso

### Requirement: Sin juego
La app SHALL no mostrar niveles, insignias, rachas, puntajes ni celebraciones vinculados a socios fundadores. La prioridad para premios futuros SHALL poder calcularse por dentro (meses con el mes completo) sin mostrarse como ranking.

#### Scenario: Persona con muchos meses
- **GIVEN** una persona con 6 meses completos
- **WHEN** abre Tu mes
- **THEN** ve su distintivo de fundador y no ve ningún nivel, insignia ni posición
