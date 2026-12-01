## MODIFIED Requirements

### Requirement: Página de privacidad
El sitio SHALL tener una página `/privacidad` que diga quién es el responsable y su contacto, qué datos quedan solo en el teléfono, qué pasa con las fotos de tickets (las lee Google Gemini en Estados Unidos; Changuito no las guarda; Google puede conservarlas un tiempo limitado solo para detectar abusos; los datos personales se descartan), cómo funcionan los datos anónimos, qué registran los servidores y por cuánto tiempo, y cómo pedir acceso, rectificación o supresión, con la leyenda de la AAIP como órgano de control. Lo que todavía esté apagado SHALL decir que todavía no está activo.

#### Scenario: Leer la página
- **WHEN** alguien abre `/privacidad`
- **THEN** ve el nombre del responsable, el mail de contacto, las secciones de teléfono, fotos, datos anónimos, registros del servidor y derechos, y la leyenda de la AAIP

#### Scenario: Lo que pasa con la foto
- **WHEN** alguien lee la sección de fotos
- **THEN** lee que Changuito no guarda la foto y que Google puede conservarla un tiempo para detectar abusos, sin la frase "no se guarda en ningún lado"

## ADDED Requirements

### Requirement: Tu compra no viaja en la dirección
Ningún pedido de la app a la API SHALL llevar en la dirección (la URL) la lista de productos de la persona junto con su zona: esos datos SHALL ir en el cuerpo de un `POST`, que no queda en los registros del servidor. Las promos de los productos de la lista SHALL pedirse con `POST /api/promos/productos`.

#### Scenario: Las promos de la lista
- **GIVEN** el usuario tiene 12 productos en la lista y la zona es Palermo
- **WHEN** Mi compra pide las promos cerca de esos productos
- **THEN** el pedido es un `POST` con los productos y la zona en el cuerpo, y la dirección no los incluye
