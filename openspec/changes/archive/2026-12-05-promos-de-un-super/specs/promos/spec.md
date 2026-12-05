## ADDED Requirements

### Requirement: Cada súper tiene su página de promos
Cada súper con fila en la vidriera SHALL tener una página con todas sus promos cerca de la zona, o en todo el país sin zona, con sus rubros como filtro, el buscador de productos, los dos órdenes de la página Promos y "Avisame" en cada promo. SHALL contar las promos igual que la vidriera: la cantidad de la fila y la de la página SHALL coincidir. La página SHALL tener su propia dirección para compartirla.

#### Scenario: Ver todas las de Día
- **GIVEN** la zona es Caballito y la fila dice "Lo mejor de Día hoy · 312 promos"
- **WHEN** el usuario toca "Ver todas" en esa fila
- **THEN** llega a la página de Día, que dice 312 promos, ordenadas por cantidad de sucursales, y puede filtrar por Almacén

#### Scenario: Una promo de dos banderas del mismo comercio
- **GIVEN** una promo de Carrefour vale en un Carrefour Express a 300 m y en un Carrefour Market a 2 km
- **WHEN** el usuario abre las páginas de los dos súper
- **THEN** la promo aparece solo en la de Carrefour Express, la misma fila donde la cuenta la vidriera

#### Scenario: Un link a un súper que no existe
- **GIVEN** alguien abre la dirección de un súper que no está en los datos
- **WHEN** termina de cargar
- **THEN** lee que no encontramos ese súper y puede volver a la vidriera

### Requirement: Las listas largas de promos siguen solas al bajar
Las listas de promos de las páginas de categoría, de súper y del mapa SHALL mostrarse de a 60 y SHALL agregar las siguientes solas cuando el usuario se acerca al final, sin un pedido nuevo a la API. SHALL quedar un botón para cargar más, para quien navega con teclado o lector de pantalla.

#### Scenario: Recorrer todas las promos de un súper en el celular
- **GIVEN** la página de Día tiene 255 promos
- **WHEN** el usuario baja con el dedo hasta el final
- **THEN** ve las 255 sin tocar ningún botón

## MODIFIED Requirements

### Requirement: Promos abre como vidriera
Promos SHALL abrir con una vidriera y no con el mapa: primero las promos fuertes del día, después filas por categoría y después filas por súper. Cada fila SHALL mostrar pocas promos y la cantidad que hay cerca. Cada fila de categoría SHALL llevar con "Ver todas" a su página, y cada fila de súper SHALL llevar con "Ver todas" a la página de ese súper.

#### Scenario: Primera pantalla en el celular
- **GIVEN** la zona es "Caballito, CABA" y el usuario abre Promos en un teléfono de 390 px
- **WHEN** termina de cargar
- **THEN** ve las promos fuertes del día antes que cualquier mapa
- **AND** el mapa no se cargó

#### Scenario: Una fila por categoría
- **GIVEN** cerca de la zona hay promos de Almacén
- **WHEN** el usuario baja por la vidriera
- **THEN** ve la fila "Almacén" con la cantidad de promos cerca, sus mejores promos y "Ver todas"

#### Scenario: Una fila por súper con Ver todas
- **GIVEN** cerca de la zona hay promos de Día
- **WHEN** el usuario baja a las filas por súper
- **THEN** ve la fila de Día con sus mejores promos y "Ver todas", que lleva a la página de Día y no al mapa

### Requirement: La vidriera no consulta BigQuery
Armar la vidriera, las páginas de categoría y las páginas de cada súper SHALL resolverse con los datos que la API ya tiene en memoria, sin una consulta a BigQuery por pedido.

#### Scenario: Cien visitas en zonas distintas
- **GIVEN** cien personas abren la vidriera desde zonas distintas
- **WHEN** el sitio arma cada vidriera
- **THEN** no se ejecuta ninguna consulta nueva en BigQuery
