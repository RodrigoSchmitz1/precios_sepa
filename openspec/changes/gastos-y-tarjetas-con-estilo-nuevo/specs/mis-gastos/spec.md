# Spec Delta

## ADDED Requirements

### Requirement: La pila de rubros
Mis gastos SHALL mostrar el mes elegido como una pila de láminas de color, de mayor a menor gasto. Cada una SHALL decir el rubro, el total y su porcentaje del mes, y SHALL ser más alta cuanto mayor es su parte. Una lámina chica SHALL seguir leyéndose y tocándose entera.

La pila SHALL agrupar así:
- con algún gasto que no es del súper, por rubro del gasto, con el súper como uno más;
- con gastos solo del súper y al menos dos rubros de producto conocidos, por rubro de producto, con lo que no tiene detalle en "Sin detalle";
- en los demás casos, una sola lámina de súper.

#### Scenario: Alquiler, súper y salidas
- **GIVEN** en diciembre hay $ 600.000 de alquiler, $ 300.000 de súper y $ 100.000 de salidas
- **WHEN** la persona abre Mis gastos
- **THEN** ve tres láminas en ese orden, con 60 %, 30 % y 10 %, y la de alquiler es la más alta

#### Scenario: Solo súper
- **GIVEN** en el mes hay 3 tickets de súper con productos y nada más
- **WHEN** la persona abre Mis gastos
- **THEN** ve láminas de Almacén, Lácteos y los demás rubros de esos productos, que suman el total del mes

#### Scenario: Solo un monto a mano
- **GIVEN** el único gasto del mes son $ 20.000 en Coto, anotados a mano
- **WHEN** la persona abre Mis gastos
- **THEN** ve una sola lámina, "Súper", con $ 20.000

### Requirement: Hasta ocho láminas
La pila SHALL tener como máximo 8 láminas. Si hay más rubros, los de menor gasto SHALL ir juntos en "Otros rubros", y el súper SHALL tener siempre la suya cuando se agrupa por rubro del gasto. No SHALL haber dos láminas del mismo color, y la suma SHALL ser el total del mes.

#### Scenario: Doce rubros
- **GIVEN** el mes tiene gastos en 12 rubros y el súper es el de menor gasto
- **WHEN** la persona abre Mis gastos
- **THEN** ve 8 láminas, una es "Súper" y otra es "Otros rubros", que reúne los 5 restantes de menor gasto

### Requirement: Abrir una lámina
Tocar una lámina SHALL abrirla y cerrar la que estaba abierta; tocarla otra vez SHALL cerrarla. Adentro SHALL mostrar sus gastos del mes, del más nuevo al más viejo, con todo lo que hoy permite cada movimiento. La lámina de súper SHALL sumar el avance del presupuesto, si hay, y lo que más se compró. Una lámina de rubro de producto SHALL mostrar sus productos como dice "Productos de un rubro", y "Otros rubros" SHALL mostrar cada rubro que agrupa con su monto.

Las láminas SHALL poder abrirse con teclado y SHALL anunciar si están abiertas. Con "Reducir movimiento" SHALL abrirse sin desplazamientos.

#### Scenario: Abrir Súper
- **GIVEN** hay 4 compras de súper y un presupuesto de $ 350.000
- **WHEN** la persona toca "Súper"
- **THEN** ve cuánto queda del presupuesto, las 4 compras y lo que más compró, y las láminas de abajo se corren sin perderse

#### Scenario: Borrar el último gasto de un rubro
- **GIVEN** la lámina "Salidas" está abierta y tiene un solo gasto
- **WHEN** la persona lo borra y confirma
- **THEN** la lámina desaparece, el total baja y las demás se acomodan

### Requirement: Anotar desde una hoja
"Anotar" SHALL abrir una hoja desde abajo con el mismo formulario de siempre: dónde o en qué, rubro, fecha, monto, con qué se pagó, quién pagó, repetir lo último y repetir todos los meses. La hoja SHALL cerrarse con su botón, con Escape y con "atrás", y SHALL devolver el foco. Si hay algo escrito, tocar afuera SHALL NOT cerrarla. Con la lectura de fotos prendida, la hoja SHALL ofrecer cargarlo desde una foto.

Al guardar, el gasto SHALL quedar guardado antes de cualquier movimiento; la hoja se cierra, el mes pasa al del gasto, y la lámina de su rubro crece junto con el total.

#### Scenario: Anotar una salida
- **WHEN** la persona anota $ 45.000 en Salidas y guarda
- **THEN** la hoja se cierra, "Salidas" crece y el total sube $ 45.000

#### Scenario: Un gasto de otro mes
- **GIVEN** la persona mira diciembre
- **WHEN** anota un gasto con fecha de noviembre
- **THEN** pasa a noviembre y lo ve ahí

#### Scenario: Botón central sin fotos
- **GIVEN** la lectura de fotos está apagada
- **WHEN** se abre `/gastos?cargar=1`
- **THEN** la hoja de anotar está abierta

### Requirement: Saldo del hogar a la vista
En un hogar, Mis gastos SHALL mostrar debajo de la pila la frase del saldo acumulado, el botón "Saldamos" si alguien debe, y una barra con lo que puso cada miembro en el mes elegido. La frase y la barra SHALL decir de qué período es cada una, porque el acumulado arrastra otros meses.

#### Scenario: Sofía debe
- **GIVEN** el acumulado dice que Sofía debe $ 48.300 y en diciembre Rodrigo puso $ 640.425 y ella $ 543.825
- **WHEN** Rodrigo abre diciembre
- **THEN** ve la deuda de $ 48.300, "Saldamos" y la barra "En diciembre" con los dos montos

## MODIFIED Requirements

### Requirement: Resumen del mes como app de gastos
Mis gastos SHALL mostrar el mes elegido con:
- el mes, con flechas al anterior y al siguiente que tienen gastos, y el botón "Anotar";
- el panel del mes (ver "Panel del mes"), con el total y la variación contra el mes anterior;
- el selector "Por rubro" y "Por día": la pila (ver "La pila de rubros") o los movimientos;
- el saldo del hogar y los gastos especiales, si corresponden;
- al final, en filas que se abren: "Más detalle de tu mes" con "En qué gastaste" y su selector Rubros · Productos · Súper, "Lo que ahorraste", "Lo que más compraste", "Tu inflación" y semana a semana; gastos fijos, rubros y presupuesto; y las acciones (Excel, compartir y borrar).

"Por rubro" SHALL ser la vista de entrada. Dentro de "Más detalle de tu mes", un bloque sin datos SHALL plegarse en una línea con la acción que lo llena, después de los que tienen datos.

#### Scenario: Un mes con tickets
- **WHEN** el usuario abre Mis gastos con 3 compras en noviembre por $ 90.000
- **THEN** ve $ 90.000 y la pila, y al tocar "Por día" ve las 3 compras

#### Scenario: Usuario nuevo con un solo gasto
- **GIVEN** el usuario anotó un monto a mano, sin productos ni medio de pago
- **WHEN** abre Mis gastos
- **THEN** ve el total y una lámina, y los bloques sin datos como líneas dentro de "Más detalle de tu mes"

#### Scenario: Lo secundario plegado
- **WHEN** el usuario baja hasta el final de Mis gastos
- **THEN** ve las filas cerradas, y cada una se abre con un toque

#### Scenario: Cambiar de mes
- **GIVEN** hay gastos en octubre y en diciembre, y ninguno en noviembre
- **WHEN** el usuario mira diciembre y toca la flecha hacia atrás
- **THEN** ve octubre, y la flecha hacia atrás queda apagada si no hay nada antes

### Requirement: Movimientos por día
Los gastos del mes SHALL verse en "Por día" agrupados por fecha, del más nuevo al más viejo, con un encabezado por día: "Hoy · 26 nov" para hoy, y el día de la semana y la fecha para el resto. Cada uno SHALL llevar el color de su rubro y mostrar la cadena, la cantidad de productos o "a mano", el total y el ahorro en promos si lo hubo. Si la comparación con la cadena más barata de la zona se puede mostrar, el movimiento SHALL decir también cuánto menos salía ahí.

"Ver el gasto", desde el resultado de un ticket, SHALL llevar a este listado con ese gasto abierto.

#### Scenario: Dos tickets el mismo día
- **WHEN** hay dos tickets del 20 de noviembre
- **THEN** aparecen juntos bajo un solo encabezado "Viernes 20 nov"

#### Scenario: Un ticket que salía menos en otra cadena
- **GIVEN** un ticket de Carrefour de $ 16.022 cuyos productos salían $ 14.882 en Día, de la zona, a precio de lista
- **WHEN** el usuario mira los movimientos
- **THEN** el ticket muestra $ 16.022 y "en Día: −$ 1.140"

#### Scenario: Ver el gasto con la pila a la vista
- **GIVEN** la persona estaba en "Por rubro" y cargó un ticket
- **WHEN** toca "Ver el gasto" en el resultado
- **THEN** pasa a "Por día" y ese gasto está abierto y a la vista

### Requirement: Panel del mes
Mis gastos SHALL abrir con el total gastado del mes como cifra de cartel, en un solo renglón a cualquier monto. Debajo SHALL ir la variación contra el mes anterior y "Ver tu mes". Los indicadores son:
- lo que ahorraste, con las mismas partes que "Lo que ahorraste en el mes";
- lo que te tienen que devolver, que SHALL abrir la lista de reintegros. Si alguno pasó su plazo sin marcar, SHALL preguntar "¿Te llegaron?";
- el presupuesto, si lo hay y la pila no tiene una lámina de súper donde mostrarlo.

El aviso de presupuesto cerca o pasado SHALL verse sin abrir ninguna lámina. Un indicador sin dato SHALL no ocupar lugar.

#### Scenario: Con presupuesto y reintegros pendientes
- **GIVEN** un presupuesto de $ 400.000, $ 260.000 gastados en súper, un alquiler y $ 12.000 de reintegros pendientes
- **WHEN** el usuario abre Mis gastos
- **THEN** ve el total, "Te tienen que devolver $ 12.000", y al abrir la lámina de súper ve que va el 65 % del presupuesto

#### Scenario: Presupuesto sin lámina de súper
- **GIVEN** el mes tiene solo tickets de súper y la pila va por rubro de producto
- **WHEN** el usuario abre Mis gastos con un presupuesto cargado
- **THEN** ve el avance del presupuesto como indicador, debajo del total

#### Scenario: Sin presupuesto
- **GIVEN** el usuario no cargó presupuesto
- **WHEN** abre Mis gastos
- **THEN** no ve el presupuesto y los demás indicadores ocupan su lugar

#### Scenario: Pasado de presupuesto con la pila cerrada
- **GIVEN** el presupuesto es $ 300.000 y el súper lleva $ 320.000
- **WHEN** el usuario abre Mis gastos
- **THEN** lee que se pasó por $ 20.000 sin tocar nada

#### Scenario: Un total de ocho cifras
- **GIVEN** el mes suma $ 12.345.678 en un teléfono de 360 px
- **WHEN** el usuario abre Mis gastos
- **THEN** ve la cifra entera en un renglón, sin desplazamiento horizontal
