# Spec Delta

## ADDED Requirements

### Requirement: Los precios por producto no hacen esperar de más en frío
En una instancia recién levantada, con los índices del día ya guardados, la portada a 375 px SHALL mostrar la búsqueda de productos en menos de 20 s y la canasta por cadena en menos de 22 s, contados desde que se pide la página y sin empeorar los umbrales del HTML y de las promos.

#### Scenario: Medición en frío
- **WHEN** se mide en frío una revisión cuyos índices del día ya están guardados
- **THEN** informa el tiempo de la búsqueda y de la canasta por cadena, y falla si alguno supera su umbral

### Requirement: Un índice guardado nunca muestra datos viejos
La API SHALL usar un índice guardado solo si lo armó la misma revisión desplegada y las tablas de origen no cambiaron desde entonces. Si no puede comprobarlo o leerlo, MUST armar el índice desde los marts, con la misma respuesta y sin error. Guardar y leer índices MUST NOT disparar consultas en BigQuery.

#### Scenario: Mismos datos, mismas respuestas
- **WHEN** una instancia carga un índice guardado
- **THEN** la búsqueda, el detalle y la canasta responden igual que si lo hubiera armado

#### Scenario: Llegaron datos nuevos
- **GIVEN** un índice guardado antes de la última corrida del pipeline
- **WHEN** arranca una instancia
- **THEN** lo descarta, arma el índice con los datos nuevos y lo guarda

#### Scenario: El almacenamiento falla
- **WHEN** no hay índice guardado, está dañado o el almacenamiento no contesta
- **THEN** los pedidos se responden como hoy y el motivo queda en los logs
