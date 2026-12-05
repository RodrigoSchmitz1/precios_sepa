# gasto-especial Specification

## Purpose
Gastos de un viaje o una salida con amigos, aparte de los gastos diarios: se comparten con un link, cada uno anota lo que pagó sin crear cuenta, y la app dice cómo quedar a mano.

## Requirements

### Requirement: Crear un gasto especial
Desde Mis gastos, cualquier persona (con o sin cuenta) SHALL poder crear un gasto especial con un nombre (de 1 a 40 caracteres) y de 2 a 30 participantes con nombre (de 1 a 30 caracteres, sin repetir). Quien lo crea SHALL elegir cuál de los participantes es. Al crearlo, la app SHALL mostrar el link para compartir por WhatsApp o copiarlo, y SHALL avisar que quien tenga el link puede ver y anotar gastos.

#### Scenario: Crear un viaje
- **WHEN** Rodrigo crea "Bariloche 2027" con Rodrigo, Sofía y Juan, y elige que él es Rodrigo
- **THEN** ve el gasto especial vacío, el link para compartir y el aviso de que quien tenga el link puede verlo y anotar

#### Scenario: Nombre repetido
- **WHEN** pone dos veces "Juan" entre los participantes
- **THEN** la app no lo crea y dice que hay un nombre repetido

### Requirement: Sumarse con el link sin cuenta
Abrir el link SHALL mostrar el gasto especial sin pedir cuenta. La primera vez en un teléfono, la app SHALL preguntar quién es la persona: un participante de la lista o uno nuevo con su nombre (mientras no se pase el tope). El teléfono SHALL recordar la respuesta y SHALL poder cambiarla.

#### Scenario: Sofía abre el link
- **WHEN** Sofía abre el link en su teléfono
- **THEN** ve "Bariloche 2027", elige "Sofía" y queda como Sofía la próxima vez que lo abra

#### Scenario: Alguien que no estaba
- **WHEN** Pedro abre el link y elige "Soy otra persona" con el nombre Pedro
- **THEN** Pedro queda como participante y aparece en la lista de todos

### Requirement: Anotar un gasto
Cualquiera con el link SHALL poder anotar un gasto con descripción (de 1 a 60 caracteres), monto en pesos (con los puntos de miles al tipear), fecha (hoy por defecto), quién pagó (la persona del teléfono por defecto) y entre quiénes se reparte (todos los participantes por defecto, en partes iguales). SHALL poder editarlo y borrarlo con confirmación.

#### Scenario: La cabaña
- **WHEN** Rodrigo anota "Cabaña" por $ 300.000, pagó Rodrigo, entre todos
- **THEN** el gasto aparece para los tres y a cada uno le tocan $ 100.000

#### Scenario: Solo algunos
- **WHEN** Juan anota "Cena" por $ 60.000, pagó Juan, entre Juan y Sofía
- **THEN** a Juan y a Sofía les tocan $ 30.000 y a Rodrigo nada

### Requirement: Saldo y cómo quedar a mano
El gasto especial SHALL mostrar el total, cuánto puso cada participante, cuánto le tocaba y los pagos que dejan a todos a mano, con la menor cantidad de pagos que encuentre la regla del saldo del hogar ("Juan le paga $ 12.300 a Sofía"). Sin deudas, SHALL decir "Están a mano". Cada pago sugerido SHALL tener "Saldado", que anota un pago entre participantes que no cuenta como gasto. El cálculo SHALL ser en centavos, con la misma regla de redondeo que el saldo del hogar.

#### Scenario: Después de la cabaña y la cena
- **GIVEN** la cabaña y la cena de los escenarios anteriores
- **WHEN** alguien mira el saldo
- **THEN** ve "Sofía le paga $ 130.000 a Rodrigo" y "Juan le paga $ 70.000 a Rodrigo"

#### Scenario: Saldar
- **WHEN** Sofía toca "Saldado" en su pago a Rodrigo
- **THEN** ese pago desaparece de la lista y queda anotado "Sofía le pagó $ 130.000 a Rodrigo"

### Requirement: Aparte de los gastos diarios
Los gastos de un gasto especial no SHALL sumar al mes de Mis gastos, ni al saldo del hogar, ni a ningún análisis del súper, ni al Excel de Mis gastos.

#### Scenario: El mes no cambia
- **GIVEN** Rodrigo gastó $ 500.000 en diciembre en Mis gastos
- **WHEN** anota $ 300.000 en "Bariloche 2027"
- **THEN** Mis gastos sigue diciendo $ 500.000 en diciembre

### Requirement: Cerrar y reabrir
Cualquiera con el link SHALL poder cerrar el gasto especial. Cerrado, SHALL seguir visible con su saldo, sin permitir anotar, editar ni borrar gastos, y SHALL poder reabrirse.

#### Scenario: Cerrar el viaje
- **WHEN** Sofía cierra "Bariloche 2027"
- **THEN** todos lo ven cerrado, con el saldo, y sin el botón de anotar

### Requirement: El link y la clave
El link SHALL tener la forma `/especial/<id>#<clave>`, con una clave aleatoria de al menos 128 bits que va después del `#` y por eso no queda en la dirección que recibe el servidor. La app SHALL mandar la clave en un encabezado. El servidor SHALL guardar solo su hash y SHALL rechazar un pedido con la clave equivocada sin decir si el gasto especial existe.

#### Scenario: Clave equivocada
- **WHEN** alguien abre `/especial/<id>#otra-cosa`
- **THEN** la app dice que el link no es válido o el gasto especial ya no existe

### Requirement: Varios teléfonos a la vez
Cada cambio SHALL aplicarse en el servidor sobre la última versión, gasto por gasto: dos personas que anotan gastos distintos a la vez SHALL ver los dos. Si dos personas editan el mismo gasto, SHALL quedar el último cambio. La pantalla SHALL traer lo nuevo al abrirse, al volver a primer plano y con "Actualizar".

#### Scenario: Dos gastos a la vez
- **WHEN** Rodrigo y Juan anotan un gasto cada uno al mismo tiempo
- **THEN** después de actualizar, los dos ven los dos gastos

### Requirement: Topes y borrado
El servidor SHALL limitar: 30 participantes y 500 gastos por gasto especial, 20 gastos especiales creados por dirección IP por día, y SHALL compartir el tope diario de lecturas y escrituras de las cuentas. Cada tope SHALL responder con un motivo legible que la app muestra. Un gasto especial sin cambios ni aperturas durante 180 días SHALL borrarse. Sin conexión o con el servicio apagado, la app SHALL decirlo y no perder lo que se estaba escribiendo.

#### Scenario: Muchos gastos
- **GIVEN** el gasto especial tiene 500 gastos
- **WHEN** alguien anota otro
- **THEN** la app muestra que se llegó al tope de 500 gastos

### Requirement: Interruptor del servicio
Todo SHALL ir detrás de `ESPECIALES_ACTIVOS`. Apagado, las rutas SHALL responder 404 `{"activo": false}` y la app no SHALL ofrecer crear gastos especiales; un link abierto SHALL decir que todavía no está disponible.

#### Scenario: Apagado
- **GIVEN** `ESPECIALES_ACTIVOS` no está prendido
- **WHEN** alguien abre Mis gastos
- **THEN** no ve "Gasto especial"
