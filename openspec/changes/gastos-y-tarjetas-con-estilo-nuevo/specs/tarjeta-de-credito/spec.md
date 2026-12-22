# Spec Delta

## ADDED Requirements

### Requirement: Cuándo se paga lo que comprás hoy
Con el mes de entrada elegido, Tarjetas SHALL decir cuándo cierra la tarjeta que está al frente y en qué mes se paga una compra de hoy, con la misma regla de "En qué mes se paga cada cuota". El día de cierre inclusive, SHALL decir "Cierra hoy". Como el cierre real se mueve unos días, SHALL decir que es según el cierre cargado.

#### Scenario: Antes del cierre
- **GIVEN** la tarjeta cierra el 27 y hoy es 22 de diciembre
- **WHEN** la persona la pone al frente
- **THEN** lee que cierra en 5 días y que lo que compre hoy lo paga en enero

#### Scenario: Después del cierre
- **GIVEN** la tarjeta cierra el 18 y hoy es 22 de diciembre
- **WHEN** la persona la pone al frente
- **THEN** lee que cierra el 18 de enero y que lo que compre hoy lo paga recién en febrero

### Requirement: Banco de la tarjeta
Cada tarjeta SHALL poder tener, opcional, el banco o la billetera de las promos cargadas. El formulario SHALL proponerlo si el nombre de la tarjeta coincide, y la persona SHALL poder cambiarlo o dejarlo vacío. No SHALL usarse un banco que la persona no confirmó. SHALL guardarse solo en el teléfono, y las tarjetas ya guardadas SHALL seguir andando sin él.

#### Scenario: Una tarjeta que ya existía
- **GIVEN** "Naranja X" se cargó antes de este cambio
- **WHEN** la persona abre Tarjetas
- **THEN** la ve igual, sin promo, con la opción de decir de qué banco es

#### Scenario: Nombre que coincide
- **WHEN** la persona agrega una tarjeta "naranja x"
- **THEN** el formulario trae elegido "Naranja X", y lo puede sacar antes de guardar

### Requirement: Promo del súper de tu tarjeta
Con el banco cargado, Tarjetas SHALL mostrar la mejor promo vigente de crédito de ese banco en las cadenas de la zona: la de hoy o, si no hay, la del próximo día de la semana, diciendo qué día es. SHALL mostrar el porcentaje, las cadenas, el tope y el plan o segmento que pide. SHALL preferir las que la persona puede usar según lo marcado en Mis tarjetas. No SHALL mostrar promos de débito ni de QR, y sin ninguna SHALL no ocupar lugar.

#### Scenario: Promo de hoy
- **GIVEN** la tarjeta es de Banco Credicoop, que los martes da 30 % en Coto con crédito, y hoy es martes
- **WHEN** la persona la pone al frente
- **THEN** ve "30 %" en Coto, hoy

#### Scenario: Promo de otro día
- **GIVEN** la tarjeta es de Banco Ciudad, con 25 % en Coto los lunes y tope de $ 30.000, y hoy es martes
- **WHEN** la persona la pone al frente
- **THEN** ve "25 %" en Coto, el lunes, con el tope

#### Scenario: Promo que vence antes
- **GIVEN** la promo es los lunes y vence el domingo
- **WHEN** la persona mira la tarjeta el martes anterior
- **THEN** esa promo no aparece

### Requirement: Elegir un mes
Los meses SHALL elegirse tocando o pasando el dedo por encima. De entrada SHALL estar elegido el primer mes que falta pagar: el actual, o el siguiente si la tarjeta tiene vencimiento y ya pasó. El mes elegido SHALL mostrar:
- el total, y los dólares aparte, sin convertirlos ni sumarlos a los bloques;
- qué compras pagan ahí su última cuota;
- sus cuotas ("Heladera · cuota 2 de 6 · $ 100.000"), con el avance de cada una.

La fecha exacta de pago SHALL decirse solo si la tarjeta tiene vencimiento.

#### Scenario: Un mes solo en dólares
- **GIVEN** en febrero solo se pagan US$ 20
- **WHEN** la persona mira los meses
- **THEN** febrero se puede elegir, tiene una marca en lugar de bloques y la cifra grande es US$ 20

#### Scenario: Vencimiento ya pasado
- **GIVEN** la tarjeta vence el 10, hoy es 22 de diciembre y hay cuotas en diciembre y enero
- **WHEN** la persona la pone al frente
- **THEN** está elegido enero, y diciembre sigue a la vista

## MODIFIED Requirements

### Requirement: Tarjeta dibujada
Cada tarjeta de la persona SHALL verse como una tarjeta física, con el nombre que le puso y cuándo cierra, y con un color propio que no cambia al sumar otras. Con varias tarjetas, SHALL verse como una rueda: una al frente y las vecinas a los costados, que se gira deslizando de costado, con los puntos o con las flechas del teclado. Deslizar hacia arriba o abajo sobre la rueda SHALL desplazar la página.

Tocar la tarjeta del frente SHALL darla vuelta y mostrar en el dorso el cierre, el vencimiento si lo hay y el acceso para cambiarla. Debajo, como cifra grande, SHALL ir lo que se paga con ella en el mes elegido. Con "Reducir movimiento" SHALL cambiar de tarjeta sin girar. Nunca SHALL mostrar un número de tarjeta ni el logo de un banco o de una red de pago.

#### Scenario: Dos tarjetas
- **GIVEN** la persona tiene "Visa Galicia" (cierre 25) y "Master BNA" (cierre 3)
- **WHEN** abre Tarjetas
- **THEN** ve la primera al frente con su próximo pago y, al deslizar, la segunda con el suyo

#### Scenario: Una sola tarjeta
- **GIVEN** la persona tiene una tarjeta
- **WHEN** desliza
- **THEN** la tarjeta se inclina y vuelve, y no ve puntos

#### Scenario: Dar vuelta
- **GIVEN** la tarjeta no tiene día de vencimiento
- **WHEN** la persona la toca
- **THEN** ve en el dorso el cierre y "Cambiar", y ningún vencimiento inventado

### Requirement: Lo que viene
La sección SHALL mostrar, a partir del mes actual, cuánto se paga en cada mes que tenga cuotas, hasta 12 meses, como una columna por mes hecha de bloques: uno por compra, con el alto proporcional a lo que se paga en pesos y el mismo color en todos los meses. Las compras que terminan más tarde SHALL ir abajo. Si no entran todas, las más chicas SHALL juntarse en un bloque.

Con varias tarjetas, SHALL poder verse la del frente o todas juntas, y con todas SHALL decir el total por tarjeta. Los meses ya pagados SHALL no sumarse.

#### Scenario: Tres meses con cuotas
- **GIVEN** la persona tiene la heladera en 6 cuotas desde enero y un vuelo de $ 300.000 en 3 cuotas desde enero
- **WHEN** abre Tarjetas en diciembre
- **THEN** ve columnas de $ 200.000 en enero, febrero y marzo, de la mitad de alto en abril, mayo y junio, y en marzo lee que termina el vuelo

#### Scenario: Dólares aparte
- **GIVEN** en enero hay $ 50.000 y US$ 20
- **WHEN** la persona mira enero
- **THEN** ve "$ 50.000 y US$ 20", y los bloques de enero reflejan solo los $ 50.000

#### Scenario: Anotar una compra en cuotas
- **WHEN** la persona anota una tele de $ 600.000 en 6 cuotas
- **THEN** aparece un bloque nuevo de $ 100.000 en cada uno de los 6 meses que la paga

#### Scenario: Doce meses en un teléfono chico
- **GIVEN** hay cuotas en 12 meses y el teléfono tiene 360 px
- **WHEN** la persona mira los meses
- **THEN** ve los 12 sin desplazamiento horizontal y puede tocar cada uno
