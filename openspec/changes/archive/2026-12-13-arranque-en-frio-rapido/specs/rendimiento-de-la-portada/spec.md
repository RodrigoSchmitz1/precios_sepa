# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
