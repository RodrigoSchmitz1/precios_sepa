# Spec Delta

## ADDED Requirements

### Requirement: Del panel del mes a Tu mes
El panel del mes de Mis gastos SHALL tener el enlace "Ver tu mes", que abre `/mes`. Debajo del panel, Mis gastos SHALL mostrar el cartel de socios fundadores, que también lleva a Tu mes. Mis gastos SHALL seguir mostrando lo que ya pasó (en qué gastaste y movimientos), y Tu mes, lo que viene.

#### Scenario: Desde Mis gastos
- **WHEN** la persona toca "Ver tu mes" en el panel
- **THEN** se abre Tu mes con el mismo total gastado que muestra el panel

## REMOVED Requirements

### Requirement: Racha de semanas
**Reason**: premia el acto de cargar y da una imagen de juego. El 14-12, Rodrigo decidió que Changuito no muestre rachas. La constancia la cubre "Mes completo" en Tu mes, que pregunta por compras que faltan.
**Migration**: sacar la línea de racha de Mis gastos. `rachaDeSemanas` puede quedar si la usa otro cálculo (por ejemplo, el informe del mes); si no la usa nadie, se borra.
