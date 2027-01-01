## ADDED Requirements

### Requirement: Tus marcas primero
Comunidad SHALL empezar con una frase que dice cuántas marcas seguidas tienen ofertas cerca, y debajo esas marcas en un estante. Hasta 6 SHALL verse en grande, de a dos, con el producto de mayor descuento. Las demás SHALL ir de a cuatro, con su nombre y "En oferta" si corresponde, hasta 8, y el resto detrás de "Ver las N". Tocar una SHALL abrir su página.

#### Scenario: Cinco con ofertas
- **GIVEN** la zona es Almagro y 5 de las 6 marcas seguidas tienen ofertas cerca
- **WHEN** la persona abre Comunidad
- **THEN** lee "5 de tus marcas están en oferta cerca", ve cuatro en grande con su precio y las otras dos en el estante de abajo

#### Scenario: Una sola con oferta
- **GIVEN** solo Skip tiene una oferta cerca
- **WHEN** abre Comunidad
- **THEN** lee "Una de tus marcas está en oferta cerca" y ve Skip con su precio, sin un hueco sin estante al lado

#### Scenario: Ninguna con ofertas
- **WHEN** ninguna de sus marcas tiene ofertas cerca
- **THEN** lee "Hoy tus marcas no tienen ofertas cerca" y las ve en el estante

#### Scenario: Sin zona
- **GIVEN** la persona sigue marcas y no eligió zona
- **WHEN** abre Comunidad
- **THEN** ve sus marcas sin precio y un botón para elegir la zona

#### Scenario: Sin conexión
- **GIVEN** no se pudieron pedir las ofertas
- **WHEN** abre Comunidad
- **THEN** ve sus marcas y que no pudimos ver las ofertas, con "Reintentar", y no lee que no hay ofertas

### Requirement: La oferta de una marca en el estante
Cada marca en grande SHALL mostrar la foto del producto en oferta, su precio, el descuento, la cadena y el precio anterior, y SHALL decirlo si exige llevar más de uno. El nombre SHALL leerse antes de que llegue la foto, y nada SHALL moverse cuando llega.

#### Scenario: Llevando más de uno
- **GIVEN** la mejor oferta de Skip exige llevar dos
- **WHEN** la persona mira el estante
- **THEN** lo lee junto al precio

#### Scenario: Sin foto
- **GIVEN** la foto de una marca no cargó
- **WHEN** la persona mira el estante
- **THEN** ve el nombre en su lugar, sin un hueco

### Requirement: Silenciar una marca
Quien sigue una marca SHALL poder silenciarla desde la página de esa marca, y volver a prender sus avisos ahí mismo. Silenciada, SHALL seguir en el estante y SHALL NOT contar como novedad.

#### Scenario: Silenciar
- **WHEN** la persona silencia a Skip en su página
- **THEN** Skip sigue en el estante y sus ofertas nuevas no prenden el punto

### Requirement: Recién llega
Quien no sigue ni compra seguido ninguna marca SHALL leer para qué sirve elegirlas y ver el buscador antes que los desafíos. Ese orden SHALL NOT cambiar mientras está en la pantalla.

#### Scenario: Primera marca
- **GIVEN** la persona no sigue a ninguna
- **WHEN** sigue a Oreo desde la grilla
- **THEN** la grilla queda donde estaba y Oreo aparece en el estante

### Requirement: Las que compra y todavía no sigue
Si la persona ya sigue a alguna marca, las que compra seguido y no sigue SHALL aparecer primero en "Sumar más marcas".

#### Scenario: Una que falta
- **GIVEN** la persona sigue a Skip y compra seguido Playadito
- **WHEN** mira "Sumar más marcas"
- **THEN** Playadito está primera

## MODIFIED Requirements

### Requirement: Encontrar una marca
Comunidad SHALL tener un buscador, los rubros y todas las marcas, primero las que tienen ofertas cerca. El buscador SHALL ignorar mayúsculas, tildes y signos, y buscar sin esperar a la red. Buscar SHALL ignorar el rubro elegido y ocultar los rubros mientras haya algo escrito. Las que no son del súper, como ropa o bazar, SHALL encontrarse solo con el buscador. Cada marca SHALL mostrar su nombre, un producto suyo, si tiene ofertas cerca y un botón para seguirla.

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
- **WHEN** recorre las marcas
- **THEN** las ve sin "En oferta", y puede elegir la zona arriba

#### Scenario: Buscar con un rubro elegido
- **GIVEN** la persona está mirando Limpieza
- **WHEN** escribe "quilmes"
- **THEN** ve Quilmes

### Requirement: Seguir las que ya compra
Si la compra habitual de Mis gastos tiene productos de 2 marcas o más y la persona no sigue a ninguna, Comunidad SHALL empezar con las 5 más compradas en el estante y un botón para seguirlas todas, sin cambiar de pantalla. Para reconocer las marcas viajan solo los códigos de esos productos, nunca en la dirección, y SHALL NOT guardarse.

#### Scenario: Un toque
- **GIVEN** la persona compra seguido cinco marcas y no sigue a ninguna
- **WHEN** toca "Seguir a las 5"
- **THEN** la frase pasa a decir cuántas están en oferta cerca y las ve con su precio, en el mismo lugar

#### Scenario: Recién llega
- **GIVEN** la persona nunca cargó una compra
- **WHEN** entra a Comunidad
- **THEN** lee para qué sirve elegir sus marcas y ve el buscador primero

### Requirement: Seguir una marca
Seguir SHALL poder hacerse desde la grilla y desde la página de la marca, y deshacerse igual. Seguir desde la grilla SHALL NOT mover lo que la persona está mirando. SHALL quedar en el teléfono, sin cuenta, hasta 50 marcas. Si se llegó al tope o el navegador no deja guardar, SHALL decirlo. Seguir SHALL NOT prometer avisos con la app cerrada.

#### Scenario: Volver otro día
- **GIVEN** la persona siguió a 3 marcas el lunes
- **WHEN** vuelve el jueves desde el mismo teléfono
- **THEN** las sigue siguiendo

#### Scenario: Seguir desde la grilla
- **GIVEN** la persona bajó hasta la grilla
- **WHEN** toca seguir en Oreo
- **THEN** Oreo queda tildada en el mismo lugar de la pantalla, y está en el estante al subir

#### Scenario: Tope
- **GIVEN** la persona sigue a 50 marcas
- **WHEN** toca seguir en otra
- **THEN** lee que llegó al tope y la marca no queda seguida

#### Scenario: La marca ya no está en los precios
- **GIVEN** la persona sigue a una marca que hoy no aparece en los precios
- **WHEN** abre Comunidad
- **THEN** la ve al final del estante, lee que hoy no está en los precios y la puede dejar de seguir

### Requirement: Un punto cuando hay ofertas nuevas
Al abrir Changuito, si una marca seguida y no silenciada tiene cerca una oferta que la persona todavía no vio, "Comunidad" en la barra SHALL mostrar un punto. SHALL irse cuando la persona ve esas ofertas en Comunidad, y no antes de que carguen. Pedirlo SHALL NOT demorar la primera pantalla, y SHALL NOT hacerse sin zona o sin marcas seguidas.

#### Scenario: Oferta nueva
- **GIVEN** la persona sigue a Skip y hoy apareció una oferta cerca
- **WHEN** abre Changuito
- **THEN** ve el punto en Comunidad, y se va al abrirla y ver la oferta

#### Scenario: La misma oferta al día siguiente
- **GIVEN** la persona ya vio esa oferta
- **WHEN** vuelve a abrir Changuito con la misma oferta vigente
- **THEN** no hay punto

#### Scenario: No cargaron
- **GIVEN** hay un punto y no hay conexión
- **WHEN** la persona abre Comunidad
- **THEN** el punto sigue

### Requirement: La página de una marca
SHALL mostrar el nombre, hasta 3 productos en el estante, "Seguir", sus ofertas cerca y hasta 30 productos, los que están en más cadenas primero. Si la persona la sigue, SHALL poder silenciarla ahí. Cada producto SHALL abrir su detalle y poder sumarse a Mi compra. Una oferta SHALL decir cadena, distancia, precio anterior y, si exige llevar más de uno, decirlo. Con zona, el precio SHALL ser el más bajo entre las cadenas de la zona, con la cadena; sin zona SHALL decir "desde".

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
- **THEN** ve Comunidad

### Requirement: Desafíos vacío y claro
Mientras no haya desafíos, Comunidad SHALL decir que todavía no hay ninguno, explicar en una frase cómo van a ser y dejar pedírselos a una marca. SHALL mostrar 3 marcas y, con "Ver más marcas", hasta 12: primero las seguidas y las que compra seguido. Pedir SHALL NOT reordenarlas. SHALL NOT mostrar premios, personas ni cantidades inventadas, ni prometer una fecha.

#### Scenario: Entrar
- **WHEN** la persona llega a los desafíos
- **THEN** lee que todavía no hay, y ve 3 marcas para pedirles el primero

#### Scenario: Ver más
- **WHEN** toca "Ver más marcas"
- **THEN** ve hasta 12, sin salir de la pantalla

### Requirement: Pedirle un desafío a una marca
Pedir SHALL hacerse con un toque desde Comunidad o la página de la marca, sin cuenta, y deshacerse con otro. SHALL quedar marcado en el teléfono. La pantalla SHALL decir que a la marca se le muestra cuánta gente lo pidió y no quién. SHALL NOT decir que la marca lo recibió. En bebidas alcohólicas y fórmulas para bebés SHALL NOT ofrecerse.

#### Scenario: Pedir
- **WHEN** la persona toca "Pedir" en Playadito
- **THEN** el botón pasa a "Pedido" y lee "Anotamos tu pedido a Playadito"

#### Scenario: Arrepentirse
- **GIVEN** ya le pidió a Playadito
- **WHEN** lo toca de nuevo
- **THEN** vuelve a decir "Pedir" y el pedido deja de contarse

#### Scenario: Cerveza
- **GIVEN** la persona sigue a una marca de cerveza
- **WHEN** mira los desafíos y abre la página de esa marca
- **THEN** no la ve entre las marcas para pedir, y en su página no ve "Pedir desafío"

#### Scenario: Sin conexión
- **WHEN** pide sin conexión
- **THEN** queda marcada, y se manda una sola vez cuando vuelve a haber conexión

### Requirement: Marcas sin costo ni rastro
Las marcas, sus productos y sus ofertas SHALL salir de los datos que la API ya tiene en memoria, sin consultar BigQuery. Las marcas que alguien sigue SHALL viajar solo para buscar sus ofertas, nunca en la dirección, y SHALL NOT guardarse ni registrarse en el servidor.

#### Scenario: Muchas personas a la vez
- **WHEN** cien personas abren Comunidad con zonas distintas
- **THEN** no se ejecuta ninguna consulta en BigQuery

#### Scenario: Registros del servidor
- **WHEN** alguien abre Comunidad con marcas seguidas
- **THEN** la dirección registrada no tiene las marcas ni la zona

## REMOVED Requirements

### Requirement: La pared de marcas
**Reason**: no contesta nada, ocupa la primera pantalla y traba los teléfonos lentos.
**Migration**: las mismas marcas están en la grilla.

### Requirement: Siguiendo muestra las ofertas cerca
**Reason**: deja de ser una solapa.
**Migration**: lo reemplaza "Tus marcas primero".
