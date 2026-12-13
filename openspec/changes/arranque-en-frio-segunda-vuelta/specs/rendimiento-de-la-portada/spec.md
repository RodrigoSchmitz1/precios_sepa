# Spec Delta

## ADDED Requirements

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
