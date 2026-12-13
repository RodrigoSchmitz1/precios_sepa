# Spec Delta

## MODIFIED Requirements

### Requirement: Resumen del mes como app de gastos
Mis gastos SHALL mostrar el mes elegido con:
- los meses en pastillas;
- el panel del mes (ver "Panel del mes"), con el total, la variación contra el mes anterior y la cantidad de compras;
- debajo, en este orden: "Te tienen que devolver", "En qué gastaste" con el selector Rubros · Productos · Súper, "Lo que ahorraste", "Lo que más compraste", "Tu inflación" y los movimientos.

Un bloque sin datos SHALL plegarse en una línea con la acción que lo llena y pasar después de los movimientos. Semana a semana y las acciones (Excel, compartir y borrar) SHALL quedar plegados al final.

#### Scenario: Un mes con tickets
- **WHEN** el usuario abre Mis gastos con 3 compras en noviembre por $90.000
- **THEN** ve el panel con $90.000 y 3 compras, después "En qué gastaste" con la vista por rubros elegida, "Lo que ahorraste" y los movimientos

#### Scenario: Usuario nuevo con un solo gasto
- **GIVEN** el usuario anotó un monto a mano, sin productos ni medio de pago
- **WHEN** abre Mis gastos
- **THEN** ve el panel y los movimientos completos, y los bloques sin datos como líneas plegadas debajo de los movimientos

#### Scenario: Lo secundario plegado
- **WHEN** el usuario baja hasta el final de Mis gastos
- **THEN** ve "Semana a semana" y las acciones cerrados, y cada uno se abre con un toque

## ADDED Requirements

### Requirement: Panel del mes
Mis gastos SHALL abrir con el panel principal del mes. La cifra grande es el total gastado. Los indicadores son:
- el presupuesto, como un anillo con el porcentaje usado (solo si hay presupuesto);
- lo que te ahorraste en promos y bancos;
- lo que te tienen que devolver;
- la cantidad de compras.

Un indicador sin dato SHALL no ocupar lugar.

#### Scenario: Con presupuesto y reintegros pendientes
- **GIVEN** un presupuesto de $ 400.000, $ 260.000 gastados y $ 12.000 de reintegros pendientes
- **WHEN** el usuario abre Mis gastos
- **THEN** el panel muestra $ 260.000, un anillo del 65 % y "Te tienen que devolver $ 12.000"

#### Scenario: Sin presupuesto
- **GIVEN** el usuario no cargó presupuesto
- **WHEN** abre Mis gastos
- **THEN** el anillo no aparece y los demás indicadores ocupan su lugar

### Requirement: Barras de rubro animadas
Las barras de la vista Rubros SHALL crecer desde cero al entrar en pantalla y mostrar el monto y el porcentaje de cada rubro. Tocar "Otros" SHALL desplegar los rubros que agrupa. Se mantiene la regla de "Gastos por rubro": los 7 rubros con más gasto y el resto en "Otros".

#### Scenario: Tocar Otros
- **GIVEN** un mes con 11 rubros
- **WHEN** el usuario toca "Otros"
- **THEN** se despliegan los 4 rubros que agrupa, cada uno con su monto

### Requirement: Ticket leído
Al guardar un gasto desde la foto de un ticket, Mis gastos SHALL mostrar durante unos segundos una animación de "ticket leído": las líneas del ticket aparecen una a una y cada producto vinculado con SEPA lleva una marca y su foto si la hay. Después SHALL quedar el resumen del ticket guardado. Con "Reducir movimiento" SHALL mostrarse directamente el resumen.

#### Scenario: Ticket con 20 líneas, 15 vinculadas
- **GIVEN** un ticket leído con 20 líneas, 15 vinculadas por código o por candidato
- **WHEN** el usuario confirma y guarda
- **THEN** ve las líneas aparecer, 15 con su marca de vinculado, y termina en el resumen con "15 de 20 productos reconocidos"
