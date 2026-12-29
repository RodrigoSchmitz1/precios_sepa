# compartir Specification

## Purpose
Que un link de Changuito llegue a WhatsApp y otras redes con una tarjeta que
diga qué es, que un producto se pueda compartir en dos toques desde el celular
y que el sitio se instale en la pantalla de inicio con su ícono.

## Requirements

### Requirement: Un link del sitio llega con tarjeta
Toda página del sitio SHALL servirse con título, descripción, imagen y URL para vista previa (Open Graph y Twitter), en el HTML inicial y sin depender de JavaScript. La imagen y la URL SHALL ser absolutas y usar el host por el que llegó el pedido.

#### Scenario: Pegar la portada en WhatsApp
- **GIVEN** un usuario pega el link de la portada en un chat
- **WHEN** WhatsApp pide la página para armar la vista previa
- **THEN** recibe un HTML con `og:title`, `og:description`, `og:image` de 1200x630 y `og:url`, sin ejecutar JavaScript

#### Scenario: Otro host
- **GIVEN** el sitio se sirve desde un dominio distinto del de Cloud Run
- **WHEN** se pide cualquier página
- **THEN** `og:image` y `og:url` apuntan a ese dominio

### Requirement: Un producto compartido dice qué producto es y su rango de precio
Un link a un producto de Mismo producto SHALL llevar en su tarjeta el nombre del producto y el rango de precio del país, con la cantidad de cadenas. NO SHALL nombrar a la cadena más barata, porque esa respuesta depende de la zona de quien lo abre. Si el producto no existe o los datos no están listos, SHALL llevar la tarjeta general. Todo texto que venga de los datos SHALL escaparse.

#### Scenario: La yerba compartida
- **GIVEN** la yerba Playadito 500 g cuesta entre $ 2.490 y $ 2.850 en 13 cadenas
- **WHEN** WhatsApp pide `/mismo-producto?p=<código de la yerba>`
- **THEN** el título dice el nombre de la yerba, "de $ 2.490 a $ 2.850 en 13 cadenas", y la descripción invita a ver dónde conviene en tu zona

#### Scenario: Un código que no existe
- **GIVEN** el código no está en Mismo producto
- **WHEN** se pide `/mismo-producto?p=000`
- **THEN** la página sale con la tarjeta general y con el mismo HTML de siempre para el navegador

#### Scenario: Un nombre con caracteres de HTML
- **GIVEN** la descripción de un producto tiene `<` o comillas
- **WHEN** se pide su link
- **THEN** los metadatos los muestran escapados y el HTML no se rompe

### Requirement: Cada sección tiene su tarjeta
Las páginas de Mi compra, Mis gastos, Más barato, Inflación y Mismo producto (sin un producto elegido) SHALL llevar título y descripción propios en su tarjeta. Los links viejos de Tu canasta SHALL llevar la tarjeta y la ruta de Mi compra, adonde la app los redirige. Una ruta desconocida SHALL llevar la tarjeta general.

#### Scenario: Compartir Inflación
- **GIVEN** un usuario comparte `/inflacion`
- **WHEN** WhatsApp arma la vista previa
- **THEN** el título habla de la inflación de la canasta y no es el título general

#### Scenario: Link viejo de Tu canasta
- **GIVEN** un usuario comparte un link viejo a `/canasta-personalizada`
- **WHEN** WhatsApp arma la vista previa
- **THEN** la tarjeta dice "Mi compra" y su enlace lleva a `/lista`

### Requirement: El detalle del producto se puede compartir
El detalle de un producto SHALL tener un botón "Compartir", que SHALL cumplir lo siguiente:
- Donde haya menú nativo, SHALL abrirlo con una frase que diga el producto, el precio más bajo que muestra la pantalla y dónde está, y el link con la zona si la hay. Si es una oferta, SHALL decirlo.
- Donde no lo haya, SHALL copiar el link y avisar "Link copiado".
- Si el usuario cancela, NO SHALL mostrar ningún error.

#### Scenario: Compartir desde el iPhone con zona
- **GIVEN** la zona es Palermo y la yerba sale $ 4.775 en Día, el más bajo cerca
- **WHEN** el usuario toca "Compartir"
- **THEN** se abre el menú con una frase que nombra la yerba, $ 4.775 y Día, y un link que lleva el producto y la zona Palermo

#### Scenario: Compartir una oferta
- **GIVEN** el precio grande es una oferta de $ 2.715 en Día hasta el 30/12
- **WHEN** el usuario toca "Compartir"
- **THEN** la frase dice que es una oferta, en qué sucursal y hasta cuándo

#### Scenario: Navegador sin menú de compartir
- **GIVEN** el navegador no tiene `navigator.share`
- **WHEN** el usuario toca "Compartir"
- **THEN** el link queda copiado y lee "Link copiado" por unos segundos

#### Scenario: Cancelar
- **GIVEN** el menú de compartir está abierto
- **WHEN** el usuario lo cierra sin elegir nada
- **THEN** la página sigue igual, sin mensajes de error

### Requirement: El sitio se instala con su ícono
El sitio SHALL tener un favicon con el chango de la marca, un `apple-touch-icon` de 180 px y un manifest con nombre "Changuito", íconos de 192 y 512 px y color de tema, para que al agregarlo a la pantalla de inicio se vea como una app.

#### Scenario: Agregar a inicio en el iPhone
- **GIVEN** un usuario abre el sitio en Safari
- **WHEN** lo agrega a la pantalla de inicio
- **THEN** el ícono es el chango sobre el degradé de la marca, no una captura de la página

### Requirement: Tu lista se puede compartir
Tu lista SHALL tener un botón para compartirla arriba de la lista y otro, "Mandar el resultado", en la tarjeta de la cifra cuando la hay. Los dos SHALL mandar el mismo texto. En el celular SHALL abrir el menú nativo con un texto legible y un link. Donde no hay menú nativo, SHALL copiar el texto y el link juntos y avisarlo. El link SHALL rearmar la misma lista, con los mismos productos y cantidades.

Con zona y al menos una cadena de la zona con la lista completa, el texto SHALL empezar por el resultado:
- cuántos productos son y la zona de quien comparte;
- hasta 3 cadenas de la zona con la lista completa, de la más barata a la más cara, con su total y, desde la segunda, cuánto más sale que la más barata. Los totales SHALL ser los mismos que muestra la pantalla, sin promos bancarias ni de sucursal;
- si en la zona no se consiguen todos los productos, cuántos se compararon de cuántos;
- si una sola cadena de la zona tiene todo, que es la única, sin ahorro;
- la línea "Precios oficiales (SEPA) del <día de la semana> <día> de <mes>" con la fecha de los datos de la cotización, o "de hoy" si esa fecha es hoy en la Argentina.

Después SHALL ir los productos con su cantidad, hasta 10, y "y N más" si son más. Sin zona, o sin una cadena de la zona con todo, el texto no SHALL nombrar una cadena ganadora ni precios: SHALL decir cuántos productos son y listarlos.

#### Scenario: Compartir desde el celular
- **GIVEN** la zona es Lomas de Zamora y hay cadenas con la lista completa
- **WHEN** el usuario comparte la lista o el resultado desde el celular
- **THEN** el menú nativo recibe el texto del resultado y un link a /lista que rearma los mismos productos y cantidades

#### Scenario: Resultado con tres cadenas
- **GIVEN** la zona es Lomas de Zamora, la lista tiene 12 productos y Carrefour ($ 45.300), Día ($ 47.900), Coto ($ 49.100) y Vea ($ 51.000) los tienen todos, con precios del 06/12/2026
- **WHEN** el usuario toca "Mandar el resultado" el 07/12/2026
- **THEN** el texto dice "Mi compra de 12 productos en Lomas de Zamora", "Carrefour $ 45.300 (la más barata)", "Día $ 47.900 (+$ 2.600)", "Coto $ 49.100 (+$ 3.800)", no nombra a Vea y dice "Precios oficiales (SEPA) del domingo 6 de diciembre"

#### Scenario: Precios de hoy
- **GIVEN** los datos de la cotización son del día de hoy
- **WHEN** el usuario comparte
- **THEN** la línea dice "Precios oficiales (SEPA) de hoy"

#### Scenario: Faltan productos en la zona
- **GIVEN** 2 de los 12 productos no los informa ninguna cadena cerca
- **WHEN** el usuario comparte
- **THEN** el texto dice "comparando 10 de los 12 productos"

#### Scenario: Una sola cadena con todo
- **GIVEN** en la zona solo Carrefour tiene la lista completa
- **WHEN** el usuario comparte
- **THEN** el texto dice "Solo Carrefour tiene todo cerca: $ 45.300" y no dice cuánto se ahorra

#### Scenario: Sin zona
- **GIVEN** el usuario no eligió zona
- **WHEN** toca "Compartir lista"
- **THEN** el texto dice cuántos productos son, los lista y no nombra ninguna cadena ni precio

#### Scenario: Lista larga
- **GIVEN** la lista tiene 14 productos
- **WHEN** el usuario comparte
- **THEN** el texto lista 10 y termina con "y 4 más", y el link rearma los 14

#### Scenario: Compartir desde la computadora
- **GIVEN** el navegador no tiene menú nativo para compartir
- **WHEN** el usuario toca "Compartir lista"
- **THEN** el texto y el link quedan copiados juntos, y la página avisa que se copió

### Requirement: El link de una lista llega con tarjeta
El link de una lista compartida SHALL servirse con una tarjeta que diga que es una lista del súper y cuántos productos tiene.

#### Scenario: Una lista de 8 productos
- **WHEN** WhatsApp pide la vista previa de /lista con 8 productos en el link
- **THEN** la tarjeta dice "Lista del súper · 8 productos"
