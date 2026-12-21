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
Al guardar un ticket de súper desde foto, el resumen SHALL mostrar el ahorro del ticket cuando es mayor que cero, con contra qué se midió y sus partes. En una línea aparte SHALL decir cuánto menos salía en la cadena más barata de la zona, a precio de lista y sin promos, o que no había una más barata. SHALL NOT mostrar celebraciones, rachas, niveles ni insignias.

#### Scenario: Había una más barata
- **GIVEN** en Coto esos productos salían $ 2.300 menos que lo que figura en el ticket de Carrefour
- **WHEN** la persona guarda el ticket
- **THEN** lee "En Coto este ticket te salía $ 2.300 menos"

#### Scenario: Compró en la más barata
- **WHEN** la cadena del ticket es la más barata de la zona para esos productos
- **THEN** lee que compró en la más barata de su zona y ve cuánto ahorró frente a la más cara

#### Scenario: Sin zona
- **WHEN** la persona guarda un ticket sin zona elegida
- **THEN** ve el ahorro de sus promos, si lo hay, y la invitación a elegir su zona para compararlo

#### Scenario: Comparación parcial
- **GIVEN** solo 12 de 15 productos del ticket entran en la comparación
- **WHEN** la persona mira cómo se calcula
- **THEN** lee que la diferencia sale de 12 de 15 productos, a precios de lista de hoy, que son por cadena para todo el país

### Requirement: Un ticket, gastos y comidas
El resumen SHALL decir que con esa foto quedó cargado el gasto. Cuando algún producto quedó listo para anotar en Fitness, SHALL decir que también quedaron las comidas, con cuántos productos, y ofrecer anotarlos.

#### Scenario: Ticket con comida
- **WHEN** 9 productos del ticket quedaron listos para Fitness
- **THEN** lee "Con esta foto también quedaron tus gastos y tus comidas", ve "9 productos" y el enlace a lo que compró

#### Scenario: Ticket sin comida
- **WHEN** ningún producto del ticket quedó listo para Fitness
- **THEN** lee que quedó cargado el gasto y no ve nada de Fitness ni de comidas

### Requirement: Compartir desde el resultado del ticket
Cuando el ahorro del ticket recién guardado llega al mínimo para compartir, el resumen SHALL ofrecer, en una línea aparte, compartir el ahorro del mes como imagen (capability `compartir-mi-ahorro`), con "Ahora no". La imagen SHALL mostrar el total del mes que ya incluye ese ticket. Con menos del mínimo, el resumen SHALL no ofrecerlo. El ticket SHALL guardarse igual si la persona no comparte.

#### Scenario: Ticket con mucho ahorro
- **GIVEN** un ticket con $ 7.200 de ahorro y un mes que suma $ 38.400 con ese ticket
- **WHEN** la persona lo guarda
- **THEN** lee la oferta de compartir y, al tocarla, la imagen dice $ 38.400

#### Scenario: Ticket con poco ahorro
- **GIVEN** un ticket con $ 900 de ahorro
- **WHEN** la persona lo guarda
- **THEN** el resumen no ofrece compartir

#### Scenario: Ahora no
- **WHEN** la persona toca "Ahora no" en el resumen de un ticket
- **THEN** la oferta de ese ticket desaparece y no vuelve
