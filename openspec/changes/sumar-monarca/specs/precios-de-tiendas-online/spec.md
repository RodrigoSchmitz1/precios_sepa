## ADDED Requirements

### Requirement: Catálogo diario de la tienda online
La ingesta SHALL bajar una vez por día el catálogo entero de la tienda online de cada cadena configurada. Para Monarca, el catálogo se pide por páginas de 1.000 a su API pública, hasta la última página. SHALL guardar una fila por producto con código de barras de fabricante y por cada sucursal de la cadena, con el mismo precio y las mismas promos en todas sus sucursales.

#### Scenario: Catálogo de Monarca en 4 sucursales
- **GIVEN** la API de Monarca devuelve 7.565 productos en 8 páginas, 7.022 de ellos con EAN de fabricante
- **WHEN** termina la carga del día
- **THEN** el crudo de tiendas online tiene 7.022 filas por cada una de las 4 sucursales de Monarca, todas con el mismo precio por producto

### Requirement: Solo productos que se pueden comparar
SHALL entrar solo un producto cuyo código tenga 8 o 13 dígitos y no empiece con 0 ni con 2. Los códigos internos, los de producto pesable y los vacíos SHALL quedar afuera.

#### Scenario: Productos que quedan afuera
- **GIVEN** la tienda publica "ESPARRAGOS PACK" con código `819`, una bolsa con `0000000917799` y un corte de carne con un código que empieza con 2
- **WHEN** se arma la carga
- **THEN** ninguno de los tres entra al crudo

### Requirement: Mismo formato que SEPA
Cada fila SHALL tener las 13 columnas de `sepa.productos`, con el mismo nombre y significado. El precio de lista es el precio con IVA de la tienda, la marca y la descripción son las de la tienda, y la presentación sale del texto de la tienda, pasado a cantidad y unidad de SEPA. Si no se reconoce la presentación, SHALL quedar `1 UNI`, igual que en Carrefour.

#### Scenario: Presentación reconocida
- **GIVEN** Monarca publica "YERBA SUAVE", marca PLAYADITO, presentación `500grs`, a $2.699
- **WHEN** se arma la fila
- **THEN** la fila queda con precio de lista 2699, cantidad 500 y unidad `GR`

#### Scenario: Presentación con espacio adelante y litros
- **GIVEN** la presentación es ` 1,5lts`
- **WHEN** se arma la fila
- **THEN** la fila queda con cantidad 1.5 y unidad `LT`

### Requirement: Promos vigentes con la convención de SEPA
Una promo vigente en el momento de la descarga SHALL guardarse como precio unitario de promo y leyenda, en los lugares de promo 1 y promo 2 en el orden en que llegan. El precio SHALL ser el que paga por unidad quien cumple la condición. Una promo vencida o que todavía no empezó SHALL quedar afuera.

#### Scenario: Porcentaje simple
- **GIVEN** un producto a $16.990 con 25% de descuento vigente hoy
- **WHEN** se arma la fila
- **THEN** la promo 1 vale 12742.50, con la leyenda que publica la tienda

#### Scenario: NxM
- **GIVEN** un producto a $2.899 con "compra 3 y pagás 2" vigente
- **WHEN** se arma la fila
- **THEN** la promo 1 vale 1932.67 y la leyenda dice la condición

#### Scenario: Promo vencida
- **GIVEN** una promo que terminó ayer
- **WHEN** se arma la fila
- **THEN** la fila queda sin promo

### Requirement: Catálogo incompleto no se carga
Si una descarga trae menos del 80% de los productos de la última descarga buena, SHALL NOT cargarse. Lo mismo vale si a algún producto le faltan código, precio o descripción. En los dos casos, SHALL avisarse en el log de la ingesta y quedar el último día cargado. Una falla de la tienda online SHALL NOT impedir la carga de SEPA, ni al revés.

#### Scenario: La API devuelve la mitad
- **GIVEN** la última descarga buena trajo 7.022 productos y la de hoy trae 3.400
- **WHEN** corre la ingesta
- **THEN** no se carga Monarca, el log lo dice con los dos números y SEPA se carga igual

#### Scenario: La API cambió de forma
- **GIVEN** la respuesta ya no trae el campo del código de barras
- **WHEN** corre la ingesta
- **THEN** no se carga Monarca y el log nombra el campo que falta

### Requirement: La cadena y sus sucursales vienen de seeds
El comercio, la bandera y las sucursales de una cadena de tienda online SHALL definirse en seeds del repo, con nombre comercial, formato `supermercado`, origen `tienda_online`, dirección, localidad, provincia y coordenadas de cada sucursal. El `id_comercio` SHALL estar fuera del rango que usa SEPA. La ingesta SHALL fallar si SEPA empieza a publicar ese número.

#### Scenario: Monarca en la zona de Tandil
- **GIVEN** los seeds con las 4 sucursales de Monarca en Tandil
- **WHEN** alguien elige la zona Tandil
- **THEN** Monarca figura entre las cadenas de su zona y sus 4 sucursales aparecen en el mapa

### Requirement: Compite como un súper regional
Con el interruptor encendido, los precios de Monarca SHALL entrar a Mismo producto, Tu lista, Tu canasta, Más barato, las promos y el mapa con las mismas reglas que una cadena de súper de SEPA. El índice de inflación SHALL NOT cambiar por sumar una cadena sin historia anterior.

#### Scenario: Yerba en Tandil
- **GIVEN** la Playadito de 500 g está a $2.699 en Monarca y a $2.750 en Día
- **WHEN** alguien de Tandil la busca en Mismo producto
- **THEN** Monarca aparece como la más barata de su zona

#### Scenario: Inflación sin cambio
- **GIVEN** el índice del día calculado con el interruptor apagado
- **WHEN** se recalcula con el interruptor encendido
- **THEN** el índice es el mismo

### Requirement: La app dice de dónde sale el precio
Donde la app muestra un precio de una cadena con origen `tienda_online`, SHALL decir que es el precio de su tienda online. El origen SHALL salir del seed y no del nombre de la cadena.

#### Scenario: Detalle de un producto
- **GIVEN** un producto con precio en Monarca
- **WHEN** alguien abre su detalle
- **THEN** junto al precio de Monarca dice "precio de su tienda online"

### Requirement: Interruptor de tiendas online
Mientras `tiendas_online_activas` esté apagado, SHALL NOT haber filas de cadenas de tienda online en ningún mart que lea la API, aunque la ingesta ya las cargue. Encenderlo SHALL bastar para que entren en la corrida siguiente, y apagarlo para que salgan.

#### Scenario: Ingesta antes que pantallas
- **GIVEN** la ingesta ya carga Monarca y el interruptor está apagado
- **WHEN** corre dbt
- **THEN** ningún mart tiene filas de Monarca y el test de interruptor pasa
