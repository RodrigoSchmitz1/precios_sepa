# tu-mes Specification

## Purpose

Darle a la persona una pantalla del mes en curso que la ayude a tener controlada su plata: cuánto le queda, qué pasa con su dinero en los próximos días, si su mes está completo y cuánto le ayudó a ahorrar Changuito. Cada carga mejora esas respuestas, y esa es la razón para cargar seguido.

## Requirements

### Requirement: Lo que te queda
Con presupuesto, Tu mes SHALL mostrar, después del ahorro, cuánto queda para el súper, cuánto da por día hasta fin de mes contando hoy y, desde el día 7, cuánto sobra o falta a este paso. Pasado el presupuesto, SHALL decir cuánto se gastó de más, sin cifra por día. Sin presupuesto, SHALL mostrar lo gastado en el súper y la acción para ponerlo. SHALL cambiarse o sacarse sin salir de Tu mes. El cálculo SHALL ser el del anillo de Mis gastos.

#### Scenario: Mitad de mes
- **GIVEN** un presupuesto de $ 400.000, $ 260.000 gastados al 15 de un mes de 31 días
- **WHEN** la persona abre Tu mes el 15
- **THEN** ve "Te quedan para el súper", "$ 140.000", "$ 8.235 por día" (17 días contando hoy) y "A este paso te faltan $ 137.333"

#### Scenario: Termina justo
- **GIVEN** lo proyectado difiere del presupuesto en menos de $ 1.000
- **WHEN** la persona abre Tu mes después del día 7
- **THEN** ve "A este paso terminás justo"

#### Scenario: Sin presupuesto
- **WHEN** la persona sin presupuesto abre Tu mes
- **THEN** ve lo gastado en el súper y la acción "Ponerlo"

#### Scenario: Presupuesto pasado
- **GIVEN** lo gastado supera el presupuesto en $ 32.600
- **WHEN** la persona abre Tu mes
- **THEN** ve "Gastaste de más en el súper", "$ 32.600" y ninguna cifra por día

#### Scenario: Cambiar el presupuesto
- **WHEN** la persona toca "Cambiar", escribe 300000 y guarda
- **THEN** ve la cifra nueva en el mismo lugar, y Mis gastos usa el mismo presupuesto

### Requirement: Agenda de la plata
"Lo que viene" SHALL listar los próximos 7 días, empezando hoy:
- las promos de los bancos marcados, con el tope que queda si se conoce;
- el cierre y el vencimiento de cada tarjeta, con su monto;
- los reintegros por llegar o vencidos;
- los gastos fijos.

Los días sin nada SHALL NOT aparecer. La misma promo en días seguidos SHALL ir en un renglón. SHALL mostrar hasta 6 y "Ver todo". Cada renglón SHALL llevar a su pantalla. Si faltan bancos, tarjeta o fijos, SHALL invitar a sumar uno solo.

#### Scenario: Semana con eventos
- **GIVEN** la persona tiene Galicia en Mis tarjetas, una Visa que cierra el 18, un reintegro que llega hasta el 19 y el alquiler fijo el día 20
- **WHEN** abre Tu mes el 16
- **THEN** ve, por fecha, las promos de Galicia, el cierre de la Visa con $ 85.000, el reintegro de $ 4.000 y el alquiler con $ 350.000

#### Scenario: Promo de dos días
- **GIVEN** MODO tiene 20% en Día los viernes y sábados, y hoy es viernes
- **WHEN** la persona mira "Lo que viene"
- **THEN** ve un solo renglón, que dice que también vale mañana

#### Scenario: Fin de mes
- **GIVEN** hoy es 28 de diciembre y la Visa vence el 2 de enero
- **WHEN** la persona mira "Lo que viene"
- **THEN** ve el vencimiento con su fecha, aunque el calendario sea el de diciembre

#### Scenario: Sin tarjetas ni fijos
- **GIVEN** la persona tiene gastos y no cargó tarjetas, ni entidades, ni fijos
- **WHEN** mira "Lo que viene"
- **THEN** ve una sola invitación, a marcar sus bancos

### Requirement: Mes completo
Tu mes SHALL mostrar un calendario del mes con una barra por día según lo gastado en el súper, y un icono en los próximos 7 días que tienen algo. SHALL NOT mostrar rachas ni puntajes. Con al menos 4 semanas con compras en las últimas 8, SHALL calcular la semana habitual (la mediana). Si la semana anterior tuvo menos compras, SHALL preguntar si falta una, con "Anotarla" y "No falta", que no vuelve a preguntar por esa semana.

#### Scenario: Compras y vencimientos juntos
- **GIVEN** la persona gastó $ 54.100 en Coto el 18 y su Visa cierra el 28
- **WHEN** abre Tu mes el 25
- **THEN** ve una barra en el 18 y el icono de tarjeta en el 28

#### Scenario: Semana con una compra menos
- **GIVEN** la semana habitual es de 3 compras y la semana anterior tiene 2
- **WHEN** la persona abre Tu mes el lunes
- **THEN** lee "La semana pasada anotaste 2 compras y solés hacer 3. ¿Falta una?" con "Anotarla" y "No falta"

#### Scenario: Poco historial
- **GIVEN** la persona tiene compras en 2 semanas
- **WHEN** abre Tu mes
- **THEN** ve el calendario sin la pregunta

#### Scenario: Lector de pantalla
- **WHEN** el foco llega al 18
- **THEN** se lee la fecha, "Coto" y "$ 54.100"

### Requirement: Lo que Changuito te ayudó a ahorrar
Tu mes SHALL abrir con el ahorro del mes en curso y sus partes: frente al súper más caro de la zona, ofertas de góndola y banco o billetera. Una parte en cero SHALL NOT aparecer. Con gastos de meses anteriores, SHALL poder verse el acumulado, con el mes desde el que cuenta. SHALL decir cuánto falta que le devuelvan. "Compartir" SHALL estar junto a la cifra, desde el mínimo de `compartir-mi-ahorro`, y compartir la cifra que se ve.

#### Scenario: Ahorro del mes
- **GIVEN** en diciembre la persona ahorró $ 22.300 frente al súper más caro, $ 11.550 en góndola y $ 8.000 con su banco
- **WHEN** abre Tu mes
- **THEN** ve "$ 41.850" y las tres partes con su monto

#### Scenario: Ver el acumulado
- **GIVEN** la persona carga gastos desde octubre
- **WHEN** toca "Desde octubre"
- **THEN** la cifra, las partes y la imagen para compartir pasan a ser las del acumulado

#### Scenario: Primer día del mes
- **GIVEN** diciembre suma $ 0 de ahorro y el acumulado $ 112.400
- **WHEN** la persona abre Tu mes
- **THEN** ve el acumulado

#### Scenario: Ahorro con reintegros pendientes
- **GIVEN** $ 45.000 de ahorro en el mes, de los que $ 6.000 son reintegros que no llegaron
- **WHEN** la persona mira el ahorro del mes
- **THEN** ve "$ 45.000" y "Falta que te devuelvan $ 6.000"

#### Scenario: Crece con cada ticket
- **GIVEN** el mes suma $ 45.000
- **WHEN** la persona guarda un ticket con $ 7.000 de ahorro y abre Tu mes
- **THEN** ve $ 52.000

#### Scenario: Compartir
- **WHEN** la persona toca compartir en el ahorro
- **THEN** la imagen muestra el mismo total que la pantalla y Changuito, y no muestra gastos, productos ni súper

#### Scenario: El botón está junto a la cifra
- **GIVEN** la persona ahorró $ 41.850 en el mes
- **WHEN** abre Tu mes en un celular de 375 px
- **THEN** ve "Compartir" al lado de la cifra, sin desplazarse

#### Scenario: Ahorro bajo
- **GIVEN** el mes suma $ 1.200 de ahorro
- **WHEN** la persona abre Tu mes
- **THEN** ve "$ 1.200" sin el botón de compartir

### Requirement: Frases del mes
"Contra <mes anterior>" SHALL mostrar como máximo dos rubros que van más de 15 % arriba o abajo contra el mismo tramo del mes anterior, con al menos $ 10.000 en cada uno, y dos barras. SHALL decir hasta qué día se compara. Sin rubros que cumplan, SHALL no aparecer.

#### Scenario: Almacén arriba
- **GIVEN** al día 15, Almacén suma $ 59.000 contra $ 50.000 al día 15 del mes anterior
- **WHEN** la persona abre Tu mes
- **THEN** ve "Almacén", "18% más" y las barras de los dos meses, hasta el día 15

#### Scenario: Mes sin frases
- **GIVEN** ningún rubro cambió más de 15 %
- **WHEN** la persona abre Tu mes
- **THEN** no ve el bloque

### Requirement: Todo en el teléfono y sin juego
Tu mes SHALL calcularse en el teléfono con los datos que ya guarda la app, sin mandar datos nuevos a la API. SHALL no mostrar niveles, insignias, rachas, puntajes ni celebraciones. Los gastos de ejemplo SHALL no contar.

#### Scenario: Solo el ejemplo
- **GIVEN** la persona solo ve el mes de ejemplo
- **WHEN** abre Tu mes
- **THEN** ve la acción para anotar su primer gasto y ningún cálculo con el ejemplo

### Requirement: Lo que comprás seguido
"En otro súper salía menos" SHALL mostrar hasta 3 comparaciones, de mayor a menor diferencia, con lo pagado, la otra cadena de la zona y su monto. Entran:
- los grupos con al menos $ 5.000 en el mes, 2 compras en 60 días y $ 1.000 de diferencia;
- los rubros con más de $ 5.000 de diferencia.

Un producto SHALL contar en una sola: gana el grupo. SHALL aclarar que la otra cadena va con sus precios de lista de hoy. Sin comparaciones o sin zona, SHALL no aparecer.

#### Scenario: Pañales más baratos en otra cadena
- **GIVEN** este mes la persona gastó $ 38.000 en pañales en dos tickets de Carrefour
- **AND** en Coto, en su zona, esos mismos pañales sumaban $ 31.500
- **WHEN** abre Tu mes
- **THEN** ve "Pañales", "$ 6.500 menos", "Pagaste $ 38.000" y "En Coto $ 31.500"

#### Scenario: El grupo y su rubro
- **GIVEN** los pañales explican toda la diferencia del rubro al que pertenecen
- **WHEN** la persona abre Tu mes
- **THEN** ve Pañales y no ve también su rubro

#### Scenario: Una sola compra de vino
- **GIVEN** la persona compró vino una sola vez en los últimos 60 días
- **WHEN** abre Tu mes
- **THEN** Vino no aparece en el bloque

#### Scenario: Sin tickets
- **GIVEN** la persona solo cargó gastos a mano
- **WHEN** abre Tu mes
- **THEN** no ve el bloque

### Requirement: Elegir un día
Tocar un día del calendario SHALL mostrar debajo, en lugar de "Lo que viene", las compras del súper de ese día con su ahorro y lo que cae ese día. Tocarlo otra vez o "Lo que viene" SHALL volver. Un día pasado o de hoy sin compras SHALL ofrecer anotar una con esa fecha. Un día futuro sin nada SHALL decir "Nada anotado". La página SHALL NOT saltar.

#### Scenario: Día con compra
- **GIVEN** el 18 la persona gastó $ 54.100 en Coto y ahorró $ 8.700
- **WHEN** toca el 18
- **THEN** ve "Coto", "$ 54.100" y "Ahorraste $ 8.700"

#### Scenario: Dos compras el mismo día
- **GIVEN** el 22 la persona compró en Día y en una verdulería
- **WHEN** toca el 22
- **THEN** ve las dos compras, cada una con su monto

#### Scenario: Anotar una compra olvidada
- **GIVEN** el 16 no tiene compras y hoy es 25
- **WHEN** la persona toca el 16 y elige anotarla
- **THEN** se abre la hoja de anotar con la fecha 16

#### Scenario: Fecha inválida en la dirección
- **WHEN** alguien abre `/gastos?fecha=2026-13-45`
- **THEN** la hoja de anotar abre con la fecha de hoy

### Requirement: Empezar sin gastos
Sin gastos reales, Tu mes SHALL mostrar solo una frase con el botón para cargar el primer ticket, y "Para empezar", con lo que falte entre marcar los bancos y sumar la tarjeta. SHALL NOT mostrar el calendario ni cifras en cero. Con gastos y sin ahorro, SHALL mostrar la misma frase arriba y el resto de la pantalla. Con la lectura de fotos apagada, el botón SHALL decir "Anotar mi primer gasto".

#### Scenario: Recién llega
- **GIVEN** la persona no cargó nada
- **WHEN** abre Tu mes
- **THEN** ve "Escanear un ticket", "Marcá tus bancos" y "Sumá tu tarjeta", sin calendario

#### Scenario: Con bancos y sin gastos
- **GIVEN** la persona marcó MODO y no cargó gastos
- **WHEN** abre Tu mes
- **THEN** ve el botón para cargar y "Lo que viene" con las promos de MODO

#### Scenario: Gastos sin ahorro
- **GIVEN** la persona anotó a mano dos compras, sin promos
- **WHEN** abre Tu mes
- **THEN** ve el botón para escanear, sin "$ 0", y su calendario con las dos compras
