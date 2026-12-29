# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
