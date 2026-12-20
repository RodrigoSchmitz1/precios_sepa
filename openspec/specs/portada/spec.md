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
En la portada, "Hoy conviene" SHALL verse en la primera pantalla. Tus avisos, el buscador y "Las promos del día" completas SHALL ir a continuación del botón de ticket. Abrir el mapa SHALL mostrarlo donde van las promos. El mapa SHALL seguir oculto hasta que el usuario toque "Ver en el mapa".

#### Scenario: Abrir la app en el celular
- **GIVEN** la zona es Palermo y el teléfono es de 375 × 812
- **WHEN** termina de cargar la portada
- **THEN** ve "Hoy conviene" sin desplazarse, debajo de la cifra de ahorro

#### Scenario: Las cifras no empujan las promos
- **GIVEN** la zona tiene una sola cadena y la portada muestra lo que cuesta no tener opciones
- **WHEN** se ve en el celular
- **THEN** esa información va debajo del botón de ticket y no baja "Hoy conviene" fuera de la primera pantalla

#### Scenario: Seguir bajando
- **WHEN** la persona pasa el botón de ticket
- **THEN** encuentra el buscador y las promos del día

#### Scenario: El mapa no se abre solo
- **WHEN** el usuario abre la portada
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
En pantallas de menos de 1024 px, la tarjeta del producto de ejemplo SHALL ir debajo del botón de ticket, en su versión compacta y con su frase, y NO SHALL ocupar la primera pantalla ni repetirse al final.

#### Scenario: Abrir la portada en un iPhone
- **GIVEN** un teléfono de 375 px de ancho
- **WHEN** el usuario abre la portada
- **THEN** la primera pantalla no muestra el ejemplo, y aparece una sola vez más abajo

#### Scenario: Las promos siguen a la vista
- **GIVEN** la zona es Palermo y el teléfono es de 375 × 812
- **WHEN** el usuario abre la portada
- **THEN** ve las ofertas de "Hoy conviene" sin desplazarse, sin la tarjeta de ejemplo arriba

#### Scenario: Escritorio sin cambios
- **GIVEN** una pantalla de 1280 px
- **WHEN** el usuario abre la portada
- **THEN** la tarjeta de ejemplo muestra la lista de cadenas, debajo de la cifra, las ofertas y el botón

#### Scenario: Sin datos de ejemplo
- **GIVEN** la API no devuelve el producto de ejemplo
- **WHEN** el usuario abre la portada en el celular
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
La primera pantalla SHALL tener un botón para cargar el ticket con la frase "Sacale foto al ticket: te decimos cuánto podías ahorrar y sumás puntos". El botón SHALL decir y abrir lo mismo que el botón central de la barra según si la lectura de fotos está prendida. La portada NO SHALL tener rachas, niveles ni insignias.

#### Scenario: Con la lectura apagada
- **GIVEN** la lectura de fotos está apagada
- **WHEN** toca el botón
- **THEN** llega a la carga a mano de Mis gastos

### Requirement: La primera pantalla es la del ahorro
En un teléfono de 375 × 812, la primera pantalla SHALL mostrar la cifra, "Hoy conviene" con sus tres ofertas y el botón de ticket, sin desplazamiento. El buscador, las demás promos, el ejemplo de "Mismo producto" y el acceso al mapa SHALL ir debajo. La portada NO SHALL pedir consultas nuevas a BigQuery.

#### Scenario: Abrir en el celular
- **WHEN** la persona abre la portada con zona en 375 × 812
- **THEN** ve la cifra, las tres ofertas y el botón, sin mapas ni índices
