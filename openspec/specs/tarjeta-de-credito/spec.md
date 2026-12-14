# tarjeta-de-credito Specification

## Purpose
Que cada persona sepa cuánto tiene comprometido con su tarjeta de crédito mes a mes: anota sus consumos a mano y ve lo que viene. Queda aparte de Mis gastos y en el teléfono.

## Requirements

### Requirement: Tus tarjetas
La persona SHALL poder agregar una o más tarjetas con un nombre (hasta 30 caracteres) y un día de cierre del 1 al 31. Sin día de cierre elegido, SHALL usarse el 25. SHALL poder renombrar una tarjeta, cambiar su cierre y sacarla; sacarla SHALL pedir confirmación y decir cuántos consumos se borran con ella. No SHALL pedirse ni guardarse el número de la tarjeta.

Sin tarjetas cargadas, Tarjeta SHALL mostrar una tarjeta de ejemplo dibujada, marcada como ejemplo, con su línea de meses, y un botón "Cargar mi tarjeta" que abre el formulario. El formulario SHALL no aparecer abierto de entrada.

#### Scenario: Primera tarjeta
- **GIVEN** la persona no tiene tarjetas
- **WHEN** entra a Tarjeta
- **THEN** ve la tarjeta de ejemplo con el cartel de ejemplo y el botón "Cargar mi tarjeta", y no ve campos vacíos

#### Scenario: Abrir el formulario desde el ejemplo
- **GIVEN** la persona ve la tarjeta de ejemplo
- **WHEN** toca "Cargar mi tarjeta"
- **THEN** se abre el formulario con el cierre en 25 y, al guardar, la tarjeta de ejemplo desaparece

#### Scenario: Sacar una tarjeta con consumos
- **GIVEN** "Visa Galicia" tiene 7 consumos
- **WHEN** la persona toca "Sacar" en esa tarjeta
- **THEN** la app avisa que se borran los 7 consumos y espera la confirmación

### Requirement: Anotar un consumo a mano
La persona SHALL poder anotar un consumo con tarjeta, fecha de compra, comercio (hasta 60 caracteres), monto total, cantidad de cuotas (de 1 a 24, 1 por defecto) y moneda (pesos por defecto, o dólares). El monto SHALL escribirse con los puntos de miles a medida que se tipea, como en Mis gastos. La cuota SHALL ser el monto total dividido por la cantidad de cuotas, redondeada a centavos; la diferencia del redondeo SHALL ir en la primera cuota. Si ya hay un consumo con la misma tarjeta, fecha y monto, la app SHALL avisar que puede estar repetido y dejar guardarlo igual.

#### Scenario: Una compra en 6 cuotas
- **WHEN** la persona anota una heladera de $ 600.000 en 6 cuotas con su Visa
- **THEN** el consumo queda guardado con 6 cuotas de $ 100.000

#### Scenario: Anotado dos veces
- **GIVEN** ya está la heladera de $ 600.000 del 10 de diciembre en la Visa
- **WHEN** la persona anota otra vez $ 600.000 el 10 de diciembre en la Visa
- **THEN** la app avisa "Ya anotaste un consumo igual" y ofrece guardarlo igual o cancelar

### Requirement: En qué mes se paga cada cuota
Una compra hecha el día de cierre o antes SHALL entrar en el resumen de ese mes; una compra posterior, en el del mes siguiente. La primera cuota SHALL pagarse el mes siguiente al del resumen, y cada cuota siguiente un mes después. Como el cierre real se mueve unos días de mes a mes, la persona SHALL poder corregir el mes de la primera cuota de cada consumo.

#### Scenario: Compra antes del cierre
- **GIVEN** la Visa cierra el 25
- **WHEN** la persona anota una compra del 10 de diciembre en 3 cuotas
- **THEN** las cuotas se pagan en enero, febrero y marzo

#### Scenario: Compra después del cierre
- **GIVEN** la Visa cierra el 25
- **WHEN** la persona anota una compra del 28 de diciembre en una cuota
- **THEN** se paga en febrero

#### Scenario: Una compra vieja que todavía se paga
- **GIVEN** la Visa cierra el 25 y estamos en diciembre
- **WHEN** la persona anota una compra del 10 de agosto en 12 cuotas
- **THEN** lo que viene muestra de diciembre a agosto del año siguiente, y no muestra las cuotas de septiembre a noviembre, ya pagadas

### Requirement: Lo que viene
La sección SHALL mostrar, a partir del mes actual, cuánto se paga en cada mes que tenga cuotas, hasta 12 meses, como una línea de meses con una barra por mes proporcional al total en pesos. Cada mes SHALL mostrar el total del mes, el total por tarjeta y, si hay, los dólares aparte (sin convertirlos ni sumarlos a la barra). Cada mes SHALL poder abrirse para ver sus cuotas ("Heladera · cuota 2 de 6 · $ 100.000") y SHALL decir qué consumos pagan ahí su última cuota, con una marca sobre su barra. Los meses ya pagados SHALL no sumarse.

#### Scenario: Tres meses con cuotas
- **GIVEN** la persona tiene la heladera en 6 cuotas desde enero y un vuelo de $ 300.000 en 3 cuotas desde enero
- **WHEN** abre Tarjeta en diciembre
- **THEN** ve barras de $ 200.000 en enero, febrero y marzo, barras de la mitad de alto en abril, mayo y junio, y en marzo la marca "Terminás: vuelo"

#### Scenario: Dólares aparte
- **GIVEN** en enero hay $ 50.000 y US$ 20
- **WHEN** la persona mira enero
- **THEN** ve "$ 50.000 y US$ 20", y la barra de enero refleja solo los $ 50.000

### Requirement: Editar y borrar un consumo
Cada consumo SHALL poder editarse (todos sus campos) y borrarse con confirmación.

#### Scenario: Corregir las cuotas
- **WHEN** la persona cambia un consumo de 3 a 6 cuotas
- **THEN** lo que viene se recalcula con 6 cuotas

### Requirement: Sumar un consumo a Mis gastos
Los consumos con tarjeta no SHALL sumarse solos a Mis gastos. Cada consumo en pesos SHALL ofrecer "Sumar a Mis gastos", que pide súper o rubro y anota un gasto a mano por el monto total en la fecha de compra. El consumo SHALL quedar marcado "En Mis gastos" y no SHALL ofrecer sumarse otra vez mientras ese gasto exista. Con cuenta, el gasto SHALL sincronizarse como cualquier otro.

#### Scenario: Pasar una compra del súper
- **WHEN** la persona toca "Sumar a Mis gastos" en una compra de $ 45.000 en Coto y elige Súper
- **THEN** Mis gastos tiene un gasto a mano de $ 45.000 en Coto con la fecha de la compra, y el consumo dice "En Mis gastos"

#### Scenario: Se borró el gasto
- **GIVEN** el gasto que vino de un consumo se borró en Mis gastos
- **WHEN** la persona mira ese consumo
- **THEN** vuelve a ofrecer "Sumar a Mis gastos"

### Requirement: Guardado en el teléfono
Las tarjetas y los consumos SHALL guardarse solo en el teléfono, con un tope de 2.000 consumos. Si el navegador no deja guardar, la app SHALL avisarlo sin perder lo que se está viendo.

#### Scenario: Tope
- **GIVEN** la persona tiene 2.000 consumos
- **WHEN** intenta guardar otro
- **THEN** la app le pide borrar consumos viejos

### Requirement: Tarjeta dibujada
Cada tarjeta de la persona SHALL verse como una tarjeta física dibujada: el nombre que le puso, el día de cierre y, como cifra grande, lo que se paga en el próximo resumen. Con varias tarjetas, SHALL poder pasarse de una a otra deslizando o tocando sus puntos.

#### Scenario: Dos tarjetas
- **GIVEN** la persona tiene "Visa Galicia" (cierre 25) y "Master BNA" (cierre 3)
- **WHEN** abre Tarjeta
- **THEN** ve la primera tarjeta dibujada con su próximo pago y, al deslizar, la segunda

### Requirement: Día de vencimiento opcional
Cada tarjeta SHALL poder tener un día de vencimiento del 1 al 31, opcional, que se carga al agregarla o al editarla. Sin día de vencimiento, la agenda de Tu mes SHALL mostrar solo el cierre. El día de vencimiento SHALL no cambiar en qué mes se paga cada cuota, que sigue saliendo del cierre.

#### Scenario: Tarjeta con vencimiento
- **GIVEN** "Visa Galicia" con cierre 25 y vencimiento 5
- **WHEN** la persona mira la agenda de Tu mes el 2
- **THEN** ve "Vence Visa Galicia" el día 5 con lo que se paga en ese resumen

#### Scenario: Tarjeta sin vencimiento
- **GIVEN** una tarjeta solo con cierre
- **WHEN** la persona mira la agenda
- **THEN** ve el cierre y no un vencimiento inventado
