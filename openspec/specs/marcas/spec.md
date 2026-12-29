# marcas Specification

## Purpose

Que cada persona encuentre las marcas que compra, vea sus ofertas cerca sin buscarlas y le pueda pedir un desafío a una marca, con datos reales y antes de que haya ninguna marca sumada.

## Requirements

### Requirement: Una lista limpia de marcas
Changuito SHALL mostrar las marcas que salen de los precios del día, con al menos 2 productos y alguno en 3 cadenas o más. La misma marca escrita de varias formas SHALL aparecer una sola vez. Lo que no es una marca SHALL NOT aparecer. Las líneas propias de una cadena SHALL ir juntas bajo la cadena. Los puntos SHALL usar la misma regla para reconocer una marca.

#### Scenario: Escrita de dos formas
- **GIVEN** los precios traen "LAYS" y "LAY S"
- **WHEN** la persona busca "lays"
- **THEN** ve una sola marca, "Lay's", con los productos de las dos

#### Scenario: No es una marca
- **GIVEN** hay productos con la marca "NO APLICA MARCA" y "ELABORACION PROPIA"
- **WHEN** la persona recorre las marcas
- **THEN** no las ve

#### Scenario: Líneas de una cadena
- **WHEN** la persona busca "carrefour"
- **THEN** ve "Carrefour" una vez, con los productos de Carrefour Classic y las demás líneas

### Requirement: Encontrar una marca
"Marcas" SHALL tener un buscador y los rubros, y mostrar primero las marcas con ofertas cerca. El buscador SHALL ignorar mayúsculas, tildes y signos, y buscar sin esperar a la red. Buscar SHALL ignorar el rubro elegido. Las marcas de ropa, bazar y otras cosas que no son del súper SHALL encontrarse solo con el buscador. Cada marca SHALL mostrar su nombre, un producto suyo, cuántas ofertas tiene cerca, si tiene, y un botón para seguirla.

#### Scenario: Sin tildes
- **WHEN** la persona escribe "taragui"
- **THEN** ve Taragüí

#### Scenario: No está
- **WHEN** escribe una marca que no está en los precios
- **THEN** lee que no la encontramos en los precios de hoy

#### Scenario: Marca de ropa
- **WHEN** la persona recorre "Todas"
- **THEN** no ve Havaianas, y la encuentra si la busca

#### Scenario: Sin zona
- **GIVEN** la persona no eligió su zona
- **WHEN** entra a Marcas
- **THEN** ve las marcas sin cantidad de ofertas, y puede elegir la zona arriba

#### Scenario: Buscar con un rubro elegido
- **GIVEN** la persona está mirando Limpieza
- **WHEN** escribe "quilmes"
- **THEN** ve Quilmes

### Requirement: La pared de marcas
Arriba de Comunidad SHALL verse 16 marcas reales con un producto y su nombre, en la misma pared que se mueve sola, se frena con un botón y se lee con teclado y lector de pantalla. Tocar una SHALL abrir su página. Una marca cuya foto no cargó SHALL verse con su nombre, sin un hueco.

#### Scenario: Tocar una marca
- **WHEN** la persona toca Playadito en la pared
- **THEN** se abre la página de Playadito

#### Scenario: Sin fotos
- **GIVEN** la API no devuelve ninguna foto
- **WHEN** la persona entra a Comunidad
- **THEN** ve la pared con los nombres sobre color

### Requirement: Seguir las que ya compra
Si la compra habitual de Mis gastos tiene productos de 2 marcas o más, "Marcas" SHALL empezar con hasta 5 de ellas, las más compradas, y un botón para seguirlas todas. Seguirlas SHALL llevar a "Siguiendo". El bloque SHALL NOT aparecer si ya las sigue a todas o si no hay compra habitual. Para reconocer las marcas viajan solo los códigos de esos productos, nunca en la dirección, y SHALL NOT guardarse.

#### Scenario: Un toque
- **GIVEN** la persona compra seguido cinco marcas y no sigue a ninguna
- **WHEN** toca "Seguir a las 5"
- **THEN** ve "Siguiendo" con las cinco

#### Scenario: Recién llega
- **GIVEN** la persona nunca cargó un ticket
- **WHEN** entra a Marcas
- **THEN** ve el buscador primero, sin el bloque

### Requirement: Seguir una marca
Seguir SHALL poder hacerse desde la grilla y desde la página de la marca, y deshacerse igual. SHALL quedar en el teléfono, sin cuenta, hasta 50 marcas. Si se llegó al tope o el navegador no deja guardar, SHALL decirlo. Seguir SHALL NOT prometer avisos con la app cerrada.

#### Scenario: Volver otro día
- **GIVEN** la persona siguió a 3 marcas el lunes
- **WHEN** vuelve el jueves desde el mismo teléfono
- **THEN** las sigue siguiendo

#### Scenario: Tope
- **GIVEN** la persona sigue a 50 marcas
- **WHEN** toca seguir en otra
- **THEN** lee que llegó al tope y la marca no queda seguida

#### Scenario: La marca ya no está en los precios
- **GIVEN** la persona sigue a una marca que hoy no aparece en los precios
- **WHEN** abre Siguiendo
- **THEN** la ve sin ofertas y la puede dejar de seguir

### Requirement: Siguiendo muestra las ofertas cerca
"Siguiendo" SHALL decir cuántas marcas seguidas tienen ofertas cerca y mostrarlas primero, cada una con su oferta de mayor descuento: precio, cadena y precio anterior. Las demás SHALL decir que hoy no tienen. Cada marca SHALL tener una campanita para silenciarla: silenciada, se sigue viendo pero no cuenta como novedad.

#### Scenario: Dos con ofertas
- **GIVEN** la zona es Almagro y 2 de las 5 marcas seguidas tienen ofertas cerca
- **WHEN** la persona abre Siguiendo
- **THEN** lee "2 de tus marcas tienen ofertas cerca" y esas dos están primero

#### Scenario: Sin zona
- **GIVEN** la persona sigue marcas y no eligió zona
- **WHEN** abre Siguiendo
- **THEN** ve sus marcas y lee que eligiendo su zona ve las ofertas

#### Scenario: No sigue a ninguna
- **WHEN** abre Siguiendo sin seguir a ninguna
- **THEN** lee para qué sirve y tiene un botón que la lleva a Marcas

#### Scenario: Sin conexión
- **GIVEN** no se pudieron pedir las ofertas
- **WHEN** abre Siguiendo
- **THEN** ve sus marcas y que no pudimos ver las ofertas, con "Reintentar", y no lee que no hay ofertas

### Requirement: Un punto cuando hay ofertas nuevas
Al abrir Changuito, si una marca seguida y no silenciada tiene cerca una oferta que la persona todavía no vio, "Comunidad" en la barra y la solapa "Siguiendo" SHALL mostrar un punto. SHALL irse al abrir "Siguiendo". Pedirlo SHALL NOT demorar la primera pantalla, y SHALL NOT hacerse sin zona o sin marcas seguidas.

#### Scenario: Oferta nueva
- **GIVEN** la persona sigue a Skip y hoy apareció una oferta cerca
- **WHEN** abre Changuito
- **THEN** ve el punto en Comunidad, y se va al abrir Siguiendo

#### Scenario: La misma oferta al día siguiente
- **GIVEN** la persona ya vio esa oferta
- **WHEN** vuelve a abrir Changuito con la misma oferta vigente
- **THEN** no hay punto

### Requirement: La página de una marca
SHALL mostrar el nombre, hasta 3 productos, "Seguir", sus ofertas cerca y hasta 30 productos, los que están en más cadenas primero. Cada producto SHALL abrir su detalle y poder sumarse a Mi compra. Una oferta SHALL decir cadena, distancia, precio anterior y, si exige llevar más de uno, decirlo. Con zona, el precio SHALL ser el más bajo entre las cadenas de la zona, con la cadena; sin zona SHALL decir "desde".

#### Scenario: Marca con ofertas cerca
- **GIVEN** la zona es Almagro y la manteca de 100 g de La Serenísima está en oferta en Día
- **WHEN** la persona abre La Serenísima
- **THEN** ve la manteca con el precio de oferta, el anterior, "Día" y a cuánto queda

#### Scenario: Sumar a Mi compra
- **WHEN** toca el botón de sumar de la manteca
- **THEN** queda en Mi compra, el botón lo muestra y tocarlo de nuevo la saca

#### Scenario: Sin ofertas cerca
- **WHEN** abre una marca que no tiene ofertas cerca
- **THEN** ve sus productos, sin un bloque de ofertas vacío

#### Scenario: Más de 30 productos
- **WHEN** abre una marca con 80 productos
- **THEN** ve 30 y un botón que lleva a buscar esa marca en Mi compra

#### Scenario: No existe
- **WHEN** abre `/comunidad/marca/nada`
- **THEN** ve Marcas

### Requirement: No parecer la marca
Mientras una marca no se sume a Changuito, su página SHALL decir que la armó Changuito con precios públicos y que no es oficial, y SHALL ofrecer un contacto para quien trabaja en ella. Comunidad SHALL NOT usar logos ni decir que las marcas participan, premian o eligen.

#### Scenario: Leer de quién es
- **WHEN** la persona llega al final de la página de Playadito
- **THEN** lee que no es una página oficial de Playadito

#### Scenario: Trabaja en la marca
- **WHEN** toca "¿Trabajás en la marca?"
- **THEN** se abre un correo a Changuito con el nombre de la marca en el asunto

### Requirement: Desafíos vacío y claro
Mientras no haya desafíos, la solapa SHALL decir "Todavía no hay desafíos", dejar pedirle el primero a una marca y explicar en tres pasos cómo van a ser. SHALL NOT mostrar premios, personas ni cantidades inventadas, ni prometer una fecha. Las marcas ofrecidas SHALL ser primero las seguidas y las que compra seguido.

#### Scenario: Entrar
- **WHEN** la persona abre Desafíos
- **THEN** lee que todavía no hay, y ve marcas para pedirles el primero

### Requirement: Pedirle un desafío a una marca
Pedir SHALL hacerse con un toque desde Desafíos o la página de la marca, sin cuenta, y deshacerse con otro. SHALL quedar marcado en el teléfono. La pantalla SHALL decir que a la marca se le muestra cuánta gente lo pidió y no quién. SHALL NOT decir que la marca lo recibió. En bebidas alcohólicas y fórmulas para bebés SHALL NOT ofrecerse.

#### Scenario: Pedir
- **WHEN** la persona toca Playadito en Desafíos
- **THEN** el producto cae en el escalón, la marca queda tildada y lee "Anotamos tu pedido a Playadito"

#### Scenario: Arrepentirse
- **GIVEN** ya le pidió a Playadito
- **WHEN** la toca de nuevo
- **THEN** deja de estar tildada y el pedido deja de contarse

#### Scenario: Cerveza
- **WHEN** abre la página de una marca de cerveza
- **THEN** puede seguirla y no ve "Pedir desafío"

#### Scenario: Sin conexión
- **WHEN** pide sin conexión
- **THEN** queda tildada, y se manda una sola vez cuando vuelve a haber conexión

### Requirement: Un pedido no identifica a nadie
De cada pedido el servidor SHALL guardar solo la marca, la fecha y un número al azar distinto para cada marca. SHALL NOT guardar la cuenta, la IP, la zona ni el teléfono, y SHALL NOT haber forma de saber que dos pedidos son de la misma persona. Repetir el mismo pedido SHALL NOT contarlo dos veces. SHALL haber un tope por conexión y uno por día.

#### Scenario: Dos marcas
- **GIVEN** una persona le pide a Playadito y a Skip
- **WHEN** se miran los pedidos guardados
- **THEN** tienen números distintos y nada los une

#### Scenario: Llega dos veces
- **GIVEN** el teléfono reintentó porque no recibió la respuesta
- **WHEN** el pedido llega por segunda vez
- **THEN** se cuenta uno

#### Scenario: Tope del día
- **GIVEN** se llegó al tope de pedidos del día
- **WHEN** alguien pide
- **THEN** queda marcado en su teléfono y se manda otro día, sin un error en pantalla

#### Scenario: Marca inventada
- **WHEN** llega un pedido para una marca que no está en la lista
- **THEN** se rechaza y no se guarda

### Requirement: Marcas sin costo ni rastro
Las marcas, sus productos y sus ofertas SHALL salir de los datos que la API ya tiene en memoria, sin consultar BigQuery. Las marcas que alguien sigue SHALL viajar solo para buscar sus ofertas, nunca en la dirección, y SHALL NOT guardarse ni registrarse en el servidor.

#### Scenario: Muchas personas a la vez
- **WHEN** cien personas abren Comunidad con zonas distintas
- **THEN** no se ejecuta ninguna consulta en BigQuery

#### Scenario: Registros del servidor
- **WHEN** alguien abre Siguiendo
- **THEN** la dirección registrada no tiene las marcas ni la zona
