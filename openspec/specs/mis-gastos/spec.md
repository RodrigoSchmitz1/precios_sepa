# mis-gastos Specification

## Purpose
Que cada persona lleve el registro de lo que gasta en el supermercado a partir de la foto de sus tickets o de montos anotados a mano, guardado en su teléfono, con resúmenes por mes, súper y categoría, el ahorro en promos y la comparación con la cadena más barata de su zona.

## Requirements

### Requirement: Sección Mis gastos
El sitio SHALL tener una página `/gastos` llamada "Mis gastos". Sin gastos cargados, la página SHALL explicar en pocas líneas para qué sirve y ofrecer las dos formas de cargar un gasto: sacar una foto del ticket o anotar el monto.

#### Scenario: Primera visita
- **GIVEN** el usuario nunca cargó un gasto
- **WHEN** abre `/gastos`
- **THEN** ve "Mis gastos", una explicación corta y los botones "Sacar foto del ticket" y "Anotar un monto"

### Requirement: Aviso antes de la primera foto
Antes de mandar la primera foto, la página SHALL decir que la foto la lee Google Gemini en servidores de Estados Unidos, que Changuito no la guarda, que Google puede conservarla hasta 55 días solo para detectar abusos, que los datos personales del ticket se descartan y que los gastos quedan solo en ese teléfono. SHALL NOT decir que la foto no se guarda "en ningún lado". El aviso SHALL aceptarse una vez por teléfono con un botón que diga que se acepta, y SHALL poder releerse desde la página.

#### Scenario: Primera foto
- **GIVEN** el usuario no aceptó el aviso
- **WHEN** toca "Sacar foto del ticket"
- **THEN** ve el aviso, que nombra a Google Gemini y a Estados Unidos, dice que Changuito no guarda la foto y que Google puede conservarla hasta 55 días para detectar abusos, y la foto se manda solo después de tocar "Soy mayor de 18 y acepto"

#### Scenario: Fotos siguientes
- **GIVEN** el usuario ya aceptó el aviso en ese teléfono
- **WHEN** toca "Sacar foto del ticket"
- **THEN** pasa directo a la cámara o a elegir la foto

### Requirement: Leer un ticket desde fotos
El usuario SHALL poder cargar de 1 a 3 fotos del mismo ticket. La API SHALL devolver la cadena, la sucursal impresa si la hay, la fecha, el número de comprobante, el total, cada línea (descripción, cantidad, precio unitario, importe y código de barras si está impreso) y cada descuento con su importe.

#### Scenario: Ticket con productos y descuentos
- **GIVEN** una foto legible de un ticket de Coto con 12 productos y una promo "40% VINOS/CHAM"
- **WHEN** el usuario la manda
- **THEN** ve la cadena, la fecha, el total, las 12 líneas y el descuento con su importe

#### Scenario: Ticket largo en varias fotos
- **GIVEN** un ticket que no entra en una foto
- **WHEN** el usuario manda 2 fotos, de arriba y de abajo
- **THEN** recibe un solo ticket con las líneas de las dos fotos y sin líneas repetidas

### Requirement: Revisar antes de guardar
Antes de guardar un ticket de súper leído, el usuario SHALL ver la cadena, la fecha, el total y los renglones, y SHALL poder confirmar con un solo toque, sin desplazarse hasta el final, o corregir cadena, fecha y total. Si la suma de los renglones y los descuentos no coincide con el total, la página SHALL decirlo. Nada SHALL guardarse sin que el usuario confirme.

#### Scenario: La suma no cierra
- **GIVEN** un ticket leído cuyas líneas menos los descuentos suman $ 41.200 y el total impreso es $ 43.900
- **WHEN** el usuario revisa el ticket
- **THEN** la página dice que faltan $ 2.700 de líneas y permite guardarlo igual o volver a sacar la foto

#### Scenario: Todo está bien
- **GIVEN** un ticket de 20 renglones bien leídos en un celular de 375 px
- **WHEN** aparece la revisión
- **THEN** el botón para guardar está a la vista y un toque lo guarda

#### Scenario: No se leyó la fecha
- **GIVEN** un ticket del que no se pudo leer la fecha
- **WHEN** el usuario lo revisa
- **THEN** ve la fecha de hoy con un aviso de que no se pudo leer

### Requirement: La foto y los datos personales no se guardan
La API SHALL leer la foto y descartarla sin guardarla en disco, en registros ni en ninguna base. La respuesta SHALL NOT incluir DNI, CUIT del cliente, nombre, número de tarjeta ni número de cliente, aunque estén impresos.

#### Scenario: Ticket con DNI y tarjeta
- **GIVEN** un ticket de Jumbo que imprime "DNI:18005992" y "Tarj:379975*****1007"
- **WHEN** la API lo lee
- **THEN** la respuesta no contiene ni el DNI ni los números de la tarjeta

### Requirement: Foto que no se puede leer
Si la foto no es un ticket, una nota con un total ni un comprobante de pago, o si no se puede leer, la página SHALL decirlo y ofrecer volver a sacarla o anotar el monto a mano. Si se leyó el comercio pero no el total, SHALL abrir "Anotar el monto" con el comercio y el rubro ya puestos. Si la API está al límite de pedidos, SHALL decir que se pruebe de nuevo en un minuto, sin un error genérico.

#### Scenario: Foto borrosa
- **WHEN** el usuario manda una foto en la que no se lee ninguna línea
- **THEN** la página dice que no pudo leer el ticket y ofrece "Sacar otra foto" y "Anotar el monto"

#### Scenario: Comercio sin total
- **GIVEN** la foto de un ticket de "Panadería La Espiga" con el total cortado
- **WHEN** el usuario la manda
- **THEN** se abre "Anotar el monto" con "Panadería La Espiga" escrito y el monto vacío

#### Scenario: Límite de pedidos
- **GIVEN** el servicio de lectura responde que superó el límite de pedidos
- **WHEN** el usuario manda una foto
- **THEN** la página dice "Probá de nuevo en un minuto" y no pierde las fotos elegidas

### Requirement: Vincular líneas por código de barras
Cuando una línea trae un código de barras impreso, la API SHALL vincularla con el producto de SEPA de ese código, también si viene con un cero adelante (14 dígitos). Los códigos de pesables, que empiezan con 2 y llevan el precio adentro, SHALL NOT vincularse por código.

#### Scenario: Código de Coto con cero adelante
- **GIVEN** una línea con "07793147570187"
- **WHEN** la API vincula el ticket
- **THEN** la línea queda vinculada al producto 7793147570187 con su nombre y su categoría de SEPA

#### Scenario: Producto pesable
- **GIVEN** una línea "MANI SIN SAL X KG" con código "02573096000950"
- **WHEN** la API vincula el ticket
- **THEN** la línea no se vincula por código y pasa a vincularse por candidatos

### Requirement: Vincular líneas sin código
Cuando una línea no trae código o el código no está en SEPA, la API SHALL buscar candidatos de la misma cadena con precio parecido al pagado y elegir uno solo si coincide con la descripción. Si no, la línea SHALL quedar sin producto y con una categoría deducida del texto, o "Otros".

#### Scenario: Ticket de Día sin códigos
- **GIVEN** una línea de Día "GASEOSA COCA SIN AZU" a $ 3.100
- **WHEN** la API vincula el ticket
- **THEN** la línea queda vinculada a una Coca-Cola sin azúcar que Día informa a un precio parecido, o queda sin producto en la categoría Bebidas

#### Scenario: Sin candidato que coincida
- **GIVEN** una línea "ART VARIOS 1" sin código
- **WHEN** la API vincula el ticket
- **THEN** la línea queda sin producto y en la categoría "Otros"

### Requirement: Anotar un monto a mano
El usuario SHALL poder cargar un gasto con súper, fecha y monto, sin foto. Ese gasto SHALL contar en los totales por mes y por súper, y en la categoría "Sin detalle".

#### Scenario: Gasto anotado
- **WHEN** el usuario anota $ 25.000 en Carrefour el 20/11/2026
- **THEN** noviembre suma $ 25.000 más, Carrefour también, y la categoría "Sin detalle" muestra ese monto

### Requirement: Un ticket no se carga dos veces
La página SHALL reconocer un ticket ya cargado por su cadena, número de comprobante, fecha y total. Si coincide, SHALL avisar y no SHALL guardarlo de nuevo salvo que el usuario lo confirme.

#### Scenario: Misma foto dos veces
- **GIVEN** el usuario ya guardó el ticket 13945-00148992 de Jumbo del 09/01/2025
- **WHEN** vuelve a mandar una foto del mismo ticket
- **THEN** la página dice que ese ticket ya está cargado y no lo duplica

### Requirement: Los gastos se guardan en el teléfono
Los gastos SHALL guardarse solo en el navegador del teléfono, sin cuenta y sin mandarlos al servidor. Si el navegador no permite guardar, la página SHALL seguir funcionando en esa visita y decir que los gastos no van a quedar guardados.

#### Scenario: Volver otro día
- **GIVEN** el usuario guardó 3 tickets
- **WHEN** vuelve a abrir `/gastos` al día siguiente en el mismo teléfono
- **THEN** ve sus 3 tickets

#### Scenario: Navegador sin almacenamiento
- **GIVEN** el navegador no deja guardar datos
- **WHEN** el usuario carga un ticket
- **THEN** lo ve en esa visita y un aviso dice que no va a quedar guardado

### Requirement: Resumen de gastos
La página SHALL mostrar:
- el gasto del mes elegido y su comparación con el mes anterior;
- el gasto por súper y por rubro;
- la lista de tickets del mes.

El usuario SHALL poder cambiar de mes.

#### Scenario: Mes con tickets
- **GIVEN** en noviembre hay 4 tickets por $ 180.000, $ 120.000 en Coto y $ 60.000 en Día, y en octubre se gastaron $ 150.000
- **WHEN** el usuario mira noviembre
- **THEN** ve $ 180.000, un 20 % más que octubre, Coto $ 120.000 y Día $ 60.000, y los rubros de esos tickets

### Requirement: Ahorro en promos
La página SHALL sumar los descuentos impresos en los tickets del mes y mostrarlos como ahorro en promos. Un gasto anotado a mano SHALL NOT sumar ahorro.

#### Scenario: Descuentos del mes
- **GIVEN** dos tickets de noviembre con descuentos de $ 69,20 y $ 1.500
- **WHEN** el usuario mira noviembre
- **THEN** ve "Ahorraste $ 1.569 en promos"

### Requirement: Cuánto hubieras pagado en la cadena más barata
Para cada ticket, la página SHALL comparar sus productos vinculados contra el precio de lista de las cadenas de la zona del usuario y decir cuánto salían en la más barata. SHALL decir que es a precio de lista y sin promos, y SHALL NOT mostrarlo si los productos vinculados cubren menos del mínimo del importe del ticket.

#### Scenario: Ticket bien vinculado
- **GIVEN** un ticket de Coto de $ 40.000 con productos vinculados por $ 36.000 y Día cerca de la zona cobra esos productos $ 31.000 a precio de lista
- **WHEN** el usuario mira el ticket
- **THEN** ve que en Día esos productos salían $ 31.000 a precio de lista, sin promos

#### Scenario: Pocos productos vinculados
- **GIVEN** un ticket de $ 40.000 en el que solo se vincularon productos por $ 8.000
- **WHEN** el usuario mira el ticket
- **THEN** no ve la comparación y ve que no se reconocieron suficientes productos para compararlo

### Requirement: Bajar a Excel
La página SHALL ofrecer "Bajar a Excel", que descarga un archivo .xlsx con una hoja de gastos (fecha, súper, total, ahorro en promos, origen foto o a mano) y una hoja de líneas (fecha, súper, descripción, producto vinculado, categoría, cantidad, precio e importe).

#### Scenario: Descargar
- **GIVEN** el usuario tiene 10 gastos con 120 líneas
- **WHEN** toca "Bajar a Excel"
- **THEN** descarga un .xlsx con 10 filas en la hoja de gastos y 120 en la de líneas, con montos como números

### Requirement: Borrar gastos
El usuario SHALL poder borrar un gasto y borrar todos sus gastos. Borrar todos SHALL pedir confirmación.

#### Scenario: Borrar todo
- **WHEN** el usuario toca "Borrar todos mis gastos" y confirma
- **THEN** la página queda como en la primera visita, con el aviso ya aceptado

### Requirement: Mis gastos no consulta BigQuery
Leer un ticket, vincularlo y comparar precios SHALL resolverse con los datos que la API ya tiene en memoria. Ningún pedido de Mis gastos SHALL disparar una consulta a BigQuery.

#### Scenario: Leer un ticket
- **WHEN** la API lee y vincula un ticket
- **THEN** no se ejecuta ninguna consulta a BigQuery

### Requirement: Tu mes en la cadena más barata de tu zona
Con zona, el resumen del mes SHALL decir cuánto hubieran salido los productos vinculados de los tickets del mes en la sucursal cerca de una sola cadena que los deja más baratos, contra lo que figura en los tickets para esos mismos productos antes de descuentos. Si esa cadena no tiene todos, SHALL decir cuántos de los productos del mes compara. SHALL decir que es a precio de lista y sin promos.

#### Scenario: Noviembre en Día
- **GIVEN** la zona es Caballito y los tickets de noviembre tienen productos vinculados por $ 180.000 antes de descuentos
- **AND** Día cerca cobra esos productos $ 162.000
- **WHEN** el usuario mira noviembre
- **THEN** lee que en Día esos productos salían $ 162.000, $ 18.000 menos, a precio de lista y sin promos

#### Scenario: Ya compró en la más barata
- **GIVEN** todos los tickets del mes son de Día y Día es la más barata para esos productos
- **WHEN** el usuario mira el mes
- **THEN** lee que ya compró en la más barata de su zona, sin una diferencia negativa

### Requirement: Cuánto ahorrabas mezclando dos cadenas
Con zona, el resumen del mes SHALL decir cuánto salían esos mismos productos repartidos entre las dos cadenas con sucursal cerca que dejan el total más bajo, qué llevar de cada una y cuánto menos que en una sola. Si mezclar no baja el total, SHALL NOT mostrarse.

#### Scenario: Día y Coto
- **GIVEN** los productos del mes salen $ 162.000 en Día y $ 151.000 repartidos entre Día y Coto
- **WHEN** el usuario mira el mes
- **THEN** lee que mezclando Día y Coto salían $ 151.000, $ 11.000 menos que solo en Día, y puede ver qué llevar de cada una

#### Scenario: Mezclar no conviene
- **GIVEN** repartir entre dos cadenas no baja el total de la más barata
- **WHEN** el usuario mira el mes
- **THEN** no ve la línea de mezclar dos

### Requirement: El resumen del mes avisa cuando no alcanza
El resumen del mes SHALL NOT compararse si los productos vinculados cubren menos del mínimo del importe de los tickets del mes, el mismo mínimo que la comparación de cada ticket. Los gastos anotados a mano SHALL NOT entrar en la cuenta. Con más productos que el tope de una lista, SHALL usar los de mayor importe y decir cuántos quedaron afuera. Sin zona, SHALL invitar a elegirla.

#### Scenario: Mes con poco vinculado
- **GIVEN** los tickets del mes suman $ 200.000 y sus productos vinculados $ 40.000
- **WHEN** el usuario mira el mes
- **THEN** no ve la comparación y lee que no se reconocieron suficientes productos del mes para compararlo

#### Scenario: Mes con solo gastos a mano
- **GIVEN** el mes tiene solo gastos anotados a mano
- **WHEN** el usuario mira el mes
- **THEN** no ve la comparación del mes

#### Scenario: Mes sin zona
- **GIVEN** el usuario no eligió zona y tiene tickets en el mes
- **WHEN** mira el mes
- **THEN** lee que eligiendo su zona le dice en qué súper le salía más barato el mes

### Requirement: El resumen del mes no consulta BigQuery
Calcular el resumen del mes SHALL resolverse con los datos que la API ya tiene en memoria, sin una consulta a BigQuery por pedido, y los tickets SHALL seguir sin guardarse en el servidor.

#### Scenario: Calcular el mes
- **GIVEN** un usuario con 12 tickets en el mes
- **WHEN** abre Mis gastos
- **THEN** el sitio pide la cuenta con la lista de productos y cantidades del mes, no ejecuta ninguna consulta nueva en BigQuery y no guarda nada en el servidor

### Requirement: Mes de ejemplo con cero gastos
Con cero gastos guardados y sin haber descartado el ejemplo, Mis gastos SHALL mostrar un mes de ejemplo de 7 tickets en varias cadenas y categorías, armados con productos y precios reales de los básicos, con al menos dos líneas de promo, y SHALL mostrar con ellos lo mismo que con tickets reales: total del mes, por súper, por categoría, ahorro en promos y lo que hubiera costado en el súper más barato de la zona.

#### Scenario: Primera visita a Mis gastos
- **WHEN** alguien abre Mis gastos sin gastos guardados
- **THEN** ve el resumen de un mes de ejemplo con el ahorro en promos y lo que hubiera pagado en el súper más barato

### Requirement: Cartel del ejemplo
Con el ejemplo a la vista, un cartel SHALL decir "Así se ve con tus tickets. Es un ejemplo." con el botón "Borrar el ejemplo y empezar", y las formas de cargar un ticket SHALL seguir a la vista.

#### Scenario: Borrar el ejemplo
- **WHEN** el usuario toca "Borrar el ejemplo y empezar"
- **THEN** ve la página vacía con las formas de cargar un ticket, y el ejemplo no vuelve

### Requirement: El ejemplo no es un gasto
Los gastos de ejemplo SHALL vivir solo en memoria: no se guardan en el teléfono ni entran en el presupuesto, el Excel, la compra habitual, la racha, el informe del mes ni las señales anónimas. Al guardar el primer gasto real, el ejemplo SHALL desaparecer y la página SHALL mostrar solo los gastos reales.

#### Scenario: Primer gasto real
- **WHEN** con el ejemplo a la vista el usuario anota un monto a mano
- **THEN** el ejemplo desaparece y el mes muestra solo ese gasto

### Requirement: Resumen del mes como app de gastos
Mis gastos SHALL mostrar el mes elegido con:
- los meses en pastillas;
- el panel del mes (ver "Panel del mes"), con el total, la variación contra el mes anterior y la cantidad de compras;
- debajo, en este orden: "Te tienen que devolver", "En qué gastaste" con el selector Rubros · Productos · Súper, "Lo que ahorraste", "Lo que más compraste", "Tu inflación" y los movimientos.

Un bloque sin datos SHALL plegarse en una línea con la acción que lo llena y pasar después de los movimientos. Semana a semana y las acciones (Excel, compartir y borrar) SHALL quedar plegados al final.

#### Scenario: Un mes con tickets
- **WHEN** el usuario abre Mis gastos con 3 compras en noviembre por $90.000
- **THEN** ve el panel con $90.000 y 3 compras, después "En qué gastaste" con la vista por rubros elegida, "Lo que ahorraste" y los movimientos

#### Scenario: Usuario nuevo con un solo gasto
- **GIVEN** el usuario anotó un monto a mano, sin productos ni medio de pago
- **WHEN** abre Mis gastos
- **THEN** ve el panel y los movimientos completos, y los bloques sin datos como líneas plegadas debajo de los movimientos

#### Scenario: Lo secundario plegado
- **WHEN** el usuario baja hasta el final de Mis gastos
- **THEN** ve "Semana a semana" y las acciones cerrados, y cada uno se abre con un toque

### Requirement: Gasto por día
El gasto por día SHALL dividir el total del mes por los días transcurridos: hasta hoy si es el mes en curso, o todos los días del mes si ya terminó.

#### Scenario: Mes en curso
- **WHEN** hoy es 26 de noviembre y el mes suma $52.000
- **THEN** el gasto por día es $2.000

### Requirement: Movimientos por día
Los tickets del mes SHALL listarse agrupados por fecha, del más nuevo al más viejo, con un encabezado por día: "Hoy · 26 nov" para hoy, y el día de la semana y la fecha para el resto. Cada uno SHALL mostrar la cadena, la cantidad de productos o "a mano", el total y el ahorro en promos si lo hubo. Si la comparación con la cadena más barata de la zona se puede mostrar, el movimiento SHALL decir también cuánto menos salía ahí.

#### Scenario: Dos tickets el mismo día
- **WHEN** hay dos tickets del 20 de noviembre
- **THEN** aparecen juntos bajo un solo encabezado "Viernes 20 nov"

#### Scenario: Un ticket que salía menos en otra cadena
- **GIVEN** un ticket de Carrefour de $ 16.022 cuyos productos salían $ 14.882 en Día, de la zona, a precio de lista
- **WHEN** el usuario mira los movimientos
- **THEN** el ticket muestra $ 16.022 y "en Día: −$ 1.140"

### Requirement: Aviso del ejemplo con su origen
Con el mes de ejemplo, el aviso SHALL decir cuántos tickets y qué total lo forman, y que la página va a mostrar los tickets que se carguen.

#### Scenario: Mes de ejemplo
- **WHEN** se ve el ejemplo de 7 tickets por $158.473
- **THEN** el aviso dice "7 tickets por $ 158.473" y que cuando cargues tus tickets la página va a mostrar tus compras

### Requirement: Tu compra habitual
La compra habitual SHALL ser los productos vinculados que aparecen en al menos dos tickets de los últimos 90 días, hasta 30, ordenados por cuántas veces aparecen, con la cantidad típica de cada uno. Con menos de 3 productos así, las secciones que la usan SHALL NOT mostrarse.

#### Scenario: Pocos tickets
- **GIVEN** el usuario cargó un solo ticket
- **WHEN** abre Mis gastos
- **THEN** no ve las secciones de compra habitual

### Requirement: Lo que comprás seguido está en promo cerca
Con zona y compra habitual, Mis gastos SHALL decir cuántos productos de la compra habitual están en promo cerca y mostrar cada uno con su promo más barata, con los mismos datos que los avisos de oferta. Sin ninguno en promo, SHALL NOT mostrar un bloque vacío. Sin zona, SHALL invitar a elegirla.

#### Scenario: Dos productos en promo
- **GIVEN** la zona es Caballito y la compra habitual tiene yerba y aceite, los dos en promo cerca
- **WHEN** el usuario abre Mis gastos
- **THEN** lee "2 cosas que comprás seguido están en promo cerca" con las dos promos

### Requirement: Dónde te conviene la próxima compra
Con zona y compra habitual, Mis gastos SHALL decir en qué súper de la zona sale más barata la compra habitual y cuánto, y cuánto sale mezclando dos si baja el total, a precio de lista y sin promos.

#### Scenario: La próxima compra
- **GIVEN** la compra habitual sale $ 42.000 en Día y $ 39.500 mezclando Día y Coto
- **WHEN** el usuario abre Mis gastos
- **THEN** lee que su compra habitual sale menos en Día, $ 42.000, y que mezclando Día y Coto sale $ 39.500

### Requirement: Presupuesto del mes
El usuario SHALL poder poner un presupuesto mensual, cambiarlo y sacarlo. Con presupuesto, el resumen del mes SHALL mostrar cuánto lleva gastado, cuánto le queda y una barra de avance; desde el 80 % SHALL avisarlo, y al pasarlo SHALL decir por cuánto. El presupuesto SHALL guardarse solo en el teléfono.

#### Scenario: Cerca del tope
- **GIVEN** el presupuesto es $ 300.000 y en el mes lleva $ 255.000
- **WHEN** abre Mis gastos
- **THEN** ve que lleva el 85 %, que le quedan $ 45.000 y un aviso de que está cerca del tope

#### Scenario: Pasado
- **GIVEN** el presupuesto es $ 300.000 y lleva $ 320.000
- **WHEN** abre Mis gastos
- **THEN** ve que se pasó por $ 20.000

### Requirement: Informe del mes para compartir
El resumen del mes SHALL tener "Compartir", que arma un texto corto con el mes, el total, la comparación con el mes anterior, la categoría con más gasto y el ahorro en promos, sin tickets, sin súper ni sucursales.

#### Scenario: Compartir noviembre
- **GIVEN** en noviembre gastó $ 180.000, 10 % menos que en octubre, más en Almacén, y ahorró $ 6.000 en promos
- **WHEN** toca "Compartir"
- **THEN** el texto dice el mes, $ 180.000, 10 % menos que el mes anterior, Almacén y $ 6.000 de ahorro en promos

### Requirement: Gastos por rubro
La vista Rubros SHALL agrupar lo gastado por el rubro de cada producto (Almacén, Lácteos, Bebidas, Carnes, Higiene, Limpieza y los demás de la taxonomía del sitio), no por las categorías de SEPA. SHALL mostrar cada rubro como una barra con su ícono y su total, los 7 con más gasto y el resto en "Otros". El rubro de cada categoría SHALL salir de la misma taxonomía que usa el resto del sitio. Una línea sin categoría conocida va a "Otros"; un gasto a mano, a "Sin detalle".

#### Scenario: El mes de ejemplo
- **WHEN** el usuario ve la vista Rubros del mes de ejemplo
- **THEN** ve a lo sumo 8 barras, y "Otros" no es la más larga

#### Scenario: Un gasto a mano
- **GIVEN** el mes tiene un ticket con productos y un monto anotado a mano por $ 20.000
- **WHEN** el usuario ve la vista Rubros
- **THEN** los $ 20.000 aparecen como "Sin detalle", aparte de los rubros

### Requirement: Productos de un rubro
Tocar un rubro SHALL mostrar debajo sus productos del mes, de mayor a menor gasto, con la cantidad comprada y el total. SHALL mostrar los primeros 5 y un "+ N productos más" que despliega el resto. Se SHALL ver un rubro abierto por vez.

#### Scenario: Abrir Almacén
- **GIVEN** en noviembre Almacén suma $ 48.835 en 13 productos, el primero Yerba Playadito 1 kg ×3 por $ 15.624
- **WHEN** el usuario toca Almacén
- **THEN** ve "Almacén · $ 48.835", la yerba primero con ×3 y $ 15.624, cuatro productos más y "+ 8 productos más"

### Requirement: Vista por productos y por súper
La vista Productos SHALL listar los productos del mes de mayor a menor gasto, con cantidad, cadena y total, los primeros 5 con la opción de ver todos. La vista Súper SHALL mostrar cada cadena con su gasto, cantidad de compras y porcentaje del mes. Las líneas con el mismo producto de SEPA SHALL sumarse como un solo producto. Las no vinculadas SHALL sumarse por su descripción.

#### Scenario: La yerba en tres tickets
- **GIVEN** la misma yerba aparece en 3 tickets del mes
- **WHEN** el usuario elige la vista Productos
- **THEN** la yerba aparece una sola vez con ×3 y el total de los tres

### Requirement: Tu inflación
Con al menos 3 productos vinculados comprados en el mes elegido y en el anterior, Mis gastos SHALL mostrar "Tu inflación": cuánto cambió el precio pagado por esos productos, ponderado por lo gastado este mes, y el producto que más subió y el que más bajó. Al lado SHALL mostrar la variación del súper en general que publica Inflación para ese mes. SHALL calcularse solo en el teléfono.

#### Scenario: Tres productos en común
- **GIVEN** en octubre y noviembre el usuario compró yerba, leche y café, y por esos productos pagó 1,8 % más en noviembre
- **WHEN** abre Mis gastos en noviembre
- **THEN** ve "Tu inflación +1,8 %" al lado de la del súper en general, con el producto que más le subió y el que más le bajó

#### Scenario: Primer mes
- **GIVEN** el usuario cargó tickets solo en noviembre
- **WHEN** abre Mis gastos
- **THEN** lee que con tickets de dos meses va a ver su inflación

### Requirement: Tu inflación sin datos suficientes
Con menos de 3 productos vinculados en común entre los dos meses, "Tu inflación" SHALL decir que todavía no alcanza para calcularla, sin mostrar un porcentaje.

#### Scenario: Dos productos en común
- **GIVEN** en octubre y noviembre solo se repiten la yerba y la leche
- **WHEN** el usuario abre Mis gastos en noviembre
- **THEN** lee que todavía no alcanza para calcular su inflación, sin un porcentaje

### Requirement: Lo que ahorraste en el mes
Mis gastos SHALL mostrar cuánto ahorró el usuario en el mes, partido en promos de góndola (los descuentos de los tickets), promos de su banco o billetera (lo guardado con cada gasto) y la diferencia con la cadena más cara de la zona (lo guardado con cada ticket). SHALL decir también cuánto más podía ahorrar: la diferencia entre lo pagado y la cadena más barata de la zona con la mejor promo de ese día que el usuario puede usar, cuando se puede calcular.

#### Scenario: Un mes con promos de los dos tipos
- **GIVEN** en noviembre los tickets traen $ 2.994 de descuentos y dos gastos guardan $ 4.310 de promos bancarias, sin comparaciones guardadas
- **WHEN** el usuario abre noviembre
- **THEN** ve "Lo que ahorraste: $ 7.304", con $ 2.994 de promos de góndola y $ 4.310 de tu banco o billetera

#### Scenario: Con diferencia de zona
- **GIVEN** además un ticket guarda $ 3.500 de diferencia con la cadena más cara
- **WHEN** el usuario abre noviembre
- **THEN** ve $ 10.804, con $ 3.500 en su propio renglón

#### Scenario: Sin promos bancarias marcadas
- **GIVEN** ningún gasto del mes dice con qué se pagó
- **WHEN** el usuario abre el mes
- **THEN** no ve un importe de banco y ve una invitación a marcar con qué paga

### Requirement: Con qué pagaste
Al cargar un gasto, el usuario SHALL poder elegir, si quiere, con qué banco o billetera pagó, entre sus tarjetas marcadas. Si ese día había una promo de esa entidad en esa cadena, SHALL calcularse y guardarse con el gasto el ahorro del banco, con el tope restante de ese período aplicado (los gastos anteriores del mismo período que usaron la misma promo ya consumieron parte del tope). Con el ahorro SHALL guardarse qué promo se usó, su tipo y, si es reintegro, la fecha esperada de acreditación. Al editar o borrar un gasto, el tope de su período SHALL volver a calcularse para los gastos posteriores de ese período. Los gastos guardados antes de este cambio SHALL seguir valiendo, sin esos datos.

#### Scenario: Pagó con la Cuenta Digital un viernes
- **GIVEN** el usuario carga un gasto de $ 15.902 en Carrefour un viernes y elige Cuenta Digital
- **WHEN** lo guarda
- **THEN** el gasto queda con $ 2.385 de ahorro del banco (15 %) y el movimiento lo muestra

#### Scenario: Segunda compra de la semana con tope semanal
- **GIVEN** una promo de 20 % con tope de $ 10.000 por semana y un gasto del lunes que guardó $ 8.000 de ahorro con esa promo
- **WHEN** el jueves el usuario guarda otro gasto de $ 30.000 pagado con la misma entidad en la misma cadena
- **THEN** el gasto del jueves queda con $ 2.000 de ahorro, no $ 6.000

#### Scenario: Borrar el gasto que usó el tope
- **GIVEN** los dos gastos del escenario anterior
- **WHEN** el usuario borra el del lunes
- **THEN** el del jueves pasa a $ 6.000 de ahorro

### Requirement: Lo que más compraste
Mis gastos SHALL mostrar los productos del mes con más gasto, con su foto, la cantidad, las cadenas y el total, los primeros 4 a la vista.

#### Scenario: La yerba que se repite
- **GIVEN** la misma yerba aparece en 3 tickets del mes
- **WHEN** el usuario abre Mis gastos
- **THEN** la ve en "Lo que más compraste" con su foto, ×3 y el total

### Requirement: Confirmar una compra online
Si hay una compra pendiente de hasta 3 días, Mi compra y Mis gastos SHALL mostrar "¿Hiciste la compra en {súper}?" con el total estimado. Con "Sí" SHALL dejar corregir el total y la fecha, elegir con qué se pagó y guardar el gasto. Con "No la hice" SHALL descartar la compra pendiente. Pasados 3 días, la compra pendiente SHALL descartarse sola, sin preguntar.

#### Scenario: Confirmar la compra
- **GIVEN** el usuario llevó su compra a Día hace un rato, con un total estimado de $ 54.984
- **WHEN** vuelve a Mi compra, toca "Sí", corrige el total a $ 53.700 y elige que pagó con Mercado Pago
- **THEN** Mis gastos tiene un gasto de $ 53.700 en Día, de hoy, con sus 11 productos y el ahorro del banco si correspondía, y la pregunta desaparece

#### Scenario: No la hizo
- **WHEN** el usuario toca "No la hice"
- **THEN** la pregunta desaparece y no se guarda ningún gasto

#### Scenario: Se olvida sola
- **GIVEN** el usuario llevó su compra a Carrefour hace 4 días y no contestó
- **WHEN** abre Mis gastos
- **THEN** no ve la pregunta

### Requirement: Una compra online es un gasto con productos
Un gasto confirmado desde una compra online SHALL guardarse con origen "online" y una línea por producto, vinculada a SEPA por su código. SHALL contar como un ticket leído para lo que más compraste, la compra habitual y la comparación con la cadena más barata. En los movimientos y en el Excel SHALL decir "Compra online".

#### Scenario: Lo que más compraste
- **GIVEN** el usuario confirmó una compra online en Día con yerba Amanda
- **WHEN** mira "Lo que más compraste" en Mis gastos
- **THEN** la yerba Amanda cuenta en ese mes

#### Scenario: El Excel
- **WHEN** el usuario baja el Excel del mes
- **THEN** ese gasto dice "Compra online" donde los otros dicen "Foto del ticket" o "Anotado a mano"

### Requirement: Tus gastos especiales
Con el servicio de gastos especiales prendido, Mis gastos SHALL mostrar "Gastos especiales" con un botón que abre la pantalla para crear uno, y la lista de los que se crearon o abrieron en este teléfono, cada uno con su nombre, si está terminado y el acceso para abrirlo. SHALL poder sacarse uno de la lista del teléfono sin borrarlo para los demás. Ninguno SHALL sumar al total del mes.

#### Scenario: Volver al viaje
- **GIVEN** Rodrigo creó "Bariloche 2027" en su teléfono
- **WHEN** abre Mis gastos
- **THEN** ve "Bariloche 2027" en "Gastos especiales" y tocarlo abre el gasto especial

#### Scenario: Sacarlo de la lista
- **WHEN** Rodrigo saca "Bariloche 2027" de su lista
- **THEN** ya no aparece en su teléfono, y Sofía lo sigue viendo con su link

### Requirement: Reintegros que te tienen que devolver
Mis gastos SHALL mostrar, en el mes elegido, los gastos con reintegro bancario: la compra (súper y fecha), el monto a devolver, la entidad y para cuándo se espera. El usuario SHALL poder marcar cada uno como "ya me llegó" o "no me llegó"; la marca SHALL guardarse con el gasto y viajar con él si tiene cuenta. Un reintegro sin marcar que pasó el máximo de su plazo SHALL señalarse como "¿te llegó? Si no, reclamalo", con la fuente de la promo para reclamar. SHALL mostrar el total pendiente del mes. Los descuentos en caja SHALL no aparecer: ya se cobraron.

#### Scenario: Dos reintegros, uno vencido
- **GIVEN** el 03-11 un gasto en Día con $ 4.000 de reintegro de MODO (plazo 10 a 30 días) y el 28-11 uno en Carrefour con $ 2.500 de Cuenta DNI, ninguno marcado, y hoy es 07-12
- **WHEN** el usuario abre noviembre en Mis gastos
- **THEN** ve "Te tienen que devolver $ 6.500"; el de Carrefour dice "Llega entre el 8/12 y el 28/12" y el de Día dice "Debería haber llegado el 3/12: ¿te llegó? Si no, reclamalo"

#### Scenario: Marcar que llegó
- **WHEN** el usuario toca "ya me llegó" en el reintegro de Día
- **THEN** sale del pendiente, el total baja a $ 2.500 y el gasto queda marcado

#### Scenario: Sin reintegros en el mes
- **GIVEN** ningún gasto del mes tiene reintegro
- **WHEN** el usuario abre el mes
- **THEN** la tarjeta no aparece

### Requirement: Panel del mes
Mis gastos SHALL abrir con el panel principal del mes. La cifra grande es el total gastado. Los indicadores son:
- el presupuesto, como un anillo con el porcentaje usado (solo si hay presupuesto);
- lo que ahorraste, con las mismas partes que "Lo que ahorraste en el mes";
- lo que te tienen que devolver;
- la cantidad de compras.

Un indicador sin dato SHALL no ocupar lugar.

#### Scenario: Con presupuesto y reintegros pendientes
- **GIVEN** un presupuesto de $ 400.000, $ 260.000 gastados y $ 12.000 de reintegros pendientes
- **WHEN** el usuario abre Mis gastos
- **THEN** el panel muestra $ 260.000, un anillo del 65 % y "Te tienen que devolver $ 12.000"

#### Scenario: Sin presupuesto
- **GIVEN** el usuario no cargó presupuesto
- **WHEN** abre Mis gastos
- **THEN** el anillo no aparece y los demás indicadores ocupan su lugar

### Requirement: Barras de rubro animadas
Las barras de la vista Rubros SHALL crecer desde cero al entrar en pantalla y mostrar el monto y el porcentaje de cada rubro. Tocar "Otros" SHALL desplegar los rubros que agrupa. Se mantiene la regla de "Gastos por rubro": los 7 rubros con más gasto y el resto en "Otros".

#### Scenario: Tocar Otros
- **GIVEN** un mes con 11 rubros
- **WHEN** el usuario toca "Otros"
- **THEN** se despliegan los 4 rubros que agrupa, cada uno con su monto

### Requirement: Ticket leído
Al guardar un gasto desde la foto de un ticket, Mis gastos SHALL mostrar una animación de "ticket leído" de 2 segundos como máximo, sea cual sea la cantidad de líneas: las líneas aparecen una a una y cada producto vinculado con SEPA lleva una marca y su foto si la hay. Un toque SHALL saltearla. Después SHALL quedar el resultado del ticket (capability `ahorro-por-ticket`), con cuántos productos se reconocieron. Con "Reducir movimiento" SHALL mostrarse directamente el resultado.

#### Scenario: Ticket con 20 líneas, 15 vinculadas
- **GIVEN** un ticket leído con 20 líneas, 15 vinculadas por código o por candidato
- **WHEN** el usuario confirma y guarda
- **THEN** ve las líneas aparecer, las vinculadas con su marca, y termina en el resultado con "15 de 20 productos reconocidos"

#### Scenario: Ticket largo
- **GIVEN** un ticket de 60 líneas
- **WHEN** el usuario confirma y guarda
- **THEN** a los 2 segundos ya está en el resultado

#### Scenario: Saltear
- **WHEN** el usuario toca la animación
- **THEN** pasa directo al resultado

### Requirement: Del panel del mes a Tu mes
El panel del mes de Mis gastos SHALL tener el enlace "Ver tu mes", que abre `/mes`. Debajo del panel, Mis gastos SHALL mostrar el cartel de socios fundadores, que también lleva a Tu mes. Mis gastos SHALL seguir mostrando lo que ya pasó (en qué gastaste y movimientos), y Tu mes, lo que viene.

#### Scenario: Desde Mis gastos
- **WHEN** la persona toca "Ver tu mes" en el panel
- **THEN** se abre Tu mes con el mismo total gastado que muestra el panel

### Requirement: Ticket de otro comercio
La foto de un ticket SHALL servir para cualquier comercio, sin que el usuario elija antes el tipo. La API SHALL decir si es de un supermercado o de otro comercio. Para otro comercio SHALL devolver el tipo de comercio, el nombre, la fecha, el total y el comprobante si lo hay, sin líneas ni vínculo con SEPA. Un ticket de supermercado SHALL seguir como hasta ahora.

#### Scenario: Ticket de carnicería
- **GIVEN** la foto de un ticket de "Carnicería Don Pepe" del 12/12/2026 por $ 18.400 con 4 cortes
- **WHEN** el usuario la manda
- **THEN** la página muestra "Carnicería Don Pepe", $ 18.400, el 12/12/2026 y el rubro Carnicería, sin lista de productos

#### Scenario: Ticket de súper
- **GIVEN** la foto de un ticket de Coto
- **WHEN** el usuario la manda
- **THEN** ve la revisión de siempre, con las líneas y sus productos vinculados

### Requirement: Papel escrito a mano y comprobante de pago
El lector SHALL aceptar como gasto de otro comercio un papel escrito a mano con un total y la captura de un comprobante de pago (Mercado Pago, transferencia o QR). De una captura SHALL tomar a quién se le pagó como nombre del comercio, la fecha y el monto. La respuesta SHALL NOT incluir el nombre, el CVU, el CBU, el alias ni el número de cuenta de quien paga.

#### Scenario: Pago con QR en la verdulería
- **GIVEN** la captura de un pago de Mercado Pago por $ 9.300 a "Verdulería El Tano", con el nombre y el CVU de quien paga
- **WHEN** el usuario la manda
- **THEN** la página propone un gasto de $ 9.300 en "Verdulería El Tano", rubro Verdulería, y la respuesta de la API no trae el nombre ni el CVU de quien pagó

#### Scenario: Nota a mano
- **GIVEN** la foto de un papel que dice "papa 2 kg, tomate 1 kg — total 6.500"
- **WHEN** el usuario la manda
- **THEN** la página propone un gasto de $ 6.500 con la fecha de hoy y pide el nombre del comercio si no está escrito

### Requirement: Confirmar un gasto de otro comercio
Un ticket de otro comercio SHALL mostrarse en una tarjeta corta con el comercio, el total, la fecha y el rubro ya elegido, y un botón "Guardar". El usuario SHALL poder cambiar el rubro, el monto, la fecha y el nombre antes de guardar. Nada SHALL guardarse sin que lo confirme. El gasto guardado SHALL tener el rubro elegido, el nombre del comercio como detalle, origen "foto" y ninguna línea.

Un gasto guardado de otro comercio SHALL poder editarse como uno anotado a mano: monto, rubro, detalle, fecha y quién pagó. Si pasa a ser del súper, SHALL quedar como anotado a mano.

#### Scenario: Corregir un gasto guardado
- **GIVEN** un gasto de $ 12.000 cargado con la foto de una farmacia
- **WHEN** el usuario lo abre, toca "Editar este gasto" y pone $ 12.500
- **THEN** el mismo gasto queda en $ 12.500, sin duplicarse

#### Scenario: Guardar con un toque
- **GIVEN** un ticket de farmacia leído por $ 12.000
- **WHEN** el usuario toca "Guardar" sin cambiar nada
- **THEN** queda un gasto de $ 12.000 en Salud con el nombre de la farmacia, y el mes suma $ 12.000

### Requirement: Rubro propuesto para un comercio
El rubro de un ticket de otro comercio SHALL proponerse así, en este orden: el rubro del último gasto guardado con el mismo nombre de comercio; si no hay, el rubro que corresponde al tipo de comercio, si la lista del usuario lo tiene; si no hay ninguno, la tarjeta SHALL pedir que se elija uno, sin "Otros gastos" preseleccionado. El mapa entre tipo de comercio y rubro SHALL vivir en un solo lugar.

#### Scenario: El mismo comercio otra vez
- **GIVEN** el usuario guardó un gasto de "Kiosco Lalo" en el rubro "Kiosco" que creó él
- **WHEN** manda otro ticket de "Kiosco Lalo"
- **THEN** la tarjeta propone el rubro "Kiosco"

#### Scenario: Tipo sin rubro
- **GIVEN** un ticket de un kiosco que nunca se cargó y una lista de rubros sin "Kiosco"
- **WHEN** la página muestra la tarjeta
- **THEN** pide elegir el rubro y ofrece "+ Rubro nuevo" con el nombre "Kiosco" ya escrito

### Requirement: Crear un rubro al cargar un ticket
Desde la tarjeta de un ticket de otro comercio el usuario SHALL poder crear un rubro nuevo, con nombre e ícono, sin salir de la carga. Las reglas de nombre y de cantidad máxima SHALL ser las de "Tus rubros". Si el tipo de comercio es carnicería o verdulería y el usuario había sacado ese rubro, la tarjeta SHALL ofrecer volver a agregarlo con un toque.

#### Scenario: Rubro nuevo en el momento
- **GIVEN** un ticket de un kiosco y ningún rubro que encaje
- **WHEN** el usuario toca "+ Rubro nuevo", deja "Kiosco", elige ☕ y guarda
- **THEN** "Kiosco" aparece en Tus rubros y el gasto queda en ese rubro

#### Scenario: Lista con 20 rubros
- **GIVEN** el usuario ya tiene 20 rubros
- **WHEN** abre "+ Rubro nuevo" en la tarjeta
- **THEN** la página dice que llegó al máximo y deja elegir uno de los que tiene

### Requirement: Carnicería y verdulería por defecto
La lista de rubros que no son del súper SHALL traer por defecto "Carnicería" 🥩 y "Verdulería" 🥬. Un usuario con una lista ya guardada SHALL recibirlos la primera vez que carga un ticket de ese tipo, como en "Crear un rubro al cargar un ticket", sin que la página cambie su lista por su cuenta.

#### Scenario: Usuario nuevo
- **GIVEN** un teléfono sin lista de rubros guardada
- **WHEN** el usuario abre Tus rubros
- **THEN** ve Carnicería y Verdulería entre los rubros

### Requirement: Un ticket de comercio no se carga dos veces
La página SHALL reconocer un ticket de otro comercio ya cargado por su comprobante, si lo tiene, o por el nombre del comercio, la fecha y el total. Si coincide, SHALL avisar y no SHALL guardarlo de nuevo salvo que el usuario lo confirme.

#### Scenario: Misma captura dos veces
- **GIVEN** el usuario guardó el pago de $ 9.300 a "Verdulería El Tano" del 13/12/2026
- **WHEN** vuelve a mandar la misma captura
- **THEN** la página dice que ese gasto ya está cargado y no lo duplica

### Requirement: Carnicería y verdulería en los rubros de producto
En la vista Rubros, los gastos del rubro Carnicería SHALL sumar en "Carnes" y los del rubro Verdulería en "Verdulería y frutas", no en una fila aparte. Al abrir ese rubro, cada uno SHALL aparecer como un renglón con el nombre del comercio.

#### Scenario: Carne del súper y de la carnicería
- **GIVEN** el mes tiene $ 15.000 de carne en un ticket de Coto y un gasto de $ 18.400 en "Carnicería Don Pepe", rubro Carnicería
- **WHEN** el usuario ve la vista Rubros y toca "Carnes"
- **THEN** la barra "Carnes" muestra $ 33.400, y adentro aparecen los productos de Coto y el renglón "Carnicería Don Pepe · $ 18.400"

### Requirement: El ticket también carga tus comidas
Después de guardar un ticket, la página SHALL decir, dentro del resultado del ticket, cuántos de sus productos quedaron listos para anotar en Fitness (los vinculados a SEPA con tabla válida) y ofrecer ir a anotarlos. Si ninguno quedó listo, NO SHALL decir nada de Fitness.

#### Scenario: Ticket con comida
- **GIVEN** el ticket guardado tiene 14 renglones y 9 están vinculados a productos con tabla
- **WHEN** el usuario lo guarda
- **THEN** ve "9 productos quedaron listos para anotar en Fitness" y un botón que abre "Lo que compraste"

#### Scenario: Ticket sin comida
- **GIVEN** el ticket guardado es de una ferretería
- **WHEN** el usuario lo guarda
- **THEN** no ve ningún mensaje de Fitness

### Requirement: Comparar la lectura con el papel
La revisión SHALL mostrar cada renglón en el orden del ticket con el texto leído y su importe; el producto reconocido SHALL mostrarse como dato secundario. El usuario SHALL poder ver y ampliar las fotos leídas sin salir de la revisión. Las fotos SHALL NOT guardarse.

#### Scenario: Renglón reconocido
- **GIVEN** un renglón leído "CREM LIVIA P/COCINAR" vinculado a un producto de SEPA
- **WHEN** el usuario lo revisa
- **THEN** ve el texto "CREM LIVIA P/COCINAR", su importe y, debajo, el nombre del producto reconocido

#### Scenario: Mirar la foto
- **GIVEN** un ticket leído de 2 fotos
- **WHEN** el usuario toca "Ver la foto"
- **THEN** ve las 2 fotos, puede ampliarlas y al cerrar vuelve a la revisión con sus correcciones

### Requirement: Corregir solo lo que está mal
El usuario SHALL poder corregir el nombre, la cantidad y el importe de un renglón, sacarlo, pasarlo a descuento o agregar uno que faltó, y corregir o sacar un descuento. Un renglón con el nombre corregido SHALL quedar sin producto reconocido. Cambiar solo cantidad o importe SHALL conservar el producto. No SHALL poder guardarse con un renglón sin nombre.

#### Scenario: Corregir un nombre
- **GIVEN** un renglón vinculado a un producto equivocado
- **WHEN** el usuario le cambia el nombre
- **THEN** queda con el nombre escrito, sin producto reconocido y con el mismo importe

#### Scenario: Descuento leído como producto
- **GIVEN** un renglón "25% CREMA LA SERENIS" de $ 1.505 entre los productos
- **WHEN** el usuario lo pasa a descuento
- **THEN** sale de los renglones, aparece como descuento de $ 1.505 y la diferencia con el total se vuelve a calcular

### Requirement: Correr los nombres sin mover los importes
Desde un renglón, el usuario SHALL poder subir o bajar un lugar los nombres de ese renglón y los que siguen. El producto reconocido y el código SHALL viajar con su nombre; cantidad, precio unitario e importe SHALL quedar en su renglón. El usuario SHALL poder deshacerlo.

#### Scenario: Nombres corridos hacia abajo
- **GIVEN** seis renglones donde del tercero en adelante cada importe tiene el nombre del renglón anterior al correcto
- **WHEN** el usuario elige "subir los nombres" en el tercero
- **THEN** del tercero al quinto quedan con el nombre del renglón siguiente, el sexto queda sin nombre para escribirlo y ningún importe cambia

#### Scenario: Deshacer
- **GIVEN** nombres recién corridos
- **WHEN** el usuario toca "Deshacer"
- **THEN** los renglones vuelven a como estaban

### Requirement: Anotar con lo que ya sabe
"Anotar un gasto" SHALL empezar por un campo "¿Dónde o en qué?" que sugiera los súper conocidos y los comercios o detalles que la persona ya anotó. Cuando el texto coincide con uno ya usado (sin importar mayúsculas, tildes ni espacios de más), el rubro SHALL ponerse solo con el de su último gasto: "Súper" si fue un súper, el rubro si no. El monto de ese último gasto SHALL aparecer como guía en el campo de monto, sin completarlo. La persona SHALL poder cambiar el rubro igual, y su elección SHALL quedar mientras no cambie el texto.

La memoria SHALL salir de los gastos guardados, sin una clave aparte. Un súper de la lista de súper conocidos que nunca se anotó SHALL contar como "Súper".

#### Scenario: Edenor vuelve a Servicios
- **GIVEN** el 05/11 la persona anotó "Edenor" en Servicios por $ 18.500
- **WHEN** en diciembre escribe "edenor" en "¿Dónde o en qué?"
- **THEN** el rubro queda en Servicios y el monto muestra "$ 18.500" como guía, vacío

#### Scenario: Un súper
- **WHEN** escribe "Coto"
- **THEN** el rubro queda en Súper y el gasto se guarda con Coto como súper

#### Scenario: Cambiar el rubro a mano
- **GIVEN** "Farmacity" quedó en Salud la última vez
- **WHEN** escribe "Farmacity" y cambia el rubro a Súper
- **THEN** el gasto se guarda en Súper y la próxima vez "Farmacity" sugiere Súper

#### Scenario: Algo nuevo
- **WHEN** escribe un texto que nunca usó
- **THEN** el rubro no cambia

### Requirement: Repetir un gasto
Al anotar un gasto nuevo, la página SHALL mostrar arriba del formulario hasta 3 botones con los últimos gastos anotados a mano que no se repiten entre sí (mismo rubro y mismo texto), con el icono del rubro, el texto y el monto. Tocar uno SHALL completar el rubro, el texto, el monto y "Con qué pagaste" con lo de ese gasto y la fecha de hoy, sin guardar. Los gastos de foto, online y fijos no SHALL aparecer en esos botones. Cada gasto anotado a mano SHALL tener "Repetir hoy" en su detalle, que abre el formulario completado igual.

#### Scenario: Repetir el delivery
- **GIVEN** el último gasto a mano fue Delivery, "Pedidos Ya", $ 12.000, el 01/12
- **WHEN** el 07/12 la persona toca ese botón y después "Guardar"
- **THEN** queda un gasto nuevo de Delivery, "Pedidos Ya", $ 12.000, del 07/12, y el del 01/12 sigue igual

#### Scenario: Sin gastos a mano
- **GIVEN** la persona solo cargó tickets con foto
- **WHEN** abre "Anotar un gasto"
- **THEN** no ve botones para repetir

### Requirement: Gastos fijos de cada mes
Al anotar un gasto nuevo que no es del súper, el formulario SHALL ofrecer "Se repite todos los meses". Al guardar con la casilla marcada, el gasto SHALL guardarse y quedar como fijo, con su rubro, su texto, su monto, el día de su fecha y quién pagó. Cada mes desde el siguiente, cuando llega ese día (o el último día del mes, si el mes es más corto), Mis gastos SHALL anotarlo solo con el monto actual del fijo. Los gastos que se anotan solos SHALL marcarse "Fijo" en Movimientos y SHALL contar como cualquier otro gasto.

Una tarjeta "Tus gastos fijos" SHALL listarlos con su monto y su día, y SHALL dejar cambiar el monto y el día, o dejar de repetirlo. Esos cambios SHALL valer para los meses siguientes, sin tocar los gastos ya anotados. Al editar el monto de un gasto fijo ya anotado, una casilla "Usar este monto de acá en adelante" SHALL cambiar también el monto del fijo.

No SHALL haber más de 30 fijos. Los fijos no SHALL ser del súper.

#### Scenario: El alquiler se anota solo
- **GIVEN** el 10/11 la persona anotó Alquiler por $ 450.000 y marcó "Se repite todos los meses"
- **WHEN** abre Mis gastos el 10/12
- **THEN** ve un gasto de Alquiler de $ 450.000 del 10/12 marcado "Fijo"

#### Scenario: Antes del día
- **GIVEN** el mismo fijo del día 10
- **WHEN** abre Mis gastos el 09/12
- **THEN** diciembre todavía no tiene el alquiler

#### Scenario: Mes corto
- **GIVEN** un fijo del día 31
- **WHEN** abre Mis gastos el 28/02/2027
- **THEN** se anota el 28/02/2027

#### Scenario: Subieron las expensas
- **GIVEN** el fijo de Expensas es de $ 90.000 y en enero se anotó solo
- **WHEN** la persona edita el gasto de enero a $ 98.000 y marca "Usar este monto de acá en adelante"
- **THEN** enero queda en $ 98.000 y febrero se anota con $ 98.000

### Requirement: Un fijo no se duplica ni vuelve
Cada mes de un fijo SHALL anotarse una sola vez, aunque la página se abra muchas veces o desde dos teléfonos del mismo hogar. Si la persona borra el gasto de un mes, ese mes no SHALL volver a anotarse. Si pasaron meses sin abrir Mis gastos, SHALL anotarse cada mes que falta desde que se creó el fijo, con un máximo de los últimos 12. Dejar de repetir un fijo no SHALL borrar los gastos ya anotados.

#### Scenario: Volver después de tres meses
- **GIVEN** un fijo del día 5 creado en septiembre y la última visita fue en septiembre
- **WHEN** la persona abre Mis gastos el 07/12
- **THEN** se anotan octubre, noviembre y diciembre, uno por mes

#### Scenario: Este mes no se pagó
- **GIVEN** el gasto fijo de diciembre se anotó solo
- **WHEN** la persona lo borra y vuelve a abrir Mis gastos
- **THEN** diciembre no tiene ese gasto y enero se anota igual

### Requirement: Los gastos fijos en el hogar
En un hogar, los fijos SHALL compartirse con los demás miembros, como los rubros. Un gasto que se anota solo SHALL tener el mismo identificador en todos los teléfonos para ese fijo y ese mes, así que dos teléfonos que lo anotan quedan con un solo gasto. Quién pagó y el reparto SHALL ser los del fijo. La API SHALL validar la lista de fijos como valida los rubros y no SHALL consultar BigQuery.

#### Scenario: Dos teléfonos el mismo día
- **GIVEN** un hogar de dos personas con el fijo de Alquiler del día 10
- **WHEN** las dos abren Mis gastos el 10/12 antes de sincronizar
- **THEN** después de sincronizar, el hogar tiene un solo gasto de Alquiler del 10/12

#### Scenario: El otro ve el fijo
- **GIVEN** Rodrigo crea el fijo de Expensas
- **WHEN** el otro miembro sincroniza
- **THEN** ve Expensas en "Tus gastos fijos"
