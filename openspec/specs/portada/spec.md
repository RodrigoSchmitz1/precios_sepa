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
En el celular, las promos del súper elegido SHALL verse en la primera pantalla de Inicio. En la computadora, "Hoy conviene" SHALL verse en la primera pantalla. En la computadora y en `/ofertas`, tus avisos, el buscador y "Las promos del día" completas SHALL ir a continuación del botón de ticket. Abrir el mapa SHALL mostrarlo donde van las promos. El mapa SHALL seguir oculto hasta que el usuario toque "Ver en el mapa".

#### Scenario: Abrir la app en el celular
- **GIVEN** la zona es Palermo y el teléfono es de 375 × 812
- **WHEN** termina de cargar la portada
- **THEN** ve promos con foto y precio sin desplazarse, debajo del buscador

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

### Requirement: La primera pantalla es la del ahorro
En un teléfono de 375 × 812, la primera pantalla de Inicio SHALL mostrar, en este orden, la frase del ahorro con su cifra, el buscador, los súper de la zona en fila y las promos del elegido con foto, nombre y precio. La portada NO SHALL pedir consultas nuevas a BigQuery.

#### Scenario: Abrir en el celular
- **WHEN** la persona abre la portada con zona en 375 × 812
- **THEN** ve la cifra, el buscador, los súper y dos promos con su precio, sin mapas ni índices

### Requirement: Inicio y Ofertas en el celular
En el celular, la portada SHALL ser Inicio, una sola pantalla corta, y lo demás que esta capability pide de la portada SHALL estar en `/ofertas`, a un toque desde Inicio. Los avisos de la persona SHALL verse en Inicio solo cuando hay alguno. En la computadora, la portada SHALL mostrar todo junto.

#### Scenario: Llegar a las demás ofertas
- **WHEN** la persona toca "Todas las ofertas" en Inicio
- **THEN** ve `/ofertas` con "Hoy conviene", las promos del día y el acceso al mapa

#### Scenario: Sin avisos
- **GIVEN** la persona no tiene avisos
- **WHEN** abre Inicio
- **THEN** no ve un hueco ni un título de avisos

### Requirement: La frase del ahorro en Inicio
En el celular, con ahorro anotado en el mes, Inicio SHALL decir "En diciembre ahorraste", con el mes en curso, la cifra grande y de cuántos tickets sale. Con zona y sin ahorro, SHALL preguntar cuánto puede ahorrar esta semana y llevar a `/ofertas`. Sin zona ni ahorro, SHALL invitar a decir el barrio, con un botón para usar la ubicación, y el encabezado SHALL permitir elegirlo a mano. Los puntos SHALL nombrarse solo si están prendidos y la persona tiene cuenta.

#### Scenario: Con ahorro
- **GIVEN** en diciembre hay $ 23.400 de ahorro en 4 tickets
- **WHEN** la persona abre Inicio
- **THEN** lee "En diciembre ahorraste", "$ 23.400" y "en 4 tickets"

#### Scenario: Con zona y sin tickets
- **GIVEN** la zona es Colegiales y no hay ahorro en el mes
- **WHEN** abre Inicio
- **THEN** lee "¿Cuánto podés ahorrar esta semana?", sin una cifra, y al tocarla llega a `/ofertas`

#### Scenario: Primera visita
- **GIVEN** no hay zona ni gastos
- **WHEN** abre Inicio
- **THEN** lee "Decinos tu barrio y te mostramos dónde sale menos" y ve "Usar mi ubicación"

#### Scenario: Puntos apagados
- **GIVEN** los puntos están apagados
- **WHEN** abre Inicio
- **THEN** no lee la palabra "puntos"

### Requirement: Las promos de Inicio con foto
Inicio SHALL mostrar hasta 6 promos del súper elegido en una fila que se desliza, cada una con foto, descuento, nombre, precio de promo y precio de lista. Primero SHALL ir lo que se compra todas las semanas, con respaldo, de a una unidad y sin horario, de mayor a menor descuento, con una por categoría y hasta dos por rubro mientras alcance; lo no alimentario SHALL ir solo para completar. SHALL decir en la tarjeta lo que cambia la compra: mayorista, tienda online, solo por la tarde o llevando varios. Sin foto SHALL verse un icono en el mismo recuadro. Al final SHALL haber un enlace a todas las promos de ese súper.

#### Scenario: Cambiar de súper
- **WHEN** la persona toca otro súper
- **THEN** la fila muestra las promos de ese súper desde la primera

#### Scenario: Volver a Inicio
- **GIVEN** la persona eligió Market y entró a "Ver todo lo de Market"
- **WHEN** vuelve a Inicio
- **THEN** Market sigue elegido

#### Scenario: Facturas al 25% en más sucursales
- **GIVEN** Día tiene facturas al 25% solo por la tarde en 74 sucursales y zanahoria al 54% en 69
- **WHEN** la persona abre Inicio
- **THEN** la zanahoria va antes, y si las facturas aparecen dicen "solo por la tarde"

#### Scenario: Llevando varios
- **GIVEN** una promo que pide comprar varias unidades
- **WHEN** la persona mira la tarjeta
- **THEN** lee "llevando varios" sin abrirla

#### Scenario: Sin foto
- **GIVEN** un producto sin foto
- **WHEN** aparece en la fila
- **THEN** la tarjeta mide lo mismo que las demás y muestra un icono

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
