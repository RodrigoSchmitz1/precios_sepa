# Spec Delta

## ADDED Requirements

### Requirement: El movimiento del changuito
El changuito es el efecto protagonista de Mi compra y la única excepción de esa pantalla a los límites de "Movimiento medido": los productos SHALL poder caer y acomodarse durante hasta 3 segundos, y después quedar quietos sin gastar batería. Los renglones y los precios SHALL NOT moverse solos ni rebotar. Con "Reducir movimiento" los productos SHALL aparecer ya acomodados. Ninguna caída SHALL impedir tocar.

#### Scenario: Reducir movimiento
- **GIVEN** el teléfono tiene "Reducir movimiento"
- **WHEN** la persona abre Mi compra o tacha un producto
- **THEN** el changuito aparece ya acomodado, sin caídas ni recorrido

#### Scenario: Todo quieto
- **WHEN** los productos terminan de acomodarse
- **THEN** la pantalla deja de dibujar hasta el próximo cambio

#### Scenario: Tocar mientras caen
- **WHEN** la persona suma otro producto antes de que el anterior termine de caer
- **THEN** se suma en el momento

#### Scenario: Salir de la pantalla
- **WHEN** el changuito queda fuera de la vista o la app pasa a segundo plano
- **THEN** deja de dibujar
