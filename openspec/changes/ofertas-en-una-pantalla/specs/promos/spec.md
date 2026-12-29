# Spec Delta

## ADDED Requirements

### Requirement: Ofertas del celular en una sola pantalla
En el celular, `/ofertas` SHALL mostrar en una sola página el súper elegido y sus góndolas, una debajo de la otra, con las ofertas de mayor descuento primero. Cada góndola SHALL mostrar 4 y desplegar el resto en el lugar. Al bajar, una barra fija SHALL decir el súper y la góndola que se está viendo, y permitir saltar a otra. Estas reglas SHALL reemplazar en el celular a la vidriera, a las páginas de categoría y a la de cada súper.

#### Scenario: Saltar a una góndola
- **WHEN** la persona toca "Lácteos"
- **THEN** la página baja hasta Lácteos y la barra fija lo marca

#### Scenario: Ver todas
- **GIVEN** Carnes tiene 27 ofertas
- **WHEN** toca "Ver las 27"
- **THEN** aparecen las 27 en el lugar, sin perder la posición

#### Scenario: Un link de antes
- **WHEN** alguien abre `/promos/super/dia` o `/promos/limpieza` en el celular
- **THEN** ve la pantalla de Ofertas en Día, o en la góndola Limpieza

### Requirement: Las ofertas son de una sucursal
Con zona, elegir un súper SHALL mostrar solo las ofertas vigentes de una sucursal: la más cercana a menos de 3 km, con su dirección, su distancia y su cantidad. La persona SHALL poder elegir otra. "Todos" SHALL juntar la sucursal más cercana de cada súper, con cada producto una sola vez, al menor precio. La cantidad de cada góndola SHALL ser la de las ofertas que se pueden desplegar.

#### Scenario: Express en Almagro
- **GIVEN** la sucursal más cercana de Express tiene 55 ofertas y todas las de la zona suman 702
- **WHEN** la persona toca "Express"
- **THEN** lee la dirección de esa sucursal y 55 ofertas

#### Scenario: Una promo que también está en otra bandera
- **GIVEN** una promo vale en el Market elegido y en un Express más cercano
- **WHEN** la persona mira Market
- **THEN** la promo aparece

#### Scenario: El mismo producto en dos súper
- **GIVEN** una leche está en oferta en Día a $ 1.900 y en Market a $ 1.970
- **WHEN** la persona mira "Todos"
- **THEN** ve la leche una vez, en Día a $ 1.900

#### Scenario: Sin zona
- **WHEN** la persona sin zona abre Ofertas en el celular
- **THEN** se le pide la zona y ve las promos fuertes de todo el país, sin nombrar una sucursal

### Requirement: La etiqueta de una oferta
Cada oferta del celular SHALL mostrar foto, nombre, precio, descuento y precio anterior; en "Todos", el súper y la distancia. SHALL decir lo que cambia la compra, como llevar varias o un horario. Tocarla SHALL abrir su ficha, con sucursal, vigencia si se informa, evidencia y "Avisame". Las etiquetas SHALL NOT moverse solas.

#### Scenario: Sin foto
- **GIVEN** la papa por kilo no tiene foto
- **WHEN** aparece en Verdulería
- **THEN** se ve su nombre en letra grande, en el mismo espacio que una foto

#### Scenario: Llevando dos
- **GIVEN** la oferta es "2do al 70%"
- **WHEN** aparece en su góndola
- **THEN** la etiqueta lo dice sin abrir la ficha

### Requirement: Sumar una oferta a Mi compra
Cada oferta con código SHALL tener un botón que la suma a Mi compra en un toque y muestra que ya está; tocarlo de nuevo SHALL sacarla. El producto SHALL poder saltar hasta Mi compra en hasta 500 ms, sin impedir otro toque. Con "Reducir movimiento" SHALL cambiar solo el botón y el contador.

#### Scenario: Sumar dos seguidas
- **WHEN** la persona suma dos ofertas seguidas
- **THEN** las dos quedan en Mi compra y el contador lo dice

### Requirement: Lo que comprás va primero
Si la compra habitual de Mis gastos tiene productos en oferta en lo elegido, el celular SHALL mostrarlos primero, como "Lo que comprás". Sin ninguno SHALL NOT quedar un hueco. Los productos SHALL NOT viajar en la dirección del pedido ni guardarse en el servidor.

#### Scenario: Carga tickets
- **GIVEN** la persona compra seguido una leche que hoy está en oferta en Express
- **WHEN** abre Express
- **THEN** la ve primero, en "Lo que comprás"

#### Scenario: Recién llega
- **WHEN** entra alguien sin tickets
- **THEN** la primera góndola es Almacén

### Requirement: Buscar adentro de Ofertas
En el celular, buscar SHALL filtrar las ofertas de lo elegido sin salir de la pantalla, con las reglas del buscador de promos. Sin resultados SHALL decirlo y ofrecer buscar en todos los súper y en Mi compra.

#### Scenario: Nada en este súper
- **GIVEN** Market no tiene ofertas de yerba y Día sí
- **WHEN** la persona busca "yerba" en Market y toca "Buscar en todos los súper"
- **THEN** ve la oferta de Día

### Requirement: Elegir la sucursal en el mapa
En el celular, el mapa de Ofertas SHALL mostrar las sucursales del súper elegido con su cantidad de ofertas y una lista de las más cercanas. Elegir una SHALL volver a Ofertas con lo de esa sucursal, sin cambiar la zona. La elección SHALL durar la visita. El mapa SHALL NOT descargarse antes de abrirlo.

#### Scenario: Otra sucursal
- **WHEN** la persona elige el Market de Av. Rivadavia 3221
- **THEN** ve las ofertas de ese local y su zona sigue siendo Almagro

### Requirement: El banco de hoy en una línea
Con un súper elegido, el celular SHALL decir, en Inicio y en Ofertas, la mejor promo bancaria de hoy en esa cadena, solo de las tarjetas marcadas si hay alguna, con su tope y lo que pide para valer. SHALL preferir las que sirven para toda la compra en la sucursal. Tocarla SHALL mostrar las de ese súper en la semana, sin las vencidas para cada día. Sin promo SHALL NOT mostrarse.

#### Scenario: Viernes en Día
- **GIVEN** hoy Día tiene 20 % con MODO hasta $ 20.000
- **WHEN** la persona elige Día
- **THEN** lee "Hoy 20% con MODO, hasta $ 20.000"

#### Scenario: Lunes en Inicio, con una condición
- **GIVEN** hoy Día tiene 20 % con Cuenta DNI, solo con Visa crédito vinculada
- **WHEN** la persona abre Inicio con Día elegido
- **THEN** lee "Hoy 20% con Cuenta DNI" y, debajo, que es con Visa crédito vinculada

### Requirement: Las ofertas de una sucursal no consultan BigQuery
Las ofertas de una sucursal SHALL salir de los datos en memoria de la API, sin una consulta a BigQuery por pedido.

#### Scenario: Cien visitas
- **WHEN** cien personas eligen sucursales distintas
- **THEN** no se ejecuta ninguna consulta nueva
