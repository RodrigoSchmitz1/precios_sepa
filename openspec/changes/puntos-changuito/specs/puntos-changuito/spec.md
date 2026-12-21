## ADDED Requirements

### Requirement: Saldo de puntos
Una persona con cuenta SHALL tener un saldo de puntos que solo sube, calculado desde su historial de movimientos. El saldo SHALL mostrarse como un número entero con el nombre de los puntos, sin decimales ni equivalencia en dinero. Una persona sin cuenta SHALL NOT sumar puntos y SHALL ver que con una cuenta empieza a sumar.

#### Scenario: Primer ticket con cuenta
- **GIVEN** una persona con cuenta y saldo 0
- **WHEN** confirma un ticket de súper válido
- **THEN** su saldo pasa a los puntos del ticket y el historial tiene un movimiento por marca con fecha, motivo y cantidad

#### Scenario: Sin cuenta
- **WHEN** una persona sin cuenta confirma un ticket
- **THEN** el gasto se guarda como siempre, no suma puntos y ve que con una cuenta los sumaría

### Requirement: Solo suman los tickets de supermercado
La app SHALL sumar puntos solo por tickets de supermercado confirmados; leer la foto sin confirmar SHALL NOT sumar, y un ticket de otro comercio SHALL guardarse como gasto sin sumar. Lo sumado SHALL NOT recalcularse si después se edita o borra el gasto.

#### Scenario: Otro comercio
- **WHEN** la persona confirma un ticket de una carnicería
- **THEN** el gasto se guarda y no suma puntos

#### Scenario: Foto sin confirmar
- **WHEN** la persona sube la foto y sale sin confirmar la lectura
- **THEN** su saldo no cambia

#### Scenario: Borrar el gasto
- **GIVEN** un ticket que ya sumó
- **WHEN** la persona borra el gasto
- **THEN** el saldo se mantiene y ese ticket no puede volver a sumar

### Requirement: Un punto cada mil pesos en una marca
Por cada marca de un ticket, la app SHALL sumar 1 punto por cada $ 1.000 gastados en los productos de esa marca, tomando el importe de las líneas vinculadas a productos del catálogo. Los pesos que no llegan a $ 1.000 SHALL quedar acumulados en esa marca para los tickets siguientes y no perderse. Las líneas sin producto vinculado o sin marca SHALL NOT sumar. La marca y el producto SHALL salir del catálogo en el servidor, no de lo que mande el cliente. El valor del punto ($ 1.000) SHALL estar definido en un solo lugar.

#### Scenario: Varias marcas
- **GIVEN** un ticket con $ 5.400 en productos de la marca A y $ 2.300 en productos de la marca B
- **WHEN** se confirma
- **THEN** suma 5 puntos por A y 2 por B, y quedan acumulados $ 400 de A y $ 300 de B

#### Scenario: Resto que se acumula
- **GIVEN** $ 800 acumulados de la marca A
- **WHEN** un ticket nuevo trae $ 600 de A
- **THEN** suma 1 punto por A y quedan $ 400 acumulados

#### Scenario: Línea sin vincular
- **WHEN** una línea del ticket no se pudo vincular a un producto
- **THEN** su importe no suma a ninguna marca

### Requirement: Los productos suman a su marca
Los distintos productos de una misma marca SHALL sumarse a esa marca, y la app SHALL guardar para cada marca cuántos pesos aportó cada producto y en cuántos tickets apareció, sin perder esa distinción. El historial SHALL poder mostrar los puntos por marca y, al abrir una marca, lo que aportó cada producto. El detalle guardado SHALL NOT incluir datos personales ni el comercio donde se compró.

#### Scenario: Dos productos de la misma marca
- **GIVEN** un ticket con una gaseosa de la marca A por $ 2.000 y un jugo de la marca A por $ 1.500
- **WHEN** se confirma
- **THEN** la marca A suma 3 puntos y su detalle muestra $ 2.000 de la gaseosa y $ 1.500 del jugo

#### Scenario: Mirar una marca
- **WHEN** la persona abre una marca en su historial
- **THEN** ve sus puntos, los pesos acumulados y lo que aportó cada producto

### Requirement: Cada ticket cuenta una vez
Un ticket SHALL sumar puntos una sola vez en toda la app, identificado por el CUIT del comercio y el número de comprobante, sin importar quién lo suba. Un ticket de súper sin CUIT y comprobante legibles SHALL NOT sumar. La clave guardada SHALL ser un resumen irreversible, no los datos del ticket.

#### Scenario: Mismo ticket dos veces
- **WHEN** la misma persona confirma otra vez el mismo comprobante del mismo CUIT
- **THEN** no suma y lee que ese ticket ya sumó

#### Scenario: Dos personas del mismo hogar
- **GIVEN** dos personas que suben la foto del mismo ticket
- **WHEN** ambas lo confirman
- **THEN** suma solo a quien lo confirmó primero

#### Scenario: Ticket sin comprobante
- **WHEN** la persona confirma un ticket de súper sin comprobante legible
- **THEN** el gasto se guarda y no suma puntos

### Requirement: Antifraude básico con el CAE
Para sumar, el ticket SHALL traer un CUIT con dígito verificador válido, un comprobante, un total mayor que cero y no mayor que el máximo definido, y un CAE de 14 dígitos que no sea una secuencia repetida, cuyo vencimiento no sea anterior a la fecha de la compra, y que no haya sumado antes. La fecha de la compra SHALL estar dentro de los días máximos definidos y no ser futura. Los importes de las líneas (antes de descuentos) SHALL NOT superar el total más los descuentos, con un 5 % de margen por redondeos; si superan, el ticket no suma y el motivo lo dice. La API SHALL NOT consultar servicios externos para validarlo. Un ticket rechazado SHALL guardarse como gasto y decir en palabras simples por qué no sumó.

#### Scenario: CAE repetido
- **GIVEN** un CAE que ya sumó en otro ticket
- **WHEN** se confirma un ticket con ese CAE
- **THEN** no suma

#### Scenario: Ticket viejo
- **GIVEN** una fecha de compra más vieja que el máximo permitido
- **WHEN** se confirma el ticket
- **THEN** no suma y el mensaje dice que los tickets de esa antigüedad no suman

#### Scenario: CAE ilegible
- **WHEN** el lector no pudo leer el CAE
- **THEN** el ticket se guarda como gasto y no suma

### Requirement: Sin tope diario
La app SHALL NOT limitar los puntos que una persona suma por día: una compra grande suma completa. Los límites contra el abuso SHALL ser los de cada ticket (contarlo una vez, CAE, antigüedad) y no un tope de puntos.

#### Scenario: Compra grande
- **GIVEN** un ticket de súper válido por $ 250.000 en productos con marca
- **WHEN** la persona lo confirma
- **THEN** suma los puntos completos del ticket, sin recorte

#### Scenario: Varios tickets en un día
- **WHEN** la persona confirma cinco tickets válidos distintos el mismo día
- **THEN** los cinco suman completos

### Requirement: Primer ticket de una persona invitada
Cuando una persona que aceptó una invitación confirma su primer ticket de súper válido, quien la invitó SHALL sumar 20 puntos. El valor SHALL estar definido en un solo lugar. Instalar la app, crear la cuenta o aceptar la invitación SHALL NOT sumar. Esta suma SHALL no depender de cuánto gaste la invitada. Cada invitada SHALL generar esta suma una sola vez, y nadie SHALL sumarla por invitarse a sí misma ni por una cuenta que ya había usado la app antes de la invitación.

#### Scenario: Invitada con primer ticket
- **GIVEN** Ana invitó a Beto y Beto aceptó
- **WHEN** Beto confirma su primer ticket válido
- **THEN** Ana suma 20 puntos y ve el motivo en su historial

#### Scenario: Solo instalar
- **WHEN** Beto acepta la invitación y no sube ningún ticket
- **THEN** Ana no suma

#### Scenario: Segundo ticket
- **GIVEN** Beto ya generó la suma de su primer ticket
- **WHEN** confirma otro ticket
- **THEN** Ana no vuelve a sumar por Beto

### Requirement: Socios fundadores suman el doble
Una persona cuya cuenta se creó antes de `FECHA_CIERRE_FUNDADORES` SHALL sumar el doble de puntos en cada suma hecha antes de esa fecha, tanto por marcas como por invitaciones; el día del cierre ya no, igual que el distintivo. Mientras la fecha no esté definida, SHALL seguir abierto. El servidor SHALL decidirlo con su propia cuenta de la persona y NOT con un dato que suba el teléfono. El doble SHALL calcularse al momento de sumar y no cambiar después.

#### Scenario: Fundadora antes del cierre
- **GIVEN** una socia fundadora y sin fecha de cierre definida
- **WHEN** confirma un ticket de súper válido
- **THEN** suma el doble de los puntos de ese ticket

#### Scenario: Después del cierre
- **GIVEN** una fecha de cierre ya pasada, o el mismo día del cierre
- **WHEN** una socia fundadora confirma un ticket
- **THEN** suma los puntos normales y sus movimientos anteriores siguen con el doble

### Requirement: El canje no se muestra
La app SHALL NOT mostrar ninguna forma de canjear, ni premios, ni equivalencias en dinero. Donde se muestre el saldo SHALL haber el texto fijo "los puntos no tienen valor en dinero; el canje se habilita cuando sumemos marcas". SHALL NOT mostrar vencimiento de puntos hasta que los términos estén aprobados.

#### Scenario: Mirar el saldo
- **WHEN** la persona abre su historial de puntos
- **THEN** ve su saldo, sus movimientos y el texto fijo, y no ve botón de canje ni premios

### Requirement: El nombre en un solo lugar
El nombre de los puntos SHALL definirse en una sola constante; la API SHALL entregarlo a la pantalla y ningún texto que muestre el nombre (saldo, "+N", encabezados) SHALL repetirlo escrito a mano. La palabra genérica "puntos" de los textos fijos (canje, motivos de rechazo, privacidad) es el concepto, no el nombre, y no cambia con él.

#### Scenario: Cambiar el nombre
- **WHEN** se cambia la constante de "puntos Changuito" a "changos"
- **THEN** el saldo, el historial y el resumen del ticket usan el nombre nuevo sin tocar otro archivo

### Requirement: Sin juego
La app SHALL NOT mostrar rachas, niveles, insignias, posiciones, rankings ni celebraciones vinculados a los puntos.

#### Scenario: Persona con muchos puntos
- **GIVEN** una persona con miles de puntos y 30 días seguidos de tickets
- **WHEN** abre la app
- **THEN** ve solo su saldo y su historial

### Requirement: Datos mínimos y costo cero
Los puntos SHALL calcularse sin la foto del plato ni datos personales: el historial guarda fecha, motivo, marca y cantidad, y la clave del ticket guardada es irreversible. Sumar y mostrar el saldo SHALL NOT disparar consultas a BigQuery. Borrar la cuenta SHALL borrar el saldo y el historial, pero SHALL conservar las claves irreversibles de tickets contados para que no se puedan volver a usar.

#### Scenario: Borrar la cuenta
- **WHEN** la persona borra su cuenta
- **THEN** desaparecen su saldo y su historial y el ticket que ya sumó no suma en otra cuenta

### Requirement: Apagado hasta la revisión legal
Los puntos SHALL estar detrás del interruptor `PUNTOS_ACTIVOS`, apagado por defecto. Apagado, la API SHALL NOT sumar ni devolver saldo y la app SHALL NOT mostrar nada de puntos. Encenderlo SHALL requerir que los términos (vencimiento, cierre de la app, intransferibilidad) estén revisados por un abogado y publicados.

#### Scenario: Interruptor apagado
- **WHEN** una persona confirma un ticket con `PUNTOS_ACTIVOS` apagado
- **THEN** no suma, no ve saldo ni textos de puntos, y el gasto se guarda igual
