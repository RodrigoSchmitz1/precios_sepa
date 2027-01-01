## MODIFIED Requirements

### Requirement: Movimiento en Comunidad
En la Comunidad real, nada SHALL moverse sin que la persona toque algo, y SHALL NOT haber fondos borrosos. Al seguir una marca, su producto SHALL poder apoyarse en el estante en hasta 0,3 segundos. En la demostración, la pared SHALL poder moverse sola mientras se ve, el premio SHALL poder armarse por piezas, con rebote, en hasta 1,2 segundos, una vez por apertura, y la confirmación de un video sumado SHALL durar hasta 1,5 segundos.

#### Scenario: Comunidad con "Reducir movimiento"
- **GIVEN** el teléfono tiene "Reducir movimiento"
- **WHEN** la persona sigue una marca
- **THEN** el producto aparece en el estante, sin desplazarse

#### Scenario: Volver mientras se arma el premio
- **WHEN** la persona toca "Volver" antes de que el premio termine de armarse
- **THEN** el desafío se cierra en el momento

#### Scenario: Pedir a varias marcas seguidas
- **WHEN** la persona pide un desafío a tres marcas, una tras otra
- **THEN** cada una queda marcada en el momento, sin esperar un movimiento

## REMOVED Requirements

### Requirement: El color de una marca sale de su producto
**Reason**: las marcas se ven sobre el estante de Changuito, igual que en Ofertas.
**Migration**: el nombre se sigue leyendo antes de que llegue la foto, y nada se mueve cuando llega: está en "Tus marcas primero" de `marcas`.
