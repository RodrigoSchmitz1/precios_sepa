# portada Specification

## Purpose
Decir en la portada, con las cifras del día, dónde le conviene comprar a quien
la mira: en su zona si eligió una, y en todo el país si no.

## Requirements

### Requirement: Una zona con una sola cadena no inventa una comparación
Con una zona elegida en la que SEPA informa una sola cadena cerca, la portada SHALL decirlo y SHALL mostrar cuánto sale ahí la canasta básica, sin un porcentaje de ahorro ni un ranking.

#### Scenario: Rafaela
- **GIVEN** la zona es "Rafaela, Santa Fe", donde la única cadena cerca es La Anónima
- **WHEN** el usuario abre la portada
- **THEN** lee que cerca de su zona SEPA informa solo La Anónima y cuánto sale ahí la canasta básica, sin un "ahorrás"

### Requirement: Una zona con una sola cadena dice lo que cuesta no tener opciones
Con una sola cadena cerca, la portada SHALL decir a cuántos km está la sucursal más cercana de otra cadena. Si la cadena de la zona tiene total en el ranking nacional de la canasta, SHALL decir cuánto menos sale la misma canasta en la cadena más barata del país, como un costo y no como un ahorro al alcance. Sin ese total, NO SHALL mostrar la cifra.

#### Scenario: Lo que cuesta no tener opciones
- **GIVEN** la zona es "Rafaela, Santa Fe", la otra cadena más cercana está a 50 km, y en el ranking nacional la canasta sale 14% menos en Maxi (Carrefour) que en La Anónima
- **WHEN** el usuario abre la portada
- **THEN** lee que la otra cadena más cercana está a unos 50 km y que en Maxi (Carrefour), la más barata del país, la misma canasta sale 14% menos

#### Scenario: Una cadena sin total nacional
- **GIVEN** la única cadena cerca es la Cooperativa Obrera, que no tiene total en el ranking nacional
- **WHEN** el usuario abre la portada
- **THEN** lee que es la única cadena cerca y a cuántos km está la otra más cercana, sin una comparación con la más barata del país

### Requirement: El ejemplo de la portada, con zona, compara las cadenas de la zona
Con una zona elegida, la tarjeta del producto de ejemplo de la portada SHALL comparar solo las cadenas cerca de la zona, si al menos dos venden el producto. Si no, SHALL mostrar las del país y decir "en todo el país" en la misma tarjeta.

#### Scenario: Palermo
- **GIVEN** la zona es Palermo y la Coca Cola de 2,25 L la venden varias cadenas cerca
- **WHEN** el usuario abre la portada
- **THEN** la tarjeta compara esas cadenas y no muestra La Anónima

#### Scenario: Una zona con una sola cadena
- **GIVEN** la zona es Rafaela, con una sola cadena cerca
- **WHEN** el usuario abre la portada
- **THEN** la tarjeta muestra cadenas del país y dice "en todo el país"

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

### Requirement: Camino al ahorro en la primera visita
Cuando la lista es de ejemplo, la cifra de la portada SHALL aclarar que es una compra de ejemplo y SHALL llevar a Mi compra. Sin lista, la tarjeta de la cifra SHALL ofrecer armar la compra o "Ver un ejemplo". Al pie de la comparación de Mi compra SHALL haber un paso siguiente que lleva a Mis gastos.

#### Scenario: Primera visita a la portada
- **WHEN** alguien abre la portada por primera vez con una zona elegida
- **THEN** ve la cifra con la canasta y la opción "Ver un ejemplo", sin una compra cargada sola

#### Scenario: Después de ver el ejemplo
- **GIVEN** el usuario tocó "Ver un ejemplo" y la zona es Palermo
- **WHEN** vuelve a la portada
- **THEN** la cifra dice que es una compra de ejemplo y al tocarla llega a Mi compra

### Requirement: Tu lista esta semana
La primera vez que el usuario abre la app en una semana nueva, con lista propia, la tarjeta de tu compra SHALL decir cuánto sale hoy y cuánto cambió desde la última semana en que la vio, en la misma cadena. El total de cada semana SHALL guardarse solo en el teléfono. Sin un total anterior, o con la lista cambiada desde entonces, la tarjeta NO SHALL mostrar la diferencia.

#### Scenario: Bajó desde la semana pasada
- **GIVEN** la semana pasada la lista salía $ 54.619 en Día y hoy sale $ 53.900, con los mismos productos
- **WHEN** el usuario abre la app por primera vez en la semana
- **THEN** la tarjeta dice que esta semana su lista sale $ 53.900 en Día, $ 719 menos que la semana pasada

#### Scenario: Lista cambiada
- **GIVEN** el usuario sumó productos desde la última semana
- **WHEN** abre la app
- **THEN** la tarjeta muestra el total de hoy sin comparar con la semana pasada

### Requirement: Sin zona, la portada pregunta dónde comprás
Sin zona elegida, arriba de las promos del día la portada SHALL preguntar "¿Dónde comprás?" con dos opciones: usar la ubicación del teléfono y elegir barrio o localidad. Elegir una SHALL guardar la zona como hoy. Sin zona, las promos del día SHALL NOT mostrar el conteo de promos del país, SHALL dejar afuera los rubros "No alimentario" y "Otros", y SHALL preferir promos cuyo nombre tenga marca o tamaño. Con zona, la portada SHALL seguir como hoy.

#### Scenario: Primera visita sin zona
- **GIVEN** el usuario no eligió zona
- **WHEN** abre la portada
- **THEN** ve "¿Dónde comprás?" con "Usar mi ubicación" y "Elegir barrio o localidad", y las promos del día sin un número de promos del país

#### Scenario: Sin productos que no son de la compra
- **GIVEN** sin zona, hay un panel de mica en promo con 59 % en Carrefour
- **WHEN** el usuario mira las promos del día
- **THEN** no ve el panel de mica: solo productos de rubros de la compra semanal

#### Scenario: Elegir la zona desde la pregunta
- **WHEN** el usuario toca "Elegir barrio o localidad" y elige Palermo
- **THEN** la pregunta desaparece y la portada muestra las promos y la cifra de su compra cerca de Palermo

### Requirement: Los titulares de la portada son entre súper
La cifra del día, la cadena más barata, el ahorro, lo que más subió y el ejemplo de la portada SHALL calcularse sin mayoristas, con zona o sin ella.

#### Scenario: Zona con un mayorista cerca
- **GIVEN** cerca de la zona hay Día, Coto y Maxiconsumo
- **WHEN** el usuario abre la portada
- **THEN** la cadena más barata y el ahorro son entre Día y Coto

### Requirement: El ejemplo en el celular va arriba
En pantallas de menos de 1024 px, la tarjeta del producto de ejemplo SHALL ir en `/ofertas`, debajo del botón de ticket, en su versión compacta y con su frase. NO SHALL aparecer en Inicio del celular ni repetirse al final.

#### Scenario: Abrir la portada en un iPhone
- **GIVEN** un teléfono de 375 px de ancho
- **WHEN** el usuario abre la portada
- **THEN** no ve el ejemplo, y lo encuentra una sola vez en `/ofertas`

#### Scenario: Las promos siguen a la vista
- **GIVEN** la zona es Palermo y el teléfono es de 375 × 812
- **WHEN** el usuario abre la portada
- **THEN** ve las promos del súper elegido sin desplazarse, sin la tarjeta de ejemplo arriba

#### Scenario: Escritorio sin cambios
- **GIVEN** una pantalla de 1280 px
- **WHEN** el usuario abre la portada
- **THEN** la tarjeta de ejemplo muestra la lista de cadenas, debajo de la cifra, las ofertas y el botón

#### Scenario: Sin datos de ejemplo
- **GIVEN** la API no devuelve el producto de ejemplo
- **WHEN** el usuario abre `/ofertas` en el celular
- **THEN** no queda un hueco ni un título sin tarjeta

### Requirement: La portada abre con una cifra de ahorro propia
Lo primero de la portada SHALL ser una sola cifra en pesos sobre la persona. Con ahorro anotado en el mes (el total que calcula la app para Tu mes) SHALL decir "Este mes ahorraste $ X". Si no, SHALL decir "Esta semana podés ahorrar $ X en tu zona": la cadena más cara menos la más barata de la zona, sin mayoristas, nombrando las dos y de qué compra sale.

#### Scenario: De qué compra sale
- **WHEN** hay lista
- **THEN** la cuenta usa esos productos, solo en las cadenas que los tienen todos
- **AND** sin lista usa la canasta básica mensual de un adulto en las sucursales de la zona dividida 4,3, y lo dice
- **AND** si no todas las categorías de la canasta se pueden comparar en la zona, dice cuántas entran de cuántas

#### Scenario: Mientras carga
- **WHEN** los datos de la zona todavía no llegaron
- **THEN** no se muestra otra cifra en su lugar

#### Scenario: Sin lista ni tickets
- **GIVEN** la zona es Palermo, sin lista, y la canasta mensual sale $ 200.000 en la cadena más barata y $ 236.120 en la más cara
- **WHEN** la persona abre la portada
- **THEN** ve "Esta semana podés ahorrar $ 8.400 en tu zona", las dos cadenas y que es la canasta básica de un adulto por semana

#### Scenario: Con lista
- **GIVEN** la lista sale $ 54.619 en la más barata y $ 61.000 en la más cara de la zona
- **WHEN** abre la portada
- **THEN** la cifra es $ 6.381, dice que es con sus productos y lleva a Mi compra

#### Scenario: Con ahorro en el mes
- **GIVEN** en el mes hay $ 23.000 entre descuentos y promos de banco
- **WHEN** abre la portada
- **THEN** ve "Este mes ahorraste $ 23.000"

#### Scenario: Sin zona
- **GIVEN** no hay zona elegida ni ahorro en el mes
- **WHEN** abre la portada
- **THEN** no ve una cifra del país ni nombres de cadenas, y puede elegir su zona desde ahí

#### Scenario: Sin comparación posible
- **GIVEN** la zona tiene una sola cadena, o no hay dos cadenas con todos los productos, o los datos no llegaron
- **WHEN** abre la portada
- **THEN** no ve un "podés ahorrar" inventado, y lo demás de la portada se ve igual

### Requirement: Hoy conviene
Debajo de la cifra, la portada SHALL mostrar hasta tres promos fuertes vigentes cerca de la persona, con producto, precio, descuento y cadena. Cuando hoy haya una promo de banco o billetera que valga en esa cadena, SHALL decir el porcentaje y la entidad; con tarjetas marcadas, solo de esas. NO SHALL calcular un precio final con esa promo.

#### Scenario: Con promo de su banco
- **GIVEN** la persona marcó una entidad que hoy tiene 20 % en Día, y hay una oferta fuerte en Día
- **WHEN** abre la portada
- **THEN** esa tarjeta dice "20% con" y la entidad

#### Scenario: Sin promo de banco ese día
- **WHEN** en la cadena de una oferta no hay promo de banco hoy
- **THEN** la tarjeta muestra la oferta sin línea de banco

### Requirement: El ticket a un toque desde la portada
La primera pantalla de la computadora y de `/ofertas` SHALL tener un botón para cargar el ticket con la frase "Sacale foto al ticket: te decimos cuánto podías ahorrar y sumás puntos". Con la lectura de fotos prendida SHALL abrir la carga del ticket, y con la lectura apagada, la carga a mano, y decirlo. En Inicio del celular, ese lugar lo cumple el botón central de la barra. La portada NO SHALL tener rachas, niveles ni insignias.

#### Scenario: Con la lectura apagada
- **GIVEN** la lectura de fotos está apagada
- **WHEN** toca el botón en `/ofertas`
- **THEN** llega a la carga a mano de Mis gastos

### Requirement: Inicio y Ofertas en el celular
En el celular, la portada SHALL ser Inicio, una sola pantalla corta, y lo demás que esta capability pide de la portada SHALL estar en `/ofertas`, a un toque desde Inicio. Los avisos de la persona SHALL verse en Inicio, debajo de las destacadas, solo cuando hay alguno. En la computadora, la portada SHALL mostrar todo junto.

#### Scenario: Llegar a las demás ofertas
- **WHEN** la persona toca "Todas las ofertas" en Inicio
- **THEN** ve `/ofertas` con "Hoy conviene", las promos del día y el acceso al mapa

#### Scenario: Sin avisos
- **GIVEN** la persona no tiene avisos
- **WHEN** abre Inicio
- **THEN** no ve un hueco ni un título de avisos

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

### Requirement: La ficha de la promo
Al tocar una promo de Inicio con código de producto, la foto SHALL crecer hasta formar una ficha a pantalla completa con el nombre, el precio de promo, el de lista, el súper, las aclaraciones, "Agregar a mi compra" y un enlace al producto completo. SHALL mostrar el precio en otras cadenas cuando lo hay, y decir que es precio de lista, por cadena para todo el país. SHALL cerrarse con la flecha, con Escape y con "atrás", y volver al mismo lugar de Inicio. Con el enlace directo a una promo SHALL NOT mostrarse la bienvenida, que queda para la próxima visita.

#### Scenario: Comparar
- **GIVEN** una leche en promo a $ 1.970 en Market, que Coto y Vea también venden cerca de la zona
- **WHEN** la persona toca la promo
- **THEN** ve la promo de Market y, aparte, el precio de lista en Coto y en Vea, de menor a mayor

#### Scenario: Volver
- **GIVEN** la ficha abierta desde la cuarta promo de Día
- **WHEN** la persona toca "atrás" en el teléfono
- **THEN** vuelve a Inicio con Día elegido y la cuarta promo a la vista

#### Scenario: Sin otras cadenas
- **GIVEN** un producto que solo vende ese súper, o la comparación falló
- **WHEN** la persona abre la ficha
- **THEN** ve la promo y puede agregarla, sin una comparación vacía ni un error

#### Scenario: Agregar
- **WHEN** toca "Agregar a mi compra"
- **THEN** el botón dice "En tu compra" y el contador de Mi compra sube

#### Scenario: Sin código
- **GIVEN** una promo sin código de producto
- **WHEN** aparece en la fila
- **THEN** muestra sus datos y no se presenta como algo que se puede abrir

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
