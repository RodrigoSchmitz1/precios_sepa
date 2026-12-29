# promos Specification

## Purpose
Mostrar los descuentos vigentes que publican las cadenas, empezando por los que
el usuario tiene cerca.

## Requirements

### Requirement: Promos arranca en tu zona
Con una zona elegida, la vidriera de Promos, el mapa cuando se abre y las páginas de categoría SHALL mostrar las promos cerca de esa zona, y el mapa SHALL abrir centrado en ella. Sin zona, la vidriera SHALL mostrar las promos de todo el país e invitar a elegir la zona.

#### Scenario: Abrir promos con zona
- **GIVEN** la zona es "Palermo, CABA"
- **WHEN** el usuario abre Promos
- **THEN** la vidriera muestra promos de sucursales cerca de Palermo
- **AND** si toca "Ver en el mapa", el mapa está centrado en Palermo y la lista muestra las promos de esa zona

#### Scenario: Abrir promos sin zona
- **GIVEN** el usuario no eligió zona
- **WHEN** abre Promos
- **THEN** ve la vidriera con promos de todo el país y una línea que lo invita a elegir su zona para ver las de cerca

### Requirement: Mover el mapa no cambia la zona
Mover el mapa o buscar otro lugar desde el mapa SHALL cambiar lo que se ve en
Promos, pero no la zona del usuario.

#### Scenario: Mirar promos de otro lado
- **GIVEN** la zona es "Palermo, CABA"
- **WHEN** el usuario arrastra el mapa hasta Belgrano
- **THEN** ve las promos de Belgrano, y el encabezado sigue diciendo "Palermo, CABA"

### Requirement: Las promos de tu lista, cerca de tu zona
Con una zona elegida, Tu lista SHALL mostrar debajo de cada producto, en un renglón, la mejor promo vigente en una sucursal cercana, siempre que lo deje más barato que la cadena más barata de la zona. Lo mismo SHALL valer en su ficha y en el detalle, con todos los datos de la promo.

#### Scenario: Un producto de la lista en promo cerca
- **GIVEN** la zona es "Palermo, CABA" y la lista tiene Levité manzana 2,25 L
- **AND** la cadena más barata de la zona la vende a $ 3.500 y un Día a menos de 3 km tiene una promo de 35% a $ 2.470 hasta el 23/11
- **WHEN** el usuario abre Tu lista
- **THEN** debajo de Levité ve "En Día, $ 2.470 hasta el 23/11"
- **AND** en su ficha ve además el 35 %, la dirección y el sello de evidencia

#### Scenario: Una promo que no conviene
- **GIVEN** la zona es "Lomas de Zamora, Buenos Aires" y la lista tiene un café que Maxi vende a $ 5.989
- **AND** un Carrefour cercano lo tiene en promo a $ 6.383
- **WHEN** el usuario abre Tu lista
- **THEN** el café no muestra ninguna promo

#### Scenario: Ninguna promo cerca
- **GIVEN** la zona elegida y ningún producto de la lista en promo cerca
- **WHEN** el usuario abre Tu lista
- **THEN** no ve ningún bloque de promos ni una línea que diga "0 productos en promo"

### Requirement: Una promo dice dónde, cuánto y hasta cuándo
Cada promo de la ficha o del detalle de un producto SHALL decir la cadena, la dirección de la sucursal más cercana, el precio, el descuento, hasta cuándo vale si la cadena lo informa, si pide llevar más de una unidad y su nivel de evidencia, con los mismos textos que Promos. En el renglón de Tu lista SHALL decir la cadena, el precio y hasta cuándo. Una promo vencida SHALL NOT mostrarse.

#### Scenario: Promo vencida
- **GIVEN** hoy es 18/11 y la única promo cercana de un producto dice "válida hasta 17/11/2026"
- **WHEN** el usuario abre Tu lista
- **THEN** ese producto no muestra promo

#### Scenario: Promo sin fecha
- **GIVEN** una promo de Día dice "hasta agotar stock" sin fecha
- **WHEN** se muestra en Tu lista
- **THEN** se ve sin "hasta el", con el resto de sus datos

### Requirement: Las promos no cambian el total de la lista
Los totales de Tu lista por cadena y "combinando cadenas" SHALL seguir
calculándose con el precio de cada cadena en todo el país, con o sin promos
cerca. Las promos SHALL presentarse aparte de esos totales.

#### Scenario: Total con un producto en promo
- **GIVEN** la lista sale $ 11.664 en Maxi y uno de sus productos está en promo cerca
- **WHEN** el usuario abre Tu lista
- **THEN** el total de Maxi sigue siendo $ 11.664 y la promo se ve debajo del producto

### Requirement: Sin zona, Tu lista invita a elegirla para ver promos
Sin zona elegida, Tu lista SHALL decir en una línea que eligiendo la zona se
ven las promos cercanas de los productos de la lista, y SHALL NOT mostrar
promos.

#### Scenario: Lista sin zona
- **GIVEN** el usuario no eligió zona y tiene productos en la lista
- **WHEN** abre Tu lista
- **THEN** lee que si elige su zona le muestran qué está en promo cerca, y no ve promos

### Requirement: El detalle de un producto muestra sus promos cerca
Con una zona elegida, el detalle SHALL mostrar hasta 3 promos vigentes cerca que dejen el producto más barato que la cadena más barata de la zona. La que gana SHALL ir arriba y las demás plegadas en "Otras ofertas cerca", de la más barata a la más cara. Una de compra múltiple SHALL decirlo y NO SHALL ser el precio grande. Sin promos que cumplan, o sin zona, NO SHALL haber nada.

#### Scenario: Detalle con promos cerca
- **GIVEN** la zona es "Caballito, CABA" y el aceite está en promo en dos sucursales cercanas por debajo del precio de la zona
- **WHEN** el usuario abre el detalle
- **THEN** la más barata es el precio grande, y la otra está en "Otras ofertas cerca"

#### Scenario: Solo una de compra múltiple
- **GIVEN** la única promo cerca es "2do al 70%"
- **WHEN** el usuario abre el detalle
- **THEN** el precio grande es el de lista, y la promo está en "Otras ofertas cerca", que dice que es llevando 2

#### Scenario: Detalle sin zona
- **GIVEN** el usuario no eligió zona
- **WHEN** abre el detalle de un producto
- **THEN** no ve ninguna promo

### Requirement: Las promos de tus productos no consultan BigQuery
Buscar las promos de los productos de una lista o de un detalle SHALL
resolverse con los datos que la API ya tiene en memoria, sin una consulta a
BigQuery por pedido.

#### Scenario: Muchas visitas con listas distintas
- **GIVEN** cien personas abren Tu lista con zonas y productos distintos
- **WHEN** el sitio busca las promos de cada lista
- **THEN** no se ejecuta ninguna consulta nueva en BigQuery

### Requirement: Tu lista dice cuánto sale con las promos cerca, aparte
Con zona, "¿Dónde la comprás?" SHALL mostrar, aparte del total de siempre, cuánto sale la lista en cada cadena cerca con sus promos vigentes. SHALL usar una sucursal por cadena, a menos de 3 km: la que deja la lista más barata. Cada producto SHALL contar al menor entre su precio de lista y la promo de esa sucursal. Las promos de compra múltiple NO SHALL contarse. El total de siempre NO SHALL cambiar.

#### Scenario: Palermo con promos en Día
- **GIVEN** la zona es Palermo, la lista es más barata en Maxi a precio de lista, y con las promos del Día de Cl Thames 2447 la misma lista sale menos
- **WHEN** el usuario abre "¿Dónde la comprás?"
- **THEN** el total de siempre sigue diciendo Maxi, y una línea aparte dice cuánto sale en el Día de Cl Thames 2447 con promos, cuántos productos están en promo y hasta cuándo

#### Scenario: Las promos no cambian el ganador
- **GIVEN** con o sin promos la cadena más barata de la lista es la misma, al mismo total
- **WHEN** el usuario abre "¿Dónde la comprás?"
- **THEN** no aparece la línea de promos

#### Scenario: Un 2x1 no cuenta
- **GIVEN** la única promo de un producto es "2do al 70%"
- **WHEN** se calcula el total con promos
- **THEN** ese producto cuenta a su precio de lista

### Requirement: Las cadenas que casi no informan promos se nombran
Cuando la cuenta con promos incluye cadenas cerca que informan menos de 50 promos por sucursal en SEPA, Tu lista SHALL nombrarlas y decir que, si tienen promos, no están en esa cuenta. El umbral SHALL vivir en un solo lugar.

#### Scenario: Coto y Jumbo cerca
- **GIVEN** la zona tiene Coto y Jumbo cerca, que casi no informan promos
- **WHEN** el usuario ve la línea de promos
- **THEN** lee que Coto y Jumbo casi no informan promos en SEPA y que, si tienen, no están en esa cuenta

### Requirement: El titular del producto avisa si una promo cerca gana
En el detalle con zona, si una promo vigente cerca, de un súper y sin compra múltiple, baja del precio más bajo de la zona, el precio grande SHALL ser el de la promo. Al lado SHALL verse el precio de lista tachado, el descuento, la cadena, la sucursal, la distancia y hasta cuándo vale, si se sabe. Su fila en la lista SHALL decir que es con la oferta en esa sucursal.

#### Scenario: Tres Arroyos
- **GIVEN** la zona es Tres Arroyos, la Playadito de 1 kg sale $ 4.890 en Vea, y la Cooperativa Obrera de calle Colón la tiene en promo a $ 4.080 hasta el 30/11
- **WHEN** el usuario abre el detalle
- **THEN** ve en grande $ 4.080, "Oferta en Cooperativa Obrera" con la dirección, la distancia y "hasta el 30/11", y en la lista Vea con "+ $ 810"

#### Scenario: Sin fecha de fin
- **GIVEN** la promo que gana no informa hasta cuándo vale
- **WHEN** el usuario abre el detalle
- **THEN** no ve ninguna fecha, y el resto de la oferta sí

#### Scenario: Sin promo que gane
- **GIVEN** ninguna promo cerca baja del precio más bajo de la zona
- **WHEN** el usuario abre el detalle
- **THEN** el precio grande es el de lista más bajo de la zona, sin tachado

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

### Requirement: Las promos fuertes se eligen por lo que se puede aprovechar
Las promos fuertes del día SHALL ser promos vigentes, sin compra múltiple, con evidencia, presentes en más de una sucursal cerca cuando haya, ordenadas por descuento. SHALL NOT repetirse el mismo producto ni pasar de 3 promos de la misma cadena.

#### Scenario: Una crema al 70% en una sola sucursal
- **GIVEN** cerca de la zona hay una crema al 70% en una sola sucursal y un aceite al 35% en ocho
- **WHEN** se arman las promos fuertes
- **THEN** el aceite aparece y la crema no

#### Scenario: Un 2x1 no es promo fuerte
- **GIVEN** la promo de mayor descuento cerca es "2do al 70%"
- **WHEN** se arman las promos fuertes
- **THEN** esa promo no está entre las fuertes

#### Scenario: Una cadena no copa la vidriera
- **GIVEN** las diez promos de mayor descuento cerca son de Carrefour
- **WHEN** se arman las promos fuertes
- **THEN** hay a lo sumo 3 de Carrefour

### Requirement: Las filas por súper son de las cadenas de la zona
Con zona, la vidriera SHALL tener una fila por cada cadena con sucursal cerca que tenga promos, con sus mejores promos. Las farmacias SHALL NOT tener fila. Las cadenas que casi no informan promos en SEPA SHALL NOT tener fila y SHALL nombrarse en una línea, con el mismo umbral que Tu lista.

#### Scenario: Palermo
- **GIVEN** la zona es Palermo y cerca hay Día, Carrefour, Coto y Jumbo
- **WHEN** el usuario baja a las filas por súper
- **THEN** ve una fila de Día y una de Carrefour, y una línea que dice que Coto y Jumbo casi no informan promos en SEPA

### Requirement: El mapa se abre a pedido
El mapa de promos y el listado completo SHALL abrirse con un botón "Ver en el mapa" y SHALL funcionar como hasta ahora: filtros, buscador de lugares, provincia, orden y categorías. Ni el mapa ni las promos de la zona visible SHALL pedirse antes de que el usuario lo abra. Un link a Promos con el mapa abierto SHALL abrirlo de entrada.

#### Scenario: Abrir el mapa
- **GIVEN** el usuario está en la vidriera
- **WHEN** toca "Ver en el mapa"
- **THEN** ve el mapa centrado en su zona con el listado de promos de lo que muestra

#### Scenario: Compartir el mapa abierto
- **GIVEN** el usuario abrió el mapa y copia el link
- **WHEN** otra persona abre ese link
- **THEN** ve el mapa abierto

### Requirement: Cada categoría tiene su página de promos
Cada categoría de la vidriera SHALL tener una página con todas sus promos cerca de la zona, con sus subcategorías como filtro, el buscador de productos y los dos órdenes de la página Promos. SHALL contar las promos igual que la vidriera: la cantidad de la fila y la de la página SHALL coincidir. La página SHALL tener su propia dirección para compartirla.

#### Scenario: Ver todas las de Limpieza
- **GIVEN** la zona es Caballito
- **WHEN** el usuario toca "Ver todas" en la fila Limpieza
- **THEN** llega a la página de Limpieza con todas sus promos cerca, ordenadas por cantidad de sucursales, y puede filtrar por "Lavandina"
- **AND** si la fila decía "Limpieza · 185 promos", la página dice 185 promos

#### Scenario: Categoría sin promos cerca
- **GIVEN** cerca de la zona no hay promos de Bebés
- **WHEN** el usuario abre la página de Bebés
- **THEN** lee que no hay promos de Bebés cerca y puede volver a la vidriera

### Requirement: La vidriera no consulta BigQuery
Armar la vidriera, las páginas de categoría y las páginas de cada súper SHALL resolverse con los datos que la API ya tiene en memoria, sin una consulta a BigQuery por pedido.

#### Scenario: Cien visitas en zonas distintas
- **GIVEN** cien personas abren la vidriera desde zonas distintas
- **WHEN** el sitio arma cada vidriera
- **THEN** no se ejecuta ninguna consulta nueva en BigQuery

### Requirement: Las promos de mayoristas se ven marcadas
Las promos de un mayorista SHALL aparecer en el mapa de promos y en el detalle de un producto, identificadas como de mayorista y con las unidades del bulto. En la vidriera, un mayorista con sucursal cerca que tenga promos SHALL tener su fila, identificada como mayorista, después de las filas de súper.

#### Scenario: Promo de Yaguar cerca
- **GIVEN** Yaguar tiene una sucursal cerca de la zona con una promo en un producto
- **WHEN** el usuario abre Promos
- **THEN** ve la fila de Yaguar después de las de súper, marcada como mayorista, y la promo dice el bulto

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

### Requirement: El buscador de promos encuentra palabras, con abreviaturas
El buscador de productos de Promos (mapa, página de una categoría y página de un súper) SHALL buscar con las reglas de búsqueda de Mismo producto: palabras, plural y ortografía tolerada, sin distinguir mayúsculas ni tildes. Las palabras de la promo SHALL incluir las completas de sus abreviaturas y cómo describen ese producto las otras cadenas. El orden SHALL seguir siendo el de la página.

#### Scenario: Hamburguesa
- **GIVEN** una promo "HAMB CLASICA X12 SWIFT"
- **WHEN** el usuario busca "hamburguesa"
- **THEN** esa promo aparece

#### Scenario: Lo que dice otra cadena
- **GIVEN** una promo "HAMB PARRI 2UD" cuyo producto otra cadena describe "HAMBURGUESA PARRILLERAS UNION GANADERA X 2 UNI"
- **WHEN** el usuario busca "union ganadera"
- **THEN** esa promo aparece

#### Scenario: Pan no es empanada
- **WHEN** el usuario busca "pan" en Promos
- **THEN** no aparecen tapas de empanada

#### Scenario: Sin tildes
- **WHEN** el usuario busca "jabón" o "jabon"
- **THEN** aparecen las mismas promos, también las que dicen "JAB"

### Requirement: Buscar promos no consulta BigQuery
Ninguna búsqueda de promos SHALL consultar BigQuery: todas SHALL resolverse en memoria sobre el índice del mapa.

#### Scenario: Endpoint viejo retirado
- **WHEN** alguien pide `/api/promos?busqueda=leche`
- **THEN** responde 404 y no se ejecuta ninguna consulta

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
