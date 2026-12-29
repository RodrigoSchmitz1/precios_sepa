# Spec Delta

## MODIFIED Requirements

### Requirement: Movimiento en Comunidad
En Comunidad, la pared SHALL poder moverse sola mientras se ve, y SHALL ser lo único que se mueve sin que la persona toque algo. Al pedir un desafío, el producto SHALL poder caer y rebotar en hasta 0,8 segundos. En la demostración, el premio SHALL poder armarse por piezas, con rebote, en hasta 1,2 segundos, una vez por apertura, y la confirmación de un video sumado SHALL durar hasta 1,5 segundos.

#### Scenario: Comunidad con "Reducir movimiento"
- **GIVEN** el teléfono tiene "Reducir movimiento"
- **WHEN** la persona entra a Comunidad y abre un desafío
- **THEN** la pared está quieta y el premio aparece armado

#### Scenario: Volver mientras se arma el premio
- **WHEN** la persona toca "Volver" antes de que el premio termine de armarse
- **THEN** el desafío se cierra en el momento

#### Scenario: Pedir a varias marcas seguidas
- **WHEN** la persona toca otra marca mientras el producto anterior cae
- **THEN** cae el nuevo en el momento, y las dos quedan pedidas

## ADDED Requirements

### Requirement: El color de una marca sale de su producto
En Comunidad, el fondo de cada marca SHALL salir del color de su envase, corregido para que el nombre tenga un contraste de al menos 4,5 a 1. Mientras la foto no cargó, o si no tiene un color claro, SHALL usarse un color de Changuito. El nombre SHALL leerse antes de que llegue la foto, y SHALL NOT moverse cuando llega.

#### Scenario: Envase amarillo
- **WHEN** la persona ve Playadito, de envase amarillo
- **THEN** el nombre está en tinta oscura y se lee

#### Scenario: La foto tarda
- **GIVEN** la conexión es lenta
- **WHEN** la persona abre Marcas
- **THEN** lee los nombres enseguida, y las fotos y los colores llegan sin mover nada
