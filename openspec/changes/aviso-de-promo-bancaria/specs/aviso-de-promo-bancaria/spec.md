## Purpose
Que la gente se entere, sin abrir la app, de qué día de la semana le conviene comprar con los bancos y billeteras que usa, con un solo aviso por semana y guardando lo mínimo.

## ADDED Requirements

### Requirement: La línea del mejor día en Inicio
Con zona, bancos marcados y la función prendida, Inicio SHALL mostrar debajo de la oferta una línea con el día, el porcentaje, el súper y el banco de la promo elegida, y el botón "Avisame". Sin bancos marcados SHALL preguntar "¿Con qué pagás?" con "Elegir". Si es la misma promo que la de "con qué pagar hoy", SHALL verse una sola línea. Con la función apagada, Inicio SHALL quedar como antes.

#### Scenario: Un lunes en Palermo
- **GIVEN** la zona es Palermo, el usuario marcó MODO y la mejor promo de los próximos siete días es 25 % en Coto el martes
- **WHEN** abre Inicio el lunes
- **THEN** lee "martes 25 %" y "En Coto con MODO", con el botón "Avisame"

#### Scenario: Sin bancos marcados
- **WHEN** el usuario no marcó ninguno
- **THEN** lee "¿Con qué pagás?" y "Elegir" abre la lista de bancos y billeteras

#### Scenario: Ninguna promo cargada
- **GIVEN** no hay promos vigentes para sus bancos y súper
- **WHEN** abre Inicio
- **THEN** lee que con lo que eligió no hay promos esta semana, sin un porcentaje

### Requirement: Qué promo se elige
Entre las promos de los próximos siete días de los bancos, segmentos y súper elegidos, SHALL elegirse la de mayor porcentaje; a igual porcentaje, la de mayor tope (sin tope es el mayor) y después la que llega antes. Cada promo SHALL estar vigente en la fecha del aviso y revisada hace 31 días o menos. NO SHALL elegirse una que valga solo online, solo en algunos rubros o para un segmento que no marcó.

#### Scenario: Vence antes de ese día
- **GIVEN** es lunes 29 y la promo de 25 % de los miércoles vence el martes 30
- **WHEN** se elige la promo
- **THEN** no es esa, porque el miércoles ya no vale

#### Scenario: Igual porcentaje, distinto tope
- **GIVEN** hay 20 % los martes con tope de $ 5.000 y 20 % los viernes sin tope
- **WHEN** se elige la promo
- **THEN** es la del viernes

#### Scenario: Solo para jubilados
- **GIVEN** la promo de mayor porcentaje es para jubilados y el usuario no lo marcó
- **WHEN** se elige la promo
- **THEN** es la mejor de las demás

### Requirement: La app y el servidor eligen igual
La promo que muestra la línea y la que avisa el servidor SHALL salir de la misma regla. Un único archivo de casos SHALL probar las dos versiones.

#### Scenario: Cambia una sola de las dos
- **WHEN** alguien cambia la regla solo en la app
- **THEN** las pruebas fallan

### Requirement: Activar en tres toques
"Avisame" SHALL abrir una hoja con lo mejor de cada día, el día del aviso, qué se guarda y "Activar el aviso". Recién ese botón SHALL pedir el permiso del teléfono. Cuando el servidor lo guardó, la línea SHALL decir "Te avisamos el martes a las 9" con una campana. Si no se pudo guardar, SHALL decirlo con "Reintentar" y NO SHALL mostrarse como activo.

#### Scenario: Activar
- **GIVEN** el usuario ya marcó sus bancos
- **WHEN** toca "Avisame", "Activar el aviso" y permite los avisos
- **THEN** lee "Te avisamos el martes a las 9", sin crear una cuenta

#### Scenario: Se corta la conexión
- **GIVEN** el usuario dio el permiso y se quedó sin señal
- **WHEN** la app no puede guardar el aviso
- **THEN** lee que no se pudo activar y ve "Reintentar"

### Requirement: Cuando el teléfono no puede avisar
En un iPhone abierto desde Safari, "Avisame" SHALL explicar cómo agregar Changuito al inicio, sin pedir permiso. Con el permiso negado, la línea SHALL decir que los avisos están apagados en el teléfono y cómo prenderlos. Donde el navegador no tiene avisos, y en la app de Android, la línea SHALL verse sin botón.

#### Scenario: iPhone sin el ícono
- **GIVEN** el usuario entró desde Safari en un iPhone
- **WHEN** toca "Avisame"
- **THEN** ve los pasos para agregarla al inicio y el teléfono no le pide permiso

#### Scenario: Permiso negado
- **GIVEN** el usuario tocó "No permitir"
- **WHEN** vuelve a Inicio
- **THEN** la línea dice que los avisos están apagados en su teléfono y "Prender" muestra los pasos

### Requirement: Un aviso por semana como mucho
El servidor SHALL avisar a las 9 de la Argentina el día de la promo elegida. Después de un aviso, NO SHALL mandar otro a ese teléfono hasta pasados seis días. Si ese día no hay una promo que cumpla la regla, NO SHALL avisar. Si el envío corre dos veces el mismo día, SHALL llegar un solo aviso. Un aviso que no se pudo entregar ese día NO SHALL llegar al siguiente.

#### Scenario: Llega el martes
- **GIVEN** el aviso está activo y la mejor promo es 25 % en Coto con MODO el martes
- **WHEN** son las 9 del martes
- **THEN** llega "Hoy, 25 % en Coto con MODO" con la app cerrada

#### Scenario: El envío se repite
- **GIVEN** el aviso del martes ya salió
- **WHEN** el envío vuelve a correr ese martes
- **THEN** no llega otro

#### Scenario: Faltan las promos del mes
- **GIVEN** es 2 de enero y las promos de diciembre vencieron
- **WHEN** corre el envío
- **THEN** no llega ningún aviso

### Requirement: Tocar el aviso abre la promo
Tocar el aviso SHALL abrir la app con esa promo: porcentaje, súper, banco, si es en caja o reintegro, tope, compra mínima, aclaraciones, fuente y fecha de revisión. "Armar la compra" SHALL abrir Mi compra con ese súper primero. Si no hay precios de ese súper, SHALL decirlo en lugar de ofrecer el botón. Otro día, SHALL decir que la promo era de ese día.

#### Scenario: Armar la compra
- **GIVEN** hay precios de Día y la promo es en Día
- **WHEN** el usuario toca el aviso y "Armar la compra en Día"
- **THEN** ve Mi compra con el total de Día primero

#### Scenario: Coto sin precios
- **GIVEN** Coto no publica precios esos días
- **WHEN** el usuario toca el aviso de una promo en Coto
- **THEN** ve la promo y lee que hoy no hay precios de Coto, sin el botón de armar la compra

#### Scenario: Lo toca el miércoles
- **WHEN** toca el miércoles el aviso del martes
- **THEN** lee que la promo era del martes

### Requirement: Cambiarlo o apagarlo
La campana SHALL abrir los ajustes: qué día (el que más devuelve o uno fijo), con qué paga, dónde compra y "Apagar el aviso y borrar lo guardado". "No compro en Coto" SHALL sacar ese súper de los avisos y mostrar el día nuevo. Los cambios SHALL guardarse solos. Con un día fijo, SHALL avisarse la mejor promo de ese día.

#### Scenario: No compra en Coto
- **GIVEN** la promo elegida es en Coto
- **WHEN** el usuario toca "No compro en Coto"
- **THEN** Coto queda sin marcar y la línea pasa a la mejor promo de los otros súper

#### Scenario: Día fijo
- **GIVEN** el usuario eligió los sábados
- **WHEN** un sábado no hay promos de sus bancos
- **THEN** no le llega ningún aviso

#### Scenario: Apagar sin señal
- **GIVEN** el usuario no tiene conexión
- **WHEN** apaga el aviso
- **THEN** no le llegan más avisos y lo guardado en el servidor se borra cuando vuelve la conexión

### Requirement: Se guarda lo mínimo
El servidor SHALL guardar solo la dirección de avisos del teléfono con sus claves, los bancos y segmentos marcados, los súper elegidos, el día y las fechas del último aviso y de la última renovación. NO SHALL guardar la zona, el nombre, la cuenta, las compras ni la IP. Apagarlo SHALL borrar todo. También SHALL borrarse si el teléfono ya no acepta avisos o si pasan 180 días sin abrir la app.

#### Scenario: Qué queda guardado
- **WHEN** se mira lo guardado de un aviso activo en Palermo
- **THEN** no aparece Palermo ni nada que diga de quién es

#### Scenario: Se borró el ícono
- **GIVEN** el usuario borró el ícono de su teléfono
- **WHEN** el envío intenta avisarle y el servicio de avisos contesta que ya no existe
- **THEN** se borra lo guardado de ese teléfono

### Requirement: Envío protegido y sin costo
Solo la tarea programada de Changuito SHALL poder disparar el envío. El servidor SHALL mandar avisos solo a los servicios de Apple, Google, Mozilla y Microsoft, y SHALL rechazar cualquier otra dirección. NO SHALL consultar BigQuery. SHALL haber un tope de teléfonos y de pedidos por conexión. Los registros NO SHALL incluir la dirección de avisos, las claves ni los bancos.

#### Scenario: Una dirección inventada
- **WHEN** alguien manda como dirección de avisos la de otro servidor
- **THEN** el servidor la rechaza y no le manda nada

#### Scenario: Alguien intenta disparar el envío
- **WHEN** llega un pedido de envío sin la identidad de la tarea programada
- **THEN** se rechaza y no sale ningún aviso

### Requirement: Nace apagado
La función SHALL tener un interruptor en el servidor con tres estados: apagada, prueba y prendida. Apagada, sus rutas SHALL contestar que no está activa y la app NO SHALL ofrecerla. En prueba SHALL ofrecerse solo en los teléfonos que ya prueban las cuentas, con un tope de 10. Apagarla SHALL frenar los envíos sin impedir que cada uno borre lo suyo.

#### Scenario: En prueba
- **GIVEN** la función está en prueba
- **WHEN** la abre alguien que no prueba las cuentas
- **THEN** ve Inicio como antes
