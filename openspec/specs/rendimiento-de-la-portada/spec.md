# rendimiento-de-la-portada Specification

## Purpose
Define cuánto puede tardar la portada de Changuito en mostrar sus promos en la primera visita, y qué cálculos se hacen antes de que llegue el visitante para cumplirlo.

## Requirements

### Requirement: La vidriera de promos está lista antes de la primera visita
La API SHALL calcular la vidriera nacional de promos y las filas de cada súper sin zona apenas tiene el índice de promos del día, sin esperar a que un visitante las pida. Mientras ese cálculo corre, la API SHALL seguir respondiendo los demás pedidos.

#### Scenario: Instancia recién arrancada
- **GIVEN** una instancia de la API que acaba de arrancar y ya cargó el índice de promos
- **WHEN** llega el primer pedido de `/api/promos/vidriera` sin zona
- **THEN** la respuesta sale de lo ya calculado y tarda menos de 500 ms en el servidor

#### Scenario: Cambia el día
- **GIVEN** la vidriera calculada para el día anterior
- **WHEN** cambia la fecha en la Argentina o llega un índice nuevo
- **THEN** la API recalcula la vidriera en segundo plano y, mientras tanto, sigue sirviendo la anterior

### Requirement: Tiempo de la portada medido en cada deploy
El proyecto SHALL tener una medición repetible del tiempo de la portada en producción, en frío (primera visita a una instancia nueva) y en caliente, a 375 px y en escritorio. Con la API ya caliente, la portada SHALL mostrar las promos del día en menos de 2,5 s.

#### Scenario: Medición después de un deploy
- **WHEN** se corre la medición contra producción después de desplegar
- **THEN** informa, para cada pedido de la API de la portada, cuánto tardó, y falla si las promos del día tardan más que el umbral

### Requirement: El mapa no se descarga en la portada
La portada SHALL abrir sin descargar la biblioteca del mapa ni sus teselas. El mapa SHALL cargarse solo en las pantallas que lo muestran.

#### Scenario: Abrir la portada
- **WHEN** un visitante abre la portada
- **THEN** no se pide ningún archivo de Leaflet ni ninguna tesela de mapa
