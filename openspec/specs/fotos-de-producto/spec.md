# fotos-de-producto Specification

## Purpose
Mostrar la foto de cada producto en Mi compra, Más barato y Mis gastos sin que el celular le cuente a un tercero qué productos mira: la API pide la foto a Open Food Facts una vez por producto, la guarda en memoria y la sirve con caché; si no hay foto se ve un ícono, y la fuente se atribuye.

## Requirements

### Requirement: Foto de un producto por su código
`GET /api/fotos/{id_producto}` SHALL devolver la foto chica del producto, tomada de Open Food Facts por su código de barras. Si Open Food Facts no tiene foto, SHALL responder 404. El código SHALL tener solo dígitos, de 8 a 14; otro valor SHALL responder 422 sin consultar a nadie.

#### Scenario: Un producto con foto
- **GIVEN** Open Food Facts tiene la foto del aceite Cocinero 1,5 l
- **WHEN** alguien pide `/api/fotos/7790060023684`
- **THEN** recibe la imagen

#### Scenario: Un código inválido
- **WHEN** alguien pide `/api/fotos/abc`
- **THEN** recibe 422 y la API no consulta a Open Food Facts

### Requirement: Las fotos se guardan y no exponen al usuario
La API SHALL pedir cada foto a Open Food Facts una sola vez por instancia y guardarla en memoria, junto con el "no tiene foto". SHALL responder con una caché larga para que el navegador no la vuelva a pedir. El celular del usuario NO SHALL conectarse con Open Food Facts. Servir fotos NO SHALL consultar BigQuery.

#### Scenario: Dos pedidos del mismo producto
- **WHEN** dos usuarios piden la foto del mismo producto
- **THEN** la API consulta a Open Food Facts una sola vez

### Requirement: Fotos livianas y con reemplazo
Las fotos SHALL cargarse a medida que entran en pantalla, con su tamaño reservado para que la página no salte. Si un producto no tiene foto o la foto falla, SHALL verse un ícono en el mismo lugar. Las pantallas con fotos SHALL nombrar a Open Food Facts como fuente.

#### Scenario: Sin foto
- **GIVEN** un producto que Open Food Facts no tiene
- **WHEN** aparece en Mi compra
- **THEN** se ve un ícono del mismo tamaño y la fila no se mueve
