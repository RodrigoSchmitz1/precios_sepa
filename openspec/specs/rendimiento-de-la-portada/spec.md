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
El proyecto SHALL tener una medición repetible del tiempo de la portada en producción, en frío (primera visita a una instancia nueva) y en caliente, a 375 px y en escritorio. Con la API ya caliente, la portada SHALL mostrar las promos del día en menos de 2,5 s. La medición en frío SHALL informar cada pedido de la API con su tiempo, y la API SHALL dejar en sus logs cuánto tardó cada etapa del arranque (importar, conectar, cada carga de mart y cada índice).

#### Scenario: Medición después de un deploy
- **WHEN** se corre la medición contra producción después de desplegar
- **THEN** informa, para cada pedido de la API de la portada, cuánto tardó, y falla si las promos del día tardan más que el umbral

#### Scenario: Medición en frío
- **WHEN** se corre la medición en frío contra una revisión que todavía no recibió visitas
- **THEN** informa el tiempo del HTML, de las promos del día y de cada pedido de la API, y falla si el HTML o las promos superan los umbrales de la primera visita

#### Scenario: Etapas del arranque en los logs
- **WHEN** una instancia nueva termina de cargar sus índices
- **THEN** sus logs muestran una línea por etapa con su duración en segundos, que se puede leer sin acceso a la consola de la instancia

### Requirement: El mapa no se descarga en la portada
La portada SHALL abrir sin descargar la biblioteca del mapa ni sus teselas. El mapa SHALL cargarse solo en las pantallas que lo muestran.

#### Scenario: Abrir la portada
- **WHEN** un visitante abre la portada
- **THEN** no se pide ningún archivo de Leaflet ni ninguna tesela de mapa

### Requirement: La primera visita a una instancia nueva no espera de más
En una instancia de la API recién levantada, la portada SHALL mostrar su HTML en menos de 5 s y las promos del día en menos de 10 s, medido a 375 px contra producción. La instancia SHALL aceptar pedidos sin esperar a que terminen de cargarse los marts; mientras cargan, los pedidos que no los necesitan SHALL responder enseguida. Ningún ajuste para cumplirlo SHALL dejar instancias prendidas sin tráfico ni disparar consultas a BigQuery que consuman la cuota.

#### Scenario: Primera visita después de un deploy
- **GIVEN** una revisión recién desplegada que todavía no recibió visitas
- **WHEN** se abre la portada a 375 px
- **THEN** el HTML llega en menos de 5 s y las promos del día se ven en menos de 10 s

#### Scenario: Pedidos que no usan marts durante la carga
- **GIVEN** una instancia que todavía está cargando los índices del arranque
- **WHEN** llega un pedido que no depende de esos índices (por ejemplo, el HTML de la página o un archivo estático)
- **THEN** responde en menos de 500 ms en el servidor

#### Scenario: Varios pedidos en frío a la vez
- **GIVEN** una instancia recién levantada
- **WHEN** llegan juntos los pedidos de la portada que necesitan distintos marts
- **THEN** cada mart se carga una sola vez y ninguno de esos pedidos tarda más que la suma de cargar los marts que pide, en orden

### Requirement: La página no espera a que la API termine de cargar
En una instancia recién levantada, el HTML y los archivos del sitio SHALL servirse sin esperar a que la API termine de cargar sus bibliotecas de datos. Un pedido a `/api` que llegue mientras tanto SHALL esperar y responder igual que en una instancia ya cargada, sin errores por haber llegado antes. Si la API no puede cargar, la instancia SHALL dejar de atender para que se reemplace, en vez de seguir sirviendo una página sin datos.

#### Scenario: La página durante la carga
- **GIVEN** una instancia cuyo proceso arrancó y todavía está cargando la API
- **WHEN** llega un pedido de la portada o de uno de sus archivos
- **THEN** responde sin esperar a la API, con la misma tarjeta para compartir y los mismos encabezados de caché que después

#### Scenario: Un pedido a la API antes de tiempo
- **GIVEN** la API todavía no terminó de cargar
- **WHEN** llega un pedido a `/api/promos/vidriera`
- **THEN** espera y responde 200 con las promos

#### Scenario: La API no carga
- **GIVEN** la API falla al cargar
- **WHEN** ocurre la falla
- **THEN** el proceso termina con error y el motivo queda en los logs

### Requirement: Las promos sin zona no esperan a que la API cargue
Una instancia nueva SHALL responder el pedido de la vidriera sin zona con la
última vidriera guardada, sin esperar los datos en memoria, siempre que sea de la
fecha de hoy en la Argentina y la haya calculado la misma versión desplegada. En
cualquier otro caso el pedido MUST responderse como hasta ahora, sin error.

#### Scenario: Hay una vidriera de hoy
- **WHEN** alguien sin zona entra a una instancia nueva y hay una vidriera
  guardada para hoy
- **THEN** recibe las promos antes de que la API termine de cargar, con el mismo
  contenido que habría calculado con esos datos

#### Scenario: La guardada no sirve
- **WHEN** no hay vidriera guardada, es de otra fecha o de otra versión, o el
  almacenamiento no contesta en 2 s
- **THEN** el pedido espera a la API y responde 200 como antes

#### Scenario: Con zona
- **WHEN** el pedido trae latitud y longitud
- **THEN** se calcula para esa zona, como hasta ahora

#### Scenario: La API ya tiene la suya
- **WHEN** la instancia ya calculó la vidriera
- **THEN** responde la de la memoria y no la guardada

### Requirement: La vidriera guardada se renueva sola
El sistema SHALL guardar la vidriera sin zona cada vez que calcula una distinta
de la guardada, y el proceso diario de datos MUST pedirla al terminar. Guardarla
MUST NOT disparar consultas en BigQuery, y si falla la respuesta no cambia.

#### Scenario: Llegan datos nuevos
- **WHEN** el proceso diario termina
- **THEN** pide la vidriera y queda guardada la de hoy y la de mañana

#### Scenario: No se puede guardar
- **WHEN** el almacenamiento rechaza la escritura
- **THEN** el pedido responde igual y queda el motivo en el registro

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
