# Spec Delta

## MODIFIED Requirements

### Requirement: Las promos del día se ven al abrir
En el celular, la primera promo destacada del súper elegido SHALL verse entera en la primera pantalla de Inicio, con su precio y "Agregar". En la computadora, "Hoy conviene" SHALL verse en la primera pantalla. En la computadora y en `/ofertas`, tus avisos, el buscador y "Las promos del día" completas SHALL ir a continuación del botón de ticket. Abrir el mapa SHALL mostrarlo donde van las promos. El mapa SHALL seguir oculto hasta que el usuario toque "Ver en el mapa".

#### Scenario: Abrir la app en el celular
- **GIVEN** la zona es Palermo, el teléfono es de 375 × 812 y la bienvenida ya se vio
- **WHEN** termina de cargar la portada
- **THEN** ve la primera promo destacada con foto, descuento y precio sin desplazarse, y debajo el buscador

#### Scenario: Las cifras no empujan las promos
- **GIVEN** la zona tiene una sola cadena y la portada muestra lo que cuesta no tener opciones
- **WHEN** se abre Inicio en el celular
- **THEN** esa información está en `/ofertas` y no baja las promos fuera de la primera pantalla

#### Scenario: Seguir bajando
- **WHEN** la persona pasa el botón de ticket en `/ofertas`
- **THEN** encuentra el buscador y las promos del día

#### Scenario: El mapa no se abre solo
- **WHEN** el usuario abre `/ofertas`
- **THEN** ve las promos en tarjetas y el botón "Ver en el mapa", sin el mapa cargado

### Requirement: La frase del ahorro en Inicio
En el celular, el ahorro SHALL ir en una fila debajo del buscador. Con ahorro anotado en el mes, SHALL decir "En diciembre ahorraste", con el mes en curso, la cifra y de cuántos tickets sale. Con zona y sin ahorro, SHALL preguntar cuánto puede ahorrar esta semana y llevar a `/ofertas`. Sin zona ni ahorro, SHALL invitar en ese lugar a decir el barrio, con un botón para usar la ubicación, y el encabezado SHALL permitir elegirlo a mano. Los puntos SHALL nombrarse solo si están prendidos y la persona tiene cuenta.

#### Scenario: Con ahorro
- **GIVEN** en diciembre hay $ 23.400 de ahorro en 4 tickets
- **WHEN** la persona abre Inicio
- **THEN** lee en una fila "En diciembre ahorraste", "en 4 tickets" y "$ 23.400"

#### Scenario: Con zona y sin tickets
- **GIVEN** la zona es Colegiales y no hay ahorro en el mes
- **WHEN** abre Inicio
- **THEN** lee "¿Cuánto podés ahorrar esta semana?", sin una cifra, y al tocarla llega a `/ofertas`

#### Scenario: Primera visita
- **GIVEN** no hay zona ni gastos
- **WHEN** pasa la bienvenida
- **THEN** ve promos de todo el país y, debajo del buscador, "Decinos tu barrio y te mostramos dónde sale menos" con "Usar mi ubicación"

#### Scenario: Puntos apagados
- **GIVEN** los puntos están apagados
- **WHEN** abre Inicio
- **THEN** no lee la palabra "puntos"

### Requirement: Las promos de Inicio con foto
Inicio SHALL mostrar arriba hasta 6 promos destacadas del súper elegido, de a una: la foto del producto delante de su descuento en grande, el nombre, el precio de lista tachado, hasta cuándo vale, el precio de promo y un botón para agregarla a la compra. SHALL poder pasarse con el dedo, con las flechas del teclado y con controles que un lector de pantalla pueda usar, y SHALL indicar cuál se ve y cuántas hay. Primero SHALL ir lo que se compra todas las semanas, con respaldo, de a una unidad y sin horario, de mayor a menor descuento, con una por categoría y hasta dos por rubro mientras alcance; lo no alimentario SHALL ir solo para completar. Las que se sabe que no tienen foto SHALL ir a las tarjetas de abajo. SHALL decir lo que cambia la compra: mayorista, tienda online, solo por la tarde o llevando varios.

Debajo del buscador y del ahorro SHALL haber una fila de tarjetas con hasta 6 promos más del mismo súper, sin repetir las de arriba, y un enlace a todas las promos de ese súper. Sin foto, la tarjeta SHALL mostrar un icono en el mismo recuadro. Si no hay más promos, la fila NO SHALL aparecer.

#### Scenario: Cambiar de súper
- **WHEN** la persona toca otro súper
- **THEN** arriba ve la primera destacada de ese súper, y abajo, más promos del mismo

#### Scenario: Tocar dos súper seguidos
- **WHEN** la persona toca Market y enseguida Día
- **THEN** quedan elegidos Día y sus promos, sin mezclarse con las de Market

#### Scenario: Agregar desde arriba
- **WHEN** la persona toca "Agregar" en una destacada
- **THEN** el botón dice "Agregada" y el contador de Mi compra sube; si la vuelve a tocar, se saca

#### Scenario: Volver a Inicio
- **GIVEN** la persona eligió Market y entró a "Ver todo lo de Market"
- **WHEN** vuelve a Inicio
- **THEN** Market sigue elegido

#### Scenario: Facturas al 25% en más sucursales
- **GIVEN** Día tiene facturas al 25% solo por la tarde en 74 sucursales y pizza al 52% en 69
- **WHEN** la persona abre Inicio
- **THEN** la pizza va antes, y si las facturas aparecen dicen "solo por la tarde"

#### Scenario: Llevando varios
- **GIVEN** una promo que pide comprar varias unidades
- **WHEN** la persona la mira, arriba o en una tarjeta
- **THEN** lee "llevando varios" sin abrirla

#### Scenario: Sin foto
- **GIVEN** un producto sin foto
- **WHEN** aparece en la fila de tarjetas
- **THEN** la tarjeta mide lo mismo que las demás y muestra un icono

#### Scenario: Zanahoria por kilo
- **GIVEN** la zanahoria al 54% tiene un código interno de la cadena, que nunca lleva foto
- **WHEN** la persona abre Inicio con Día elegido
- **THEN** la ve primera en las tarjetas de abajo, con un icono, y no arriba

#### Scenario: La foto falla
- **GIVEN** la foto de una destacada no llega
- **WHEN** la persona pasa a esa promo
- **THEN** ve un icono sobre una tarjeta blanca, con el descuento y el precio, y puede agregarla

#### Scenario: Ninguna con foto
- **GIVEN** ninguna destacada del súper puede tener foto
- **WHEN** la persona lo elige
- **THEN** ve arriba la primera promo con el icono, y las demás en tarjetas

### Requirement: Inicio y Ofertas en el celular
En el celular, la portada SHALL ser Inicio, una sola pantalla corta, y lo demás que esta capability pide de la portada SHALL estar en `/ofertas`, a un toque desde Inicio. Los avisos de la persona SHALL verse en Inicio, debajo de las destacadas, solo cuando hay alguno. En la computadora, la portada SHALL mostrar todo junto.

#### Scenario: Llegar a las demás ofertas
- **WHEN** la persona toca "Todas las ofertas" en Inicio
- **THEN** ve `/ofertas` con "Hoy conviene", las promos del día y el acceso al mapa

#### Scenario: Sin avisos
- **GIVEN** la persona no tiene avisos
- **WHEN** abre Inicio
- **THEN** no ve un hueco ni un título de avisos

## ADDED Requirements

### Requirement: La primera pantalla es la de las promos destacadas
En un teléfono de 375 × 812, la primera pantalla de Inicio SHALL mostrar, en este orden, los súper de la zona en fila, una promo destacada, con qué pagar hoy en ese súper y el buscador; la fila del ahorro va después y, sin promo bancaria, también SHALL verse. En uno de 360 × 640 SHALL verse por lo menos hasta el buscador. La portada NO SHALL pedir consultas nuevas a BigQuery.

#### Scenario: Abrir en el celular
- **GIVEN** la bienvenida ya se vio
- **WHEN** la persona abre la portada con zona en 375 × 812
- **THEN** ve los súper, una promo con su precio y "Agregar", el buscador y el ahorro, sin mapas ni índices

#### Scenario: Teléfono bajo
- **WHEN** la abre en 360 × 640
- **THEN** ve la promo completa con su botón y el buscador, sin que la barra los tape

### Requirement: La bienvenida es el comienzo de Inicio
La primera vez en un teléfono, Inicio SHALL empezar con la bienvenida: el changuito en el pasillo y el recuadro con la compra, que crece al deslizar. Al seguir deslizando, la promo destacada SHALL quedar en su lugar, sin tocar ningún botón. La persona SHALL poder saltarla en cualquier momento. Mientras se ve, el encabezado y la barra SHALL estar ocultos y fuera del teclado y de los lectores de pantalla. NO SHALL demorar la carga de las promos.

#### Scenario: Deslizar hasta la promo
- **GIVEN** es la primera visita
- **WHEN** la persona desliza hasta el final de la bienvenida
- **THEN** queda en Inicio con la primera destacada a la vista, el encabezado y la barra

#### Scenario: Reducir movimiento
- **GIVEN** el teléfono tiene "Reducir movimiento"
- **WHEN** entra por primera vez
- **THEN** ve la bienvenida quieta, en una sola pantalla, y puede pasarla o saltarla

### Requirement: La bienvenida se ve una sola vez
Una vez pasada o saltada, la bienvenida NO SHALL volver a mostrarse en ese teléfono, tampoco al subir. Si la persona se va antes de terminarla, SHALL verse de nuevo en la próxima visita. Con el enlace directo a una promo NO SHALL mostrarse, y queda para la próxima visita.

#### Scenario: Saltar
- **WHEN** toca "Saltar"
- **THEN** llega a la promo destacada, y la próxima visita empieza ahí

#### Scenario: Volver a subir
- **GIVEN** la persona ya pasó la bienvenida
- **WHEN** sube hasta arriba de todo
- **THEN** ve los súper y la promo, sin la bienvenida y sin que la página salte

#### Scenario: Irse antes de terminar
- **GIVEN** la persona cerró la app a mitad de la bienvenida
- **WHEN** vuelve a entrar
- **THEN** la ve de nuevo desde el principio

#### Scenario: Enlace a una promo
- **GIVEN** es la primera visita, con un enlace a una promo
- **WHEN** la abre
- **THEN** ve la ficha, y al cerrarla ve Inicio sin la bienvenida

## REMOVED Requirements

### Requirement: La primera pantalla es la del ahorro
**Reason**: Rodrigo aprobó que la promo destacada sea lo primero y que el ahorro pase a una fila debajo.
**Migration**: La reemplaza "La primera pantalla es la de las promos destacadas". El ahorro sigue en Inicio, según "La frase del ahorro en Inicio".
