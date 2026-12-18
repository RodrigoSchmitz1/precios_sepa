# Spec Delta

## MODIFIED Requirements

### Requirement: Acciones rápidas a la vista
Hoy SHALL mostrar siempre, sin abrir otro menú, cuatro acciones: Del súper, Escanear, Buscar y Repetir ayer. "Del súper" SHALL verse solo si "Lo que compraste" tiene productos para anotar, y SHALL abrir "Anotar" en esa sección. "Repetir ayer" SHALL verse solo si ayer tiene anotaciones. NO SHALL haber acción de foto del plato.

#### Scenario: Repetir ayer desde el resumen
- **GIVEN** ayer tiene anotaciones
- **WHEN** el usuario toca "Repetir ayer" en Hoy
- **THEN** hoy recibe lo de ayer, con "Deshacer"

#### Scenario: Del súper
- **GIVEN** el usuario guardó un ticket ayer con 6 productos con tabla
- **WHEN** toca "Del súper" en Hoy
- **THEN** se abre "Anotar" en "Lo que compraste" con esos 6 productos

#### Scenario: Sin tickets
- **GIVEN** el usuario no guardó tickets en los últimos 14 días
- **WHEN** abre Hoy
- **THEN** no ve "Del súper" y ve Escanear, Buscar y, si corresponde, Repetir ayer
