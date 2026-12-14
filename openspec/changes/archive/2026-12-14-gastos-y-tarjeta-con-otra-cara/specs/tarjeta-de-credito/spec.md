# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Tarjeta dibujada
Cada tarjeta de la persona SHALL verse como una tarjeta física dibujada: el nombre que le puso, el día de cierre y, como cifra grande, lo que se paga en el próximo resumen. Con varias tarjetas, SHALL poder pasarse de una a otra deslizando o tocando sus puntos.

#### Scenario: Dos tarjetas
- **GIVEN** la persona tiene "Visa Galicia" (cierre 25) y "Master BNA" (cierre 3)
- **WHEN** abre Tarjeta
- **THEN** ve la primera tarjeta dibujada con su próximo pago y, al deslizar, la segunda
