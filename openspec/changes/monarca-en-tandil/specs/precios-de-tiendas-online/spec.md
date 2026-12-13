# Spec Delta

## MODIFIED Requirements

### Requirement: Catálogo diario de la tienda online
La ingesta SHALL bajar una vez por día el catálogo entero de la tienda online de cada cadena configurada, aunque SEPA no haya publicado un día nuevo. Para Monarca, el catálogo se pide por páginas de 1.000 a su API pública, hasta la última página. SHALL guardar una fila por producto con código de barras de fabricante y por cada sucursal de la cadena, con el mismo precio y las mismas promos en todas sus sucursales. La carga SHALL ir a la fecha más nueva de SEPA y reemplazar la que hubiera en esa fecha. Si el catálogo no cambió desde la última carga, SHALL NOT cargarse de nuevo ni disparar la transformación.

#### Scenario: Catálogo de Monarca en 4 sucursales
- **GIVEN** la API de Monarca devuelve 7.565 productos en 8 páginas, 7.022 de ellos con EAN de fabricante
- **WHEN** termina la carga del día
- **THEN** el crudo de tiendas online tiene 7.022 filas por cada una de las 4 sucursales de Monarca, todas con el mismo precio por producto

#### Scenario: Día sin SEPA nuevo
- **GIVEN** la última fecha de SEPA es el 10-12, Monarca se cargó el 10-12 y hoy es 13-12 sin día nuevo de SEPA
- **WHEN** corre la ingesta y Monarca cambió precios o promos
- **THEN** reemplaza la carga de Monarca en la fecha 10-12 con el catálogo de hoy y dispara la transformación

#### Scenario: Monarca sin cambios
- **GIVEN** el catálogo de hoy tiene los mismos precios y promos que la última carga
- **WHEN** corre la ingesta
- **THEN** el log dice que Monarca no cambió y no se carga ni se dispara la transformación

#### Scenario: Reintento del mismo día
- **GIVEN** Monarca ya se bajó hoy
- **WHEN** la tarea programada corre de nuevo el mismo día
- **THEN** no vuelve a bajar Monarca

## ADDED Requirements

### Requirement: Falla seguida de una tienda online a la vista
Si la descarga de una tienda online falla o no pasa la validación dos días seguidos, la ingesta SHALL dejar un aviso en Windows además del log, con la cadena y el motivo de la última falla.

#### Scenario: Dos días de API caída
- **GIVEN** ayer la API de Monarca no respondió
- **WHEN** hoy tampoco responde
- **THEN** la ingesta deja un aviso en Windows que nombra a Monarca y el motivo, y SEPA se carga igual
