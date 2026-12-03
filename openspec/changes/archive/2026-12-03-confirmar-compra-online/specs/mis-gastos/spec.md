## ADDED Requirements

### Requirement: Confirmar una compra online
Si hay una compra pendiente de hasta 3 días, Mi compra y Mis gastos SHALL mostrar "¿Hiciste la compra en {súper}?" con el total estimado. Con "Sí" SHALL dejar corregir el total y la fecha, elegir con qué se pagó y guardar el gasto. Con "No la hice" SHALL descartar la compra pendiente. Pasados 3 días, la compra pendiente SHALL descartarse sola, sin preguntar.

#### Scenario: Confirmar la compra
- **GIVEN** el usuario llevó su compra a Día hace un rato, con un total estimado de $ 54.984
- **WHEN** vuelve a Mi compra, toca "Sí", corrige el total a $ 53.700 y elige que pagó con Mercado Pago
- **THEN** Mis gastos tiene un gasto de $ 53.700 en Día, de hoy, con sus 11 productos y el ahorro del banco si correspondía, y la pregunta desaparece

#### Scenario: No la hizo
- **WHEN** el usuario toca "No la hice"
- **THEN** la pregunta desaparece y no se guarda ningún gasto

#### Scenario: Se olvida sola
- **GIVEN** el usuario llevó su compra a Carrefour hace 4 días y no contestó
- **WHEN** abre Mis gastos
- **THEN** no ve la pregunta

### Requirement: Una compra online es un gasto con productos
Un gasto confirmado desde una compra online SHALL guardarse con origen "online" y una línea por producto, vinculada a SEPA por su código. SHALL contar como un ticket leído para lo que más compraste, la compra habitual y la comparación con la cadena más barata. En los movimientos y en el Excel SHALL decir "Compra online".

#### Scenario: Lo que más compraste
- **GIVEN** el usuario confirmó una compra online en Día con yerba Amanda
- **WHEN** mira "Lo que más compraste" en Mis gastos
- **THEN** la yerba Amanda cuenta en ese mes

#### Scenario: El Excel
- **WHEN** el usuario baja el Excel del mes
- **THEN** ese gasto dice "Compra online" donde los otros dicen "Foto del ticket" o "Anotado a mano"
