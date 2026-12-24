# Spec Delta

## MODIFIED Requirements

### Requirement: Confirmar una compra online
Si hay una compra pendiente de hasta 3 días, Mi compra SHALL preguntar "¿Ya pagaste en {súper}?". "Sí, pagué" SHALL guardar el gasto con el total estimado, incluido el retiro o el envío, y sacar de la lista lo que se llevó, con "Corregir" para cambiar el monto, la fecha y con qué se pagó. "Todavía no" SHALL dejar la lista entera y un acceso "Ya pagué". Mis gastos SHALL mostrar la misma pregunta. Pasados 3 días SHALL descartarse sola.

#### Scenario: Confirmar la compra
- **GIVEN** el usuario llevó 10 de sus 12 productos a Día hace un rato, con un total estimado de $ 53.896
- **WHEN** vuelve a Mi compra, toca "Sí, pagué", después "Corregir", y pone $ 53.700 con Mercado Pago
- **THEN** Mis gastos tiene un solo gasto de $ 53.700 en Día, de hoy, con sus 10 productos, y la lista queda con los otros 2

#### Scenario: No la hizo
- **WHEN** el usuario toca "Todavía no"
- **THEN** ve su lista entera con "Sin pagar en Día" y no se guarda ningún gasto

#### Scenario: Se olvida sola
- **GIVEN** el usuario llevó su compra a Carrefour hace 4 días y no contestó
- **WHEN** abre Mis gastos
- **THEN** no ve la pregunta

#### Scenario: Cambió la lista mientras pagaba
- **GIVEN** el usuario llevó 1 leche a Día, y mientras tanto otra persona de la casa la pasó a 3 y sumó pan
- **WHEN** toca "Sí, pagué"
- **THEN** la lista queda con 2 leches y el pan

## ADDED Requirements

### Requirement: Una compra confirmada se guarda una sola vez
Confirmar la misma compra más de una vez, en una o en varias pantallas, SHALL dejar un solo gasto. En un hogar SHALL quedar a nombre de quien confirmó, con el reparto de siempre, y poder corregirse. Mientras no se corrija, SHALL decir que el total es estimado.

#### Scenario: Dos toques
- **WHEN** el usuario confirma en Mi compra y también en Mis gastos, abierto en otra pestaña
- **THEN** hay un solo gasto

#### Scenario: En un hogar
- **GIVEN** Rodrigo y Sofía comparten un hogar
- **WHEN** Sofía confirma una compra de $ 53.896
- **THEN** los dos ven un gasto estimado, pagado por Sofía y repartido entre los dos

### Requirement: El ticket reemplaza al estimado
Al cargar un ticket del mismo súper hasta 7 días después de una compra con total estimado, la app SHALL preguntar si es esa compra. Con "Sí", el ticket SHALL reemplazarla; con "No", SHALL guardarse aparte.

#### Scenario: Es la misma
- **GIVEN** hay una compra estimada en Día de anteayer por $ 53.896
- **WHEN** el usuario escanea el ticket de Día por $ 53.700 y dice que es esa
- **THEN** queda un solo gasto de $ 53.700, con los productos del ticket

#### Scenario: Es otra
- **WHEN** el usuario dice que no es esa compra
- **THEN** quedan los dos gastos
