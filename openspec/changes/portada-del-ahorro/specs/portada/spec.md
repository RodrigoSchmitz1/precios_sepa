## ADDED Requirements

### Requirement: La portada abre con una cifra de ahorro propia
Lo primero de la portada SHALL ser una sola cifra en pesos sobre la persona. Con ahorro anotado en el mes (el total que calcula la app para Tu mes) SHALL decir "Este mes ahorraste $ X". Si no, SHALL decir "Esta semana podés ahorrar $ X en tu zona": la cadena más cara menos la más barata de la zona, sin mayoristas, nombrando las dos y de qué compra sale.

#### Scenario: De qué compra sale
- **WHEN** hay lista
- **THEN** la cuenta usa esos productos, solo en las cadenas que los tienen todos
- **AND** sin lista usa la canasta básica mensual de un adulto en las sucursales de la zona dividida 4,3, y lo dice
- **AND** si no todas las categorías de la canasta se pueden comparar en la zona, dice cuántas entran de cuántas

#### Scenario: Mientras carga
- **WHEN** los datos de la zona todavía no llegaron
- **THEN** no se muestra otra cifra en su lugar

#### Scenario: Sin lista ni tickets
- **GIVEN** la zona es Palermo, sin lista, y la canasta mensual sale $ 200.000 en la cadena más barata y $ 236.120 en la más cara
- **WHEN** la persona abre la portada
- **THEN** ve "Esta semana podés ahorrar $ 8.400 en tu zona", las dos cadenas y que es la canasta básica de un adulto por semana

#### Scenario: Con lista
- **GIVEN** la lista sale $ 54.619 en la más barata y $ 61.000 en la más cara de la zona
- **WHEN** abre la portada
- **THEN** la cifra es $ 6.381, dice que es con sus productos y lleva a Mi compra

#### Scenario: Con ahorro en el mes
- **GIVEN** en el mes hay $ 23.000 entre descuentos y promos de banco
- **WHEN** abre la portada
- **THEN** ve "Este mes ahorraste $ 23.000"

#### Scenario: Sin zona
- **GIVEN** no hay zona elegida ni ahorro en el mes
- **WHEN** abre la portada
- **THEN** no ve una cifra del país ni nombres de cadenas, y puede elegir su zona desde ahí

#### Scenario: Sin comparación posible
- **GIVEN** la zona tiene una sola cadena, o no hay dos cadenas con todos los productos, o los datos no llegaron
- **WHEN** abre la portada
- **THEN** no ve un "podés ahorrar" inventado, y lo demás de la portada se ve igual

### Requirement: Hoy conviene
Debajo de la cifra, la portada SHALL mostrar hasta tres promos fuertes vigentes cerca de la persona, con producto, precio, descuento y cadena. Cuando hoy haya una promo de banco o billetera que valga en esa cadena, SHALL decir el porcentaje y la entidad; con tarjetas marcadas, solo de esas. NO SHALL calcular un precio final con esa promo.

#### Scenario: Con promo de su banco
- **GIVEN** la persona marcó una entidad que hoy tiene 20 % en Día, y hay una oferta fuerte en Día
- **WHEN** abre la portada
- **THEN** esa tarjeta dice "20% con" y la entidad

#### Scenario: Sin promo de banco ese día
- **WHEN** en la cadena de una oferta no hay promo de banco hoy
- **THEN** la tarjeta muestra la oferta sin línea de banco

### Requirement: El ticket a un toque desde la portada
La primera pantalla SHALL tener un botón para cargar el ticket con la frase "Sacale foto al ticket: te decimos cuánto podías ahorrar y sumás puntos". El botón SHALL decir y abrir lo mismo que el botón central de la barra según si la lectura de fotos está prendida. La portada NO SHALL tener rachas, niveles ni insignias.

#### Scenario: Con la lectura apagada
- **GIVEN** la lectura de fotos está apagada
- **WHEN** toca el botón
- **THEN** llega a la carga a mano de Mis gastos

### Requirement: La primera pantalla es la del ahorro
En un teléfono de 375 × 812, la primera pantalla SHALL mostrar la cifra, "Hoy conviene" con sus tres ofertas y el botón de ticket, sin desplazamiento. El buscador, las demás promos, el ejemplo de "Mismo producto" y el acceso al mapa SHALL ir debajo. La portada NO SHALL pedir consultas nuevas a BigQuery.

#### Scenario: Abrir en el celular
- **WHEN** la persona abre la portada con zona en 375 × 812
- **THEN** ve la cifra, las tres ofertas y el botón, sin mapas ni índices

## MODIFIED Requirements

### Requirement: Las promos del día se ven al abrir
En la portada, "Hoy conviene" SHALL verse en la primera pantalla. Tus avisos, el buscador y "Las promos del día" completas SHALL ir a continuación del botón de ticket. Abrir el mapa SHALL mostrarlo donde van las promos. El mapa SHALL seguir oculto hasta que el usuario toque "Ver en el mapa".

#### Scenario: Abrir la app en el celular
- **GIVEN** la zona es Palermo y el teléfono es de 375 × 812
- **WHEN** termina de cargar la portada
- **THEN** ve "Hoy conviene" sin desplazarse, debajo de la cifra de ahorro

#### Scenario: Las cifras no empujan las promos
- **GIVEN** la zona tiene una sola cadena y la portada muestra lo que cuesta no tener opciones
- **WHEN** se ve en el celular
- **THEN** esa información va debajo del botón de ticket y no baja "Hoy conviene" fuera de la primera pantalla

#### Scenario: Seguir bajando
- **WHEN** la persona pasa el botón de ticket
- **THEN** encuentra el buscador y las promos del día

#### Scenario: El mapa no se abre solo
- **WHEN** el usuario abre la portada
- **THEN** ve las promos en tarjetas y el botón "Ver en el mapa", sin el mapa cargado

### Requirement: Camino al ahorro en la primera visita
Cuando la lista es de ejemplo, la cifra de la portada SHALL aclarar que es una compra de ejemplo y SHALL llevar a Mi compra. Sin lista, la tarjeta de la cifra SHALL ofrecer armar la compra o "Ver un ejemplo". Al pie de la comparación de Mi compra SHALL haber un paso siguiente que lleva a Mis gastos.

#### Scenario: Primera visita a la portada
- **WHEN** alguien abre la portada por primera vez con una zona elegida
- **THEN** ve la cifra con la canasta y la opción "Ver un ejemplo", sin una compra cargada sola

#### Scenario: Después de ver el ejemplo
- **GIVEN** el usuario tocó "Ver un ejemplo" y la zona es Palermo
- **WHEN** vuelve a la portada
- **THEN** la cifra dice que es una compra de ejemplo y al tocarla llega a Mi compra

### Requirement: El ejemplo en el celular va arriba
En pantallas de menos de 1024 px, la tarjeta del producto de ejemplo SHALL ir debajo del botón de ticket, en su versión compacta y con su frase, y NO SHALL ocupar la primera pantalla ni repetirse al final.

#### Scenario: Abrir la portada en un iPhone
- **GIVEN** un teléfono de 375 px de ancho
- **WHEN** el usuario abre la portada
- **THEN** la primera pantalla no muestra el ejemplo, y aparece una sola vez más abajo

#### Scenario: Las promos siguen a la vista
- **GIVEN** la zona es Palermo y el teléfono es de 375 × 812
- **WHEN** el usuario abre la portada
- **THEN** ve las ofertas de "Hoy conviene" sin desplazarse, sin la tarjeta de ejemplo arriba

#### Scenario: Escritorio sin cambios
- **GIVEN** una pantalla de 1280 px
- **WHEN** el usuario abre la portada
- **THEN** la tarjeta de ejemplo muestra la lista de cadenas, debajo de la cifra, las ofertas y el botón

#### Scenario: Sin datos de ejemplo
- **GIVEN** la API no devuelve el producto de ejemplo
- **WHEN** el usuario abre la portada en el celular
- **THEN** no queda un hueco ni un título sin tarjeta

## REMOVED Requirements

### Requirement: La portada arranca por tu lista
**Reason**: La cifra de ahorro pasa a ser la única tarjeta sobre tu compra y compara con la cadena más cara, no con la siguiente.
**Migration**: "La portada abre con una cifra de ahorro propia" y "Camino al ahorro en la primera visita". "Tu lista esta semana" sigue vigente dentro de esa tarjeta.
