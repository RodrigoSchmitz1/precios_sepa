## ADDED Requirements

### Requirement: Anotar con lo que ya sabe
"Anotar un gasto" SHALL empezar por un campo "¿Dónde o en qué?" que sugiera los súper conocidos y los comercios o detalles que la persona ya anotó. Cuando el texto coincide con uno ya usado (sin importar mayúsculas, tildes ni espacios de más), el rubro SHALL ponerse solo con el de su último gasto: "Súper" si fue un súper, el rubro si no. El monto de ese último gasto SHALL aparecer como guía en el campo de monto, sin completarlo. La persona SHALL poder cambiar el rubro igual, y su elección SHALL quedar mientras no cambie el texto.

La memoria SHALL salir de los gastos guardados, sin una clave aparte. Un súper de la lista de súper conocidos que nunca se anotó SHALL contar como "Súper".

#### Scenario: Edenor vuelve a Servicios
- **GIVEN** el 05/11 la persona anotó "Edenor" en Servicios por $ 18.500
- **WHEN** en diciembre escribe "edenor" en "¿Dónde o en qué?"
- **THEN** el rubro queda en Servicios y el monto muestra "$ 18.500" como guía, vacío

#### Scenario: Un súper
- **WHEN** escribe "Coto"
- **THEN** el rubro queda en Súper y el gasto se guarda con Coto como súper

#### Scenario: Cambiar el rubro a mano
- **GIVEN** "Farmacity" quedó en Salud la última vez
- **WHEN** escribe "Farmacity" y cambia el rubro a Súper
- **THEN** el gasto se guarda en Súper y la próxima vez "Farmacity" sugiere Súper

#### Scenario: Algo nuevo
- **WHEN** escribe un texto que nunca usó
- **THEN** el rubro no cambia

### Requirement: Repetir un gasto
Al anotar un gasto nuevo, la página SHALL mostrar arriba del formulario hasta 3 botones con los últimos gastos anotados a mano que no se repiten entre sí (mismo rubro y mismo texto), con el icono del rubro, el texto y el monto. Tocar uno SHALL completar el rubro, el texto, el monto y "Con qué pagaste" con lo de ese gasto y la fecha de hoy, sin guardar. Los gastos de foto, online y fijos no SHALL aparecer en esos botones. Cada gasto anotado a mano SHALL tener "Repetir hoy" en su detalle, que abre el formulario completado igual.

#### Scenario: Repetir el delivery
- **GIVEN** el último gasto a mano fue Delivery, "Pedidos Ya", $ 12.000, el 01/12
- **WHEN** el 07/12 la persona toca ese botón y después "Guardar"
- **THEN** queda un gasto nuevo de Delivery, "Pedidos Ya", $ 12.000, del 07/12, y el del 01/12 sigue igual

#### Scenario: Sin gastos a mano
- **GIVEN** la persona solo cargó tickets con foto
- **WHEN** abre "Anotar un gasto"
- **THEN** no ve botones para repetir

### Requirement: Gastos fijos de cada mes
Al anotar un gasto nuevo que no es del súper, el formulario SHALL ofrecer "Se repite todos los meses". Al guardar con la casilla marcada, el gasto SHALL guardarse y quedar como fijo, con su rubro, su texto, su monto, el día de su fecha y quién pagó. Cada mes desde el siguiente, cuando llega ese día (o el último día del mes, si el mes es más corto), Mis gastos SHALL anotarlo solo con el monto actual del fijo. Los gastos que se anotan solos SHALL marcarse "Fijo" en Movimientos y SHALL contar como cualquier otro gasto.

Una tarjeta "Tus gastos fijos" SHALL listarlos con su monto y su día, y SHALL dejar cambiar el monto y el día, o dejar de repetirlo. Esos cambios SHALL valer para los meses siguientes, sin tocar los gastos ya anotados. Al editar el monto de un gasto fijo ya anotado, una casilla "Usar este monto de acá en adelante" SHALL cambiar también el monto del fijo.

No SHALL haber más de 30 fijos. Los fijos no SHALL ser del súper.

#### Scenario: El alquiler se anota solo
- **GIVEN** el 10/11 la persona anotó Alquiler por $ 450.000 y marcó "Se repite todos los meses"
- **WHEN** abre Mis gastos el 10/12
- **THEN** ve un gasto de Alquiler de $ 450.000 del 10/12 marcado "Fijo"

#### Scenario: Antes del día
- **GIVEN** el mismo fijo del día 10
- **WHEN** abre Mis gastos el 09/12
- **THEN** diciembre todavía no tiene el alquiler

#### Scenario: Mes corto
- **GIVEN** un fijo del día 31
- **WHEN** abre Mis gastos el 28/02/2027
- **THEN** se anota el 28/02/2027

#### Scenario: Subieron las expensas
- **GIVEN** el fijo de Expensas es de $ 90.000 y en enero se anotó solo
- **WHEN** la persona edita el gasto de enero a $ 98.000 y marca "Usar este monto de acá en adelante"
- **THEN** enero queda en $ 98.000 y febrero se anota con $ 98.000

### Requirement: Un fijo no se duplica ni vuelve
Cada mes de un fijo SHALL anotarse una sola vez, aunque la página se abra muchas veces o desde dos teléfonos del mismo hogar. Si la persona borra el gasto de un mes, ese mes no SHALL volver a anotarse. Si pasaron meses sin abrir Mis gastos, SHALL anotarse cada mes que falta desde que se creó el fijo, con un máximo de los últimos 12. Dejar de repetir un fijo no SHALL borrar los gastos ya anotados.

#### Scenario: Volver después de tres meses
- **GIVEN** un fijo del día 5 creado en septiembre y la última visita fue en septiembre
- **WHEN** la persona abre Mis gastos el 07/12
- **THEN** se anotan octubre, noviembre y diciembre, uno por mes

#### Scenario: Este mes no se pagó
- **GIVEN** el gasto fijo de diciembre se anotó solo
- **WHEN** la persona lo borra y vuelve a abrir Mis gastos
- **THEN** diciembre no tiene ese gasto y enero se anota igual

### Requirement: Los gastos fijos en el hogar
En un hogar, los fijos SHALL compartirse con los demás miembros, como los rubros. Un gasto que se anota solo SHALL tener el mismo identificador en todos los teléfonos para ese fijo y ese mes, así que dos teléfonos que lo anotan quedan con un solo gasto. Quién pagó y el reparto SHALL ser los del fijo. La API SHALL validar la lista de fijos como valida los rubros y no SHALL consultar BigQuery.

#### Scenario: Dos teléfonos el mismo día
- **GIVEN** un hogar de dos personas con el fijo de Alquiler del día 10
- **WHEN** las dos abren Mis gastos el 10/12 antes de sincronizar
- **THEN** después de sincronizar, el hogar tiene un solo gasto de Alquiler del 10/12

#### Scenario: El otro ve el fijo
- **GIVEN** Rodrigo crea el fijo de Expensas
- **WHEN** el otro miembro sincroniza
- **THEN** ve Expensas en "Tus gastos fijos"
