# tu-mes Specification

## Purpose

Darle a la persona una pantalla del mes en curso que la ayude a tener controlada su plata: cuánto le queda, qué pasa con su dinero en los próximos días, si su mes está completo y cuánto le ayudó a ahorrar Changuito. Cada carga mejora esas respuestas, y esa es la razón para cargar seguido.

## Requirements

### Requirement: Lo que te queda
Con un presupuesto cargado, Tu mes SHALL mostrar como cifra principal lo que queda del presupuesto del mes y, debajo, cuánto da por día hasta fin de mes, contando hoy. SHALL mostrar el ritmo: lo gastado por día hasta hoy, proyectado a fin de mes, comparado con el presupuesto ("a este paso terminás $ 30.000 arriba" o "abajo"), recién desde el día 7 del mes. Un gráfico SHALL mostrar el gasto acumulado día por día contra la línea recta del presupuesto. Sin presupuesto, SHALL mostrar lo gastado en el mes y la acción para cargar un presupuesto. El cálculo SHALL ser el mismo que usa el anillo de Mis gastos.

#### Scenario: Mitad de mes
- **GIVEN** un presupuesto de $ 400.000, $ 260.000 gastados al 15 de un mes de 31 días
- **WHEN** la persona abre Tu mes el 15
- **THEN** ve "Te quedan $ 140.000", "$ 8.235 por día" (17 días contando hoy) y "a este paso terminás $ 137.333 arriba"

#### Scenario: Sin presupuesto
- **WHEN** la persona sin presupuesto abre Tu mes
- **THEN** ve lo gastado en el mes y "Cargá un presupuesto para saber cuánto te queda por día"

#### Scenario: Presupuesto pasado
- **GIVEN** lo gastado supera el presupuesto
- **WHEN** la persona abre Tu mes
- **THEN** ve "Te pasaste $ X" sin cifra por día negativa

### Requirement: Agenda de la plata
Tu mes SHALL mostrar los próximos 7 días, empezando hoy. En cada día aparecen, si los hay:
- las promos bancarias de ese día de la semana para las entidades que la persona marcó en Mis tarjetas, con su tope restante cuando se conoce;
- el cierre y el vencimiento de cada tarjeta de crédito, con lo que se paga en ese resumen;
- los reintegros que deberían acreditarse ese día o que vencen sin llegar;
- los gastos fijos que caen ese día.

Un día sin eventos SHALL mostrarse como una línea corta. Cada evento SHALL llevar a su pantalla de origen.

#### Scenario: Semana con eventos
- **GIVEN** la persona tiene Galicia en Mis tarjetas, una Visa que cierra el 18, un reintegro que llega hasta el 19 y el alquiler fijo el día 20
- **WHEN** abre Tu mes el 16
- **THEN** ve, en sus días, las promos de Galicia, "Cierra Visa · $ 85.000", "Debería llegar tu reintegro de $ 4.000" y "Alquiler · $ 350.000"

#### Scenario: Sin tarjetas ni fijos
- **GIVEN** la persona no cargó tarjetas, ni entidades, ni fijos
- **WHEN** abre la agenda
- **THEN** ve una línea por día y una invitación a marcar sus bancos para ver qué día conviene cada súper

### Requirement: Mes completo
Tu mes SHALL mostrar un calendario del mes en curso con los días que tienen compras del súper marcados, sin fuego, rachas ni puntajes. Con al menos 4 semanas con compras en las últimas 8, SHALL calcular la semana habitual (la mediana de compras por semana). Si la semana anterior, ya cerrada, tuvo menos compras que la habitual, SHALL preguntar "Tu semana suele tener N compras y cargaste M: ¿te falta alguna?", con la acción de anotar rápido y la opción "No, está completa", que no vuelve a preguntar por esa semana.

#### Scenario: Semana con una compra menos
- **GIVEN** la semana habitual es de 2 compras y la semana anterior tiene 1
- **WHEN** la persona abre Tu mes el lunes
- **THEN** ve la pregunta con "Anotar una compra" y "No, está completa"

#### Scenario: Poco historial
- **GIVEN** la persona tiene compras en 2 semanas
- **WHEN** abre Tu mes
- **THEN** ve el calendario sin la pregunta

### Requirement: Lo que Changuito te ayudó a ahorrar
Tu mes SHALL mostrar, debajo de lo que te queda, el ahorro acumulado desde el primer gasto real: promos de góndola, promos de bancos y billeteras, y la diferencia con la cadena más cara guardada en cada ticket, con cada parte a la vista. SHALL separar lo que ya te devolvieron de lo que falta. SHALL ofrecer "Compartir" como un botón junto a la cifra del ahorro, no al final del bloque, y SHALL poder compartirse como imagen con el ahorro y el nombre de Changuito, sin gastos, productos ni súper. El acumulado compartido SHALL decir desde cuándo; el del mes, de qué mes (capability `compartir-mi-ahorro`).

#### Scenario: Ahorro con reintegros pendientes
- **GIVEN** $ 45.000 de ahorro en promos y bancos, de los que $ 6.000 son reintegros que no llegaron
- **WHEN** la persona mira el ahorro
- **THEN** ve "$ 45.000 desde diciembre 2026" y "$ 6.000 todavía te los tienen que devolver"

#### Scenario: Crece con cada ticket
- **GIVEN** un acumulado de $ 45.000
- **WHEN** la persona guarda un ticket con $ 7.000 de ahorro y abre Tu mes
- **THEN** ve $ 52.000

#### Scenario: Compartir
- **WHEN** la persona toca compartir en el ahorro
- **THEN** la imagen muestra el mismo total que la pantalla y Changuito, y no muestra gastos, productos ni súper

#### Scenario: El botón está junto a la cifra
- **GIVEN** la persona tiene ahorro
- **WHEN** abre Tu mes en un celular de 375 px
- **THEN** ve "Compartir" en el mismo bloque que la cifra, sin bajar hasta el final de las partes

### Requirement: Frases del mes
Tu mes SHALL mostrar como máximo dos frases del mes, cada una con su gráfico chico. Solo valen frases con datos suficientes:
- un rubro que va más de 15 % arriba o abajo contra el mismo tramo del mes anterior (con al menos $ 10.000 en el rubro);
- lo que se pagó de más en una categoría por comprar en una cadena más cara de la zona, si la diferencia pasa de $ 5.000.

Sin frases que cumplan, el bloque SHALL no aparecer.

#### Scenario: Almacén arriba
- **GIVEN** al día 15, Almacén suma $ 59.000 contra $ 50.000 al día 15 del mes anterior
- **WHEN** la persona abre Tu mes
- **THEN** ve "Vas 18 % arriba en Almacén que el mes pasado" con su gráfico

#### Scenario: Mes sin frases
- **GIVEN** ningún rubro cambió más de 15 %
- **WHEN** la persona abre Tu mes
- **THEN** no ve el bloque de frases

### Requirement: Todo en el teléfono y sin juego
Tu mes SHALL calcularse en el teléfono con los datos que ya guarda la app, sin mandar datos nuevos a la API. SHALL no mostrar niveles, insignias, rachas, puntajes ni celebraciones. Los gastos de ejemplo SHALL no contar.

#### Scenario: Solo el ejemplo
- **GIVEN** la persona solo ve el mes de ejemplo
- **WHEN** abre Tu mes
- **THEN** ve la acción para anotar su primer gasto y ningún cálculo con el ejemplo

### Requirement: Lo que comprás seguido
Tu mes SHALL mostrar el bloque "Lo que comprás seguido" con hasta 3 grupos, ordenados por lo gastado en el mes. Un grupo SHALL entrar si:
- las líneas de tickets del mes vinculadas a productos de ese grupo suman al menos $ 5.000;
- y esas líneas vienen de al menos 2 compras distintas en los últimos 60 días.

Cada grupo SHALL mostrar:
- lo gastado este mes en el grupo;
- un gráfico chico contra el mismo tramo del mes anterior;
- si en las cadenas de la zona los mismos productos salían al menos $ 1.000 menos, "En <cadena> te salían $ X". Se usa el mismo cálculo y la misma cobertura mínima que lo pagado de más en las frases del mes.

Sin grupos que cumplan, el bloque SHALL no aparecer. Los gastos cargados a mano, sin líneas de producto, SHALL no contar para los grupos. El bloque SHALL no pedir datos al usuario ni ofrecer sumarse a nada.

#### Scenario: Pañales más baratos en otra cadena
- **GIVEN** este mes la persona gastó $ 38.000 en pañales en dos tickets de Carrefour
- **AND** en Coto, en su zona, esos mismos pañales sumaban $ 31.500
- **WHEN** abre Tu mes
- **THEN** ve "Pañales este mes: $ 38.000" con su gráfico y "En Coto te salían $ 31.500"

#### Scenario: Una sola compra de vino
- **GIVEN** la persona compró vino una sola vez en los últimos 60 días
- **WHEN** abre Tu mes
- **THEN** Vino no aparece en el bloque

#### Scenario: Sin tickets
- **GIVEN** la persona solo cargó gastos a mano
- **WHEN** abre Tu mes
- **THEN** no ve el bloque "Lo que comprás seguido"
