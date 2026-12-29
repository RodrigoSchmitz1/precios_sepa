# fotos-de-producto Specification

## Purpose
Mostrar la foto de cada producto en Mi compra, Más barato y Mis gastos sin que el celular le cuente a un tercero qué productos mira: la API busca la foto en los catálogos de los súper y después en Open Food Facts, una vez por producto, la guarda en memoria y la sirve con caché; si no hay foto se ve un ícono, y la fuente se atribuye.

## Requirements

### Requirement: Foto de un producto por su código
`GET /api/fotos/{id_producto}` SHALL devolver la foto chica del producto, buscada por su código de barras primero en los catálogos públicos de los supermercados y, si ninguno la tiene, en Open Food Facts. Una foto de catálogo SHALL aceptarse solo si el código del producto en el catálogo es igual al pedido. Si ninguna fuente tiene foto, SHALL responder 404. El código SHALL tener solo dígitos, de 8 a 14; otro valor SHALL responder 422 sin consultar a nadie.

#### Scenario: Un producto con foto
- **GIVEN** alguna fuente tiene la foto del aceite Cocinero 1,5 l
- **WHEN** alguien pide `/api/fotos/7790060023684`
- **THEN** recibe la imagen

#### Scenario: Un producto que está en el catálogo de un súper
- **GIVEN** el catálogo de Carrefour tiene el arroz de código 7790070433114 y Open Food Facts no
- **WHEN** alguien pide `/api/fotos/7790070433114`
- **THEN** recibe la miniatura del catálogo de Carrefour

#### Scenario: Un producto que solo está en Open Food Facts
- **GIVEN** ningún catálogo de los súper tiene el producto y Open Food Facts sí
- **WHEN** alguien pide su foto
- **THEN** recibe la foto de Open Food Facts

#### Scenario: El catálogo devuelve otro producto
- **GIVEN** el catálogo responde con un producto cuyo código no es el pedido
- **WHEN** alguien pide la foto
- **THEN** esa foto no se usa y se sigue con la próxima fuente

#### Scenario: Un código inválido
- **WHEN** alguien pide `/api/fotos/abc`
- **THEN** recibe 422 y la API no consulta a nadie

### Requirement: Las fotos se guardan y no exponen al usuario
La API SHALL pedir cada foto una sola vez por instancia y guardarla en memoria, junto con el "no tiene foto". SHALL responder con una caché larga para que el navegador no la vuelva a pedir. El celular del usuario NO SHALL conectarse con los catálogos de los súper ni con Open Food Facts. Si alguna fuente no respondió, la API NO SHALL guardar el "no tiene foto". Servir fotos NO SHALL consultar BigQuery.

#### Scenario: Dos pedidos del mismo producto
- **WHEN** dos usuarios piden la foto del mismo producto
- **THEN** la API busca en las fuentes una sola vez

#### Scenario: Una fuente que no responde
- **GIVEN** el catálogo de Carrefour no responde y las demás fuentes no tienen el producto
- **WHEN** alguien pide la foto
- **THEN** no recibe foto, y el próximo pedido vuelve a buscar

### Requirement: Fotos livianas y con reemplazo
Las fotos SHALL cargarse a medida que entran en pantalla, con su tamaño reservado para que la página no salte, y SHALL pesar como una miniatura, no como la foto grande del catálogo. Las promos destacadas de Inicio SHALL poder pedir una foto mediana, de hasta 480 px de lado. Si un producto no tiene foto o la foto falla, SHALL verse un ícono en el mismo lugar. Las pantallas con fotos SHALL nombrar como fuentes a los catálogos de los supermercados y a Open Food Facts.

#### Scenario: Sin foto
- **GIVEN** un producto que no tiene foto en ninguna fuente
- **WHEN** aparece en Mi compra
- **THEN** se ve un ícono del mismo tamaño y la fila no se mueve

#### Scenario: La foto de un catálogo es chica
- **WHEN** la API sirve una foto tomada del catálogo de un súper sin pedir otro tamaño
- **THEN** es una miniatura de 160 px de lado como máximo, no la foto original de cientos de KB

#### Scenario: La foto mediana
- **WHEN** Inicio pide la foto mediana de una promo destacada
- **THEN** recibe la misma foto, de 480 px de lado como máximo

#### Scenario: Un tamaño inventado
- **WHEN** alguien pide una foto de 3000 px
- **THEN** recibe 422 y la API no consulta a nadie

### Requirement: Los productos que se pesan no llevan foto
Un código que empieza con 2 y tiene 13 dígitos es un código interno de la cadena (fiambres, carnes, verduras que se pesan). La API SHALL responder 404 sin consultar a ninguna fuente, porque el mismo número puede ser otro producto en otra cadena.

#### Scenario: Achuras por kilo
- **WHEN** alguien pide `/api/fotos/2509275000008`
- **THEN** recibe 404 y la API no consulta a nadie

### Requirement: El producto recortado de las destacadas
En las promos destacadas de Inicio, el producto SHALL verse sin el fondo blanco de la foto y sin los carteles de medida que agregan los catálogos, con un borde blanco fino. Si el recorte no es confiable, SHALL verse la foto entera sobre una tarjeta blanca: NO SHALL mostrarse un producto cortado, con huecos o sin una parte. El recorte SHALL hacerse sin mandar la foto ni el producto a terceros, y NO SHALL trabar la pantalla.

#### Scenario: Botella con cartel
- **GIVEN** la foto trae la botella y al lado un cartel que dice "900 mL"
- **WHEN** aparece como destacada
- **THEN** se ve la botella recortada, sin el cartel

#### Scenario: Cartel encima del producto
- **GIVEN** el cartel tapa una esquina del paquete de pañales
- **WHEN** aparece como destacada
- **THEN** se ve la foto entera sobre una tarjeta blanca, con el cartel

#### Scenario: Envase blanco
- **GIVEN** un envase blanco sobre fondo blanco, del que no se distingue el contorno
- **WHEN** aparece como destacada
- **THEN** se ve la foto entera sobre una tarjeta blanca

#### Scenario: Foto con fondo de color
- **GIVEN** una foto de Open Food Facts sacada sobre una mesa
- **WHEN** aparece como destacada
- **THEN** se ve entera sobre una tarjeta blanca

#### Scenario: Teléfono que no puede recortar
- **GIVEN** un navegador viejo que no puede hacer el recorte
- **WHEN** abre Inicio
- **THEN** ve las fotos enteras sobre tarjetas blancas y todo lo demás igual
