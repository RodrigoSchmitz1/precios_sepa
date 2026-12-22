# Spec Delta

## ADDED Requirements

### Requirement: Las direcciones de Buscar siguen andando
`/mismo-producto` sin producto SHALL llevar a Mi compra con la búsqueda abierta, conservando lo buscado y la zona. Con un producto SHALL abrir su detalle completo, como hasta ahora, y desde ahí SHALL poder sumarse a la lista.

#### Scenario: Un link a una búsqueda
- **WHEN** alguien abre `/mismo-producto?q=yerba&zona=AR-C:Palermo`
- **THEN** llega a Mi compra con Palermo y los resultados de "yerba"

#### Scenario: Un producto compartido
- **WHEN** alguien abre `/mismo-producto?p=7793704000928`
- **THEN** ve el detalle de la Yerba Playadito 1 kg

## MODIFIED Requirements

### Requirement: Tu lista compara las cadenas de tu zona
Con una zona elegida, Tu lista SHALL armar su respuesta, el ahorro y la lista de cadenas usando solo las que tienen al menos una sucursal en la zona, con la regla de "Dónde conviene la compra" de `tu-lista`. El ahorro SHALL medirse contra la siguiente de esas cadenas, no la más cara. Las cadenas sin sucursal en la zona SHALL NOT entrar en la respuesta ni en el ahorro.

#### Scenario: Palermo
- **GIVEN** la zona es Palermo y la lista sale $ 54.619 en Día, $ 58.030 en Market y $ 59.100 en Express, todas con sucursal cerca
- **WHEN** el usuario ve Tu lista
- **THEN** la respuesta dice Día, $ 54.619, y $ 3.411 menos que en Market

#### Scenario: Lomas de Zamora
- **GIVEN** la zona es "Lomas de Zamora, Buenos Aires", donde hay Carrefour, Coto, Dia, Disco, Express (Carrefour) y Maxi (Carrefour)
- **AND** la Cooperativa Obrera es la más cara del país para la lista
- **WHEN** el usuario ve Tu lista
- **THEN** la respuesta compara la que conviene en la zona con la siguiente de la zona, sin la Cooperativa Obrera

#### Scenario: Sin zona elegida
- **WHEN** no hay zona elegida
- **THEN** "Todas las cadenas" muestra el total en cada cadena del país, sin nombrar una ganadora arriba

### Requirement: La búsqueda del inicio conserva la zona
Buscar un producto desde el inicio SHALL llevar a la búsqueda de Mi compra con la zona que estaba elegida.

#### Scenario: Recorrido desde el inicio
- **GIVEN** el usuario eligió "Rosario, Santa Fe" en el inicio
- **WHEN** busca "aceite natura" desde el buscador del inicio
- **THEN** llega a los resultados dentro de Mi compra con la zona "Rosario, Santa Fe" aplicada

### Requirement: Buscar no repite la lista
La búsqueda NO SHALL mostrar la lista entera debajo de los resultados. Cada resultado que ya está en la lista SHALL mostrar cuántas unidades lleva. Con productos en la lista, SHALL verse cuántos son, el total y "Listo", que vuelve a la lista.

#### Scenario: Buscar con una lista de 12
- **GIVEN** la lista tiene 12 productos
- **WHEN** el usuario busca "yerba playadito"
- **THEN** ve los resultados y abajo "12 productos" con su total, sin los 12 productos debajo

### Requirement: En Tu lista, una diferencia chica se dice como chica
Cuando la siguiente cadena comparada de Tu lista cobra menos de un 5% más que la que conviene, la página SHALL decir que la compra cuesta casi lo mismo y la diferencia en pesos, y SHALL NOT presentarla como ahorro, con el mismo umbral que el detalle del producto.

#### Scenario: Lomas de Zamora con 2% de diferencia
- **GIVEN** la lista sale $ 13.088 en la cadena más barata de la zona y $ 13.300 en la siguiente
- **WHEN** el usuario ve Tu lista
- **THEN** lee que cuesta casi lo mismo, con una diferencia de $ 212, sin "ahorrás"

#### Scenario: Una diferencia grande
- **GIVEN** la lista sale $ 10.000 en la más barata y $ 11.000 en la siguiente
- **WHEN** el usuario ve Tu lista
- **THEN** lee "$ 1.000 menos" y contra qué súper

### Requirement: Combinar cadenas dentro de tu zona
Con una zona elegida, la compra en dos súper SHALL usar solo cadenas de la zona.

#### Scenario: La más barata del país está afuera de la zona
- **GIVEN** un producto de la lista es más barato en una cadena sin sucursal en la zona
- **WHEN** el usuario abre "En dos"
- **THEN** ese producto va al súper más barato de los dos, y los dos son de la zona

### Requirement: Cambiar la zona vuelve a cotizar la lista
Tu lista SHALL volver a cotizarse cuando el usuario cambia o borra la zona, sin
recargar la página.

#### Scenario: Borrar la zona
- **GIVEN** Tu lista muestra la comparación de "Lomas de Zamora, Buenos Aires"
- **WHEN** el usuario borra la zona
- **THEN** arriba lo invitan a elegir una zona, sin nombrar una cadena ganadora

### Requirement: El resultado entra en la primera pantalla
Con una búsqueda de 2 letras o más o un producto elegido, el resultado SHALL verse sin bajar. En un celular de 414x896, el primero SHALL empezar antes de los 320 px.

#### Scenario: Buscar desde el celular
- **WHEN** el usuario busca "yerba playadito" en un celular
- **THEN** el primer resultado se ve sin bajar la pantalla

#### Scenario: Primera visita sin nada
- **GIVEN** no hay búsqueda ni producto elegido
- **WHEN** el usuario abre la búsqueda
- **THEN** ve el campo listo para escribir, las góndolas y productos para sumar
