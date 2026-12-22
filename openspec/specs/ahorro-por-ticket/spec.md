# ahorro-por-ticket Specification

## Purpose

Guardar cuánto ahorró la persona en cada ticket de supermercado y decírselo en números al cargarlo, para que el ahorro se pueda acumular.

## Requirements

### Requirement: La comparación se guarda con el ticket
Al guardar un ticket de súper leído desde foto, la app SHALL guardar con el gasto cuánto salían sus productos vinculados en la cadena más cara y en la más barata de la zona, a precio de lista, contando solo cadenas que tienen todos esos productos. Lo guardado SHALL NOT recalcularse cuando cambian los precios o la zona. Calcularlo SHALL NOT disparar consultas a BigQuery.

#### Scenario: Ticket comparable
- **GIVEN** un ticket de hoy con productos por $ 36.000 a precio de lista, que en la zona salen $ 39.500 en la cadena más cara y $ 33.700 en Coto, la más barata
- **WHEN** la persona lo guarda
- **THEN** el gasto queda con $ 39.500, $ 33.700 y Coto, y al mes siguiente sigue igual aunque los precios hayan cambiado

#### Scenario: La cotización falla al guardar
- **GIVEN** no hay señal al guardar
- **WHEN** la persona vuelve a Mis gastos con señal dentro del plazo del ticket
- **THEN** la comparación se calcula y queda guardada

### Requirement: Cuándo no se compara
La app SHALL NOT guardar la comparación si no hay zona elegida, si los productos vinculados cubren menos del mínimo del importe del ticket, si menos de dos cadenas de la zona tienen todos esos productos, o si el ticket tiene más de 7 días.

#### Scenario: Ticket viejo
- **GIVEN** hoy es 19 de diciembre
- **WHEN** la persona carga un ticket del 2 de diciembre
- **THEN** el gasto se guarda sin comparación y suma solo sus descuentos y la promo del banco

#### Scenario: Una sola cadena completa
- **WHEN** solo una cadena de la zona tiene todos los productos del ticket
- **THEN** no se guarda comparación

### Requirement: Ahorro de un ticket
El ahorro de un ticket SHALL ser la suma de: lo que salían sus productos en la cadena más cara menos lo que figuran en el ticket antes de descuentos (nunca negativo), los descuentos impresos y lo que ahorró el banco o la billetera. Un reintegro marcado como no recibido SHALL NOT sumar. Editar las líneas o el total de un ticket SHALL descartar su comparación.

#### Scenario: Las tres partes
- **GIVEN** un ticket con productos por $ 36.000 de lista, $ 39.500 en la cadena más cara, $ 1.500 de descuentos y $ 2.000 de reintegro
- **WHEN** se calcula su ahorro
- **THEN** es $ 7.000

#### Scenario: Compró en la más cara
- **GIVEN** lo que figura en el ticket es igual o mayor que lo que salía en la cadena más cara
- **WHEN** se calcula su ahorro
- **THEN** la diferencia de zona suma cero y no resta de las promos

#### Scenario: El reintegro no llegó
- **WHEN** la persona marca que el reintegro de $ 2.000 no llegó
- **THEN** el ahorro de ese ticket baja $ 2.000

### Requirement: Resultado después de cada ticket
Al guardar un ticket de súper desde foto, la app SHALL mostrar el resultado a pantalla completa, con el ahorro como la cifra más grande cuando es mayor que cero. En una frase aparte SHALL decir cuánto menos salía en la cadena más barata de la zona, a precio de lista y sin promos, o que no había una más barata. Contra qué se midió, las partes del ahorro y cómo se calcula SHALL estar a un toque. SHALL NOT mostrar rachas, niveles ni insignias.

#### Scenario: Había una más barata
- **GIVEN** en Coto esos productos salían $ 2.300 menos que lo que figura en el ticket de Carrefour
- **WHEN** la persona guarda el ticket
- **THEN** lee "En Coto este ticket te salía $ 2.300 menos"

#### Scenario: Compró en la más barata
- **WHEN** la cadena del ticket es la más barata de la zona para esos productos
- **THEN** lee que compró en la más barata de su zona y ve cuánto ahorró frente a la más cara

#### Scenario: Sin ahorro
- **GIVEN** un ticket sin descuentos, sin promo del banco y pagado al precio de la cadena más cara
- **WHEN** la persona lo guarda
- **THEN** ve el total del ticket guardado y la frase de la más barata, sin "Ahorraste $ 0" ni celebración

#### Scenario: Sin zona
- **WHEN** la persona guarda un ticket sin zona elegida
- **THEN** ve el ahorro de sus promos, si lo hay, y un botón para elegir su zona

#### Scenario: Elegir la zona desde el resultado
- **GIVEN** el resultado de un ticket sin zona elegida
- **WHEN** la persona toca el botón y elige su zona
- **THEN** vuelve al mismo resultado, que se completa con la comparación si el ticket se puede comparar

#### Scenario: Comparación parcial
- **GIVEN** solo 12 de 15 productos del ticket entran en la comparación
- **WHEN** la persona mira cómo se calcula
- **THEN** lee que la diferencia sale de 12 de 15 productos, a precios de lista de hoy, que son por cadena para todo el país

#### Scenario: Cerrar
- **WHEN** la persona toca "Listo" o la tecla Escape
- **THEN** vuelve a Mis gastos con el ticket ya guardado

### Requirement: Un ticket, gastos y comidas
Como última parte del resultado, la app SHALL decir que con esa foto quedó cargado el gasto, con un enlace para verlo en los movimientos. Cuando algún producto quedó listo para anotar en Fitness, SHALL decir que también quedaron las comidas, con cuántos productos, y ofrecer anotarlos.

#### Scenario: Ticket con comida
- **WHEN** 9 productos del ticket quedaron listos para Fitness
- **THEN** lee "Con esta foto también quedaron tus gastos y tus comidas", ve "9 productos" y el enlace a lo que compró

#### Scenario: Ticket sin comida
- **WHEN** ningún producto del ticket quedó listo para Fitness
- **THEN** lee que quedó cargado el gasto y no ve nada de Fitness ni de comidas

#### Scenario: Ver el gasto
- **WHEN** la persona toca el enlace del gasto
- **THEN** la pantalla se cierra y ve el movimiento de ese ticket

### Requirement: Una sola celebración, corta
La cifra de ahorro SHALL subir contando y brillar una sola vez por ticket, en menos de un segundo y medio. Mientras se compara con la zona, SHALL esperar la comparación hasta 3 segundos antes de mostrar la cifra; si llega después, la cifra SHALL actualizarse sin repetir el brillo. Con "Reducir movimiento" SHALL mostrarse el valor final sin contar ni brillar. Las demás partes SHALL NOT celebrar.

#### Scenario: La comparación llega a tiempo
- **GIVEN** un ticket con $ 1.500 de descuentos y $ 3.500 frente a la más cara
- **WHEN** la comparación llega al segundo de guardar
- **THEN** la cifra cuenta una vez hasta $ 5.000 y brilla una vez

#### Scenario: La comparación tarda
- **GIVEN** el mismo ticket y una comparación que tarda 6 segundos
- **WHEN** pasan 3 segundos
- **THEN** ve $ 1.500 con "Comparando con los súper de tu zona…", y cuando llega la comparación pasa a $ 5.000 sin otro brillo

#### Scenario: Reducir movimiento
- **GIVEN** el teléfono tiene "Reducir movimiento"
- **WHEN** la persona guarda un ticket
- **THEN** ve el resultado completo de entrada, sin animaciones

### Requirement: El gráfico de las tres cadenas
Cuando el ticket tiene comparación, el resultado SHALL mostrar tres barras con su monto en pesos: la cadena más cara de la zona, lo que figura en el ticket y la más barata. Las barras SHALL empezar en cero, compartir la escala y decir que son precios de lista, sin promos. Si el ticket es de la cadena más cara o de la más barata, su barra SHALL ir una sola vez. Sin comparación, SHALL NOT mostrarse.

#### Scenario: Tres barras
- **GIVEN** un ticket de Carrefour por $ 36.000 de lista, $ 39.500 en Vea y $ 33.700 en Coto
- **WHEN** la persona ve el resultado
- **THEN** ve Vea $ 39.500, Carrefour $ 36.000 y Coto $ 33.700, con largos proporcionales, y "A precio de lista, sin promos"

#### Scenario: Compró en la más barata
- **GIVEN** un ticket de Coto, que es la más barata de la zona
- **WHEN** la persona ve el resultado
- **THEN** ve dos barras, Vea y Coto, y Coto aparece con lo que figura en el ticket

### Requirement: Los puntos en el resultado
Con los puntos prendidos, el resultado SHALL decir, después del ahorro, cuántos sumó el ticket o por qué no sumó, con el nombre y los mensajes que entrega la API. Con los puntos apagados SHALL NOT mostrar nada de puntos ni dejar un hueco. Los puntos SHALL NOT demorar ni trabar el resto del resultado, y SHALL NOT mostrar canje, valor en dinero ni celebración. Cada mensaje SHALL verse en un solo lugar.

#### Scenario: Ticket que suma
- **GIVEN** los puntos prendidos y una persona con cuenta
- **WHEN** guarda un ticket que suma 7 puntos
- **THEN** lee "+7 puntos Changuito" debajo del ahorro

#### Scenario: Ticket que no suma
- **GIVEN** los puntos prendidos y un ticket sin CAE legible
- **WHEN** la persona lo guarda
- **THEN** lee por qué no sumó, y su ahorro y su gasto se ven igual

#### Scenario: Puntos apagados
- **GIVEN** los puntos apagados
- **WHEN** la persona guarda un ticket
- **THEN** no lee la palabra "puntos" en el resultado

#### Scenario: Cierra antes de la respuesta
- **GIVEN** la suma de puntos todavía no respondió
- **WHEN** la persona toca "Listo" y después llega la respuesta
- **THEN** lee el mensaje en Mis gastos, junto al botón de la foto

#### Scenario: Dos tickets seguidos
- **GIVEN** la respuesta de los puntos del primer ticket llega con el resultado del segundo abierto
- **WHEN** la persona mira ese resultado
- **THEN** no ve los puntos del primer ticket como si fueran del segundo
