# portada Specification

## Purpose
Decir en la portada, con las cifras del día, dónde le conviene comprar a quien
la mira: en su zona si eligió una, y en todo el país si no.

## Requirements

### Requirement: Una zona con una sola cadena no inventa una comparación
Con una zona elegida en la que SEPA informa una sola cadena cerca, la portada SHALL decirlo y SHALL mostrar cuánto sale ahí la canasta básica, sin un porcentaje de ahorro ni un ranking.

#### Scenario: Rafaela
- **GIVEN** la zona es "Rafaela, Santa Fe", donde la única cadena cerca es La Anónima
- **WHEN** el usuario abre la portada
- **THEN** lee que cerca de su zona SEPA informa solo La Anónima y cuánto sale ahí la canasta básica, sin un "ahorrás"

### Requirement: Una zona con una sola cadena dice lo que cuesta no tener opciones
Con una sola cadena cerca, la portada SHALL decir a cuántos km está la sucursal más cercana de otra cadena. Si la cadena de la zona tiene total en el ranking nacional de la canasta, SHALL decir cuánto menos sale la misma canasta en la cadena más barata del país, como un costo y no como un ahorro al alcance. Sin ese total, NO SHALL mostrar la cifra.

#### Scenario: Lo que cuesta no tener opciones
- **GIVEN** la zona es "Rafaela, Santa Fe", la otra cadena más cercana está a 50 km, y en el ranking nacional la canasta sale 14% menos en Maxi (Carrefour) que en La Anónima
- **WHEN** el usuario abre la portada
- **THEN** lee que la otra cadena más cercana está a unos 50 km y que en Maxi (Carrefour), la más barata del país, la misma canasta sale 14% menos

#### Scenario: Una cadena sin total nacional
- **GIVEN** la única cadena cerca es la Cooperativa Obrera, que no tiene total en el ranking nacional
- **WHEN** el usuario abre la portada
- **THEN** lee que es la única cadena cerca y a cuántos km está la otra más cercana, sin una comparación con la más barata del país

### Requirement: El ejemplo de la portada, con zona, compara las cadenas de la zona
Con una zona elegida, la tarjeta del producto de ejemplo de la portada SHALL comparar solo las cadenas cerca de la zona, si al menos dos venden el producto. Si no, SHALL mostrar las del país y decir "en todo el país" en la misma tarjeta.

#### Scenario: Palermo
- **GIVEN** la zona es Palermo y la Coca Cola de 2,25 L la venden varias cadenas cerca
- **WHEN** el usuario abre la portada
- **THEN** la tarjeta compara esas cadenas y no muestra La Anónima

#### Scenario: Una zona con una sola cadena
- **GIVEN** la zona es Rafaela, con una sola cadena cerca
- **WHEN** el usuario abre la portada
- **THEN** la tarjeta muestra cadenas del país y dice "en todo el país"

### Requirement: La portada arranca por tu lista
Debajo del buscador, la portada SHALL tener una sola tarjeta de tu compra:
- **Con lista y zona:** SHALL decir en qué cadena cerca sale más barata y cuánto (la cifra de Mi compra) y cuánto más sale en la siguiente opción. SHALL llevar a Mi compra.
- **Con lista y sin zona:** SHALL NOT nombrar una cadena. SHALL decir cuántos productos tiene e invitar a elegir la zona.
- **Sin lista:** SHALL invitar a armar la compra y ofrecer "Ver un ejemplo".

#### Scenario: Con lista y zona
- **GIVEN** la zona es Palermo y la lista tiene 12 productos, que salen $ 54.619 en Día y $ 56.767 en Market, la siguiente
- **WHEN** el usuario abre la portada
- **THEN** ve "Te conviene Día: tus 12 productos salen $ 54.619" y "En Market, la siguiente opción, pagás $ 2.148 más", y tocarla lo lleva a Mi compra

#### Scenario: Con lista y sin zona
- **GIVEN** el usuario no eligió zona y tocó "Ver un ejemplo"
- **WHEN** vuelve a la portada
- **THEN** la tarjeta no nombra ninguna cadena (tampoco Maxi) y lo invita a elegir su zona para ver dónde le conviene

#### Scenario: Sin lista
- **GIVEN** el usuario no tiene productos en su lista
- **WHEN** abre la portada
- **THEN** ve la invitación a armar su compra con el botón "Ver un ejemplo"

### Requirement: Las promos del día se ven al abrir
En la portada, tus avisos y las promos del día SHALL ir inmediatamente después del buscador y la tarjeta de tu compra. En un teléfono de 375 px, el título de las promos del día SHALL quedar dentro de la primera pantalla. Abrir el mapa SHALL mostrarlo en ese mismo lugar. El mapa SHALL seguir oculto hasta que el usuario toque "Ver en el mapa".

#### Scenario: Abrir la app en el celular
- **GIVEN** la zona es Palermo y el usuario abre la portada en un teléfono de 375 × 812
- **WHEN** termina de cargar
- **THEN** ve "Las promos del día" sin desplazarse, debajo del buscador y de la tarjeta de su compra

#### Scenario: Las cifras no empujan las promos
- **GIVEN** la zona tiene una sola cadena y la portada muestra lo que cuesta no tener opciones
- **WHEN** se ve en el celular
- **THEN** esa tarjeta va junto a la de tu compra, sin bajar las promos del día fuera de la primera pantalla

#### Scenario: El mapa no se abre solo
- **WHEN** el usuario abre la portada
- **THEN** ve las promos en tarjetas y el botón "Ver en el mapa", sin el mapa cargado

### Requirement: Camino al ahorro en la primera visita
Cuando la lista es de ejemplo, la tarjeta de tu compra en la portada SHALL mostrar cuánto sale esa compra en la cadena más barata de la zona y cuánto más en la siguiente opción. SHALL llevar el título "Mirá cuánto ahorrás en tu compra" y aclarar que es una compra de ejemplo. SHALL llevar a Mi compra. Al pie de la comparación de Mi compra SHALL haber un paso siguiente que lleva a Mis gastos.

#### Scenario: Primera visita a la portada
- **WHEN** alguien abre la portada por primera vez con una zona elegida
- **THEN** ve la invitación a armar su compra con "Ver un ejemplo", sin una compra cargada sola

#### Scenario: Después de ver el ejemplo
- **GIVEN** el usuario tocó "Ver un ejemplo" y la zona es Palermo
- **WHEN** vuelve a la portada
- **THEN** ve "Mirá cuánto ahorrás en tu compra" con el total de la compra de ejemplo en la cadena más barata y la diferencia con la siguiente, y al tocarla llega a Mi compra

### Requirement: Tu lista esta semana
La primera vez que el usuario abre la app en una semana nueva, con lista propia, la tarjeta de tu compra SHALL decir cuánto sale hoy y cuánto cambió desde la última semana en que la vio, en la misma cadena. El total de cada semana SHALL guardarse solo en el teléfono. Sin un total anterior, o con la lista cambiada desde entonces, la tarjeta NO SHALL mostrar la diferencia.

#### Scenario: Bajó desde la semana pasada
- **GIVEN** la semana pasada la lista salía $ 54.619 en Día y hoy sale $ 53.900, con los mismos productos
- **WHEN** el usuario abre la app por primera vez en la semana
- **THEN** la tarjeta dice que esta semana su lista sale $ 53.900 en Día, $ 719 menos que la semana pasada

#### Scenario: Lista cambiada
- **GIVEN** el usuario sumó productos desde la última semana
- **WHEN** abre la app
- **THEN** la tarjeta muestra el total de hoy sin comparar con la semana pasada

### Requirement: Sin zona, la portada pregunta dónde comprás
Sin zona elegida, arriba de las promos del día la portada SHALL preguntar "¿Dónde comprás?" con dos opciones: usar la ubicación del teléfono y elegir barrio o localidad. Elegir una SHALL guardar la zona como hoy. Sin zona, las promos del día SHALL NOT mostrar el conteo de promos del país, SHALL dejar afuera los rubros "No alimentario" y "Otros", y SHALL preferir promos cuyo nombre tenga marca o tamaño. Con zona, la portada SHALL seguir como hoy.

#### Scenario: Primera visita sin zona
- **GIVEN** el usuario no eligió zona
- **WHEN** abre la portada
- **THEN** ve "¿Dónde comprás?" con "Usar mi ubicación" y "Elegir barrio o localidad", y las promos del día sin un número de promos del país

#### Scenario: Sin productos que no son de la compra
- **GIVEN** sin zona, hay un panel de mica en promo con 59 % en Carrefour
- **WHEN** el usuario mira las promos del día
- **THEN** no ve el panel de mica: solo productos de rubros de la compra semanal

#### Scenario: Elegir la zona desde la pregunta
- **WHEN** el usuario toca "Elegir barrio o localidad" y elige Palermo
- **THEN** la pregunta desaparece y la portada muestra las promos y la cifra de su compra cerca de Palermo

### Requirement: Los titulares de la portada son entre súper
La cifra del día, la cadena más barata, el ahorro, lo que más subió y el ejemplo de la portada SHALL calcularse sin mayoristas, con zona o sin ella.

#### Scenario: Zona con un mayorista cerca
- **GIVEN** cerca de la zona hay Día, Coto y Maxiconsumo
- **WHEN** el usuario abre la portada
- **THEN** la cadena más barata y el ahorro son entre Día y Coto

### Requirement: El ejemplo en el celular va arriba
En pantallas de menos de 1024 px, la tarjeta del producto de ejemplo SHALL aparecer en el primer tramo de la portada: después de la tarjeta "¿Dónde te conviene tu compra?" y antes de las promos del día. SHALL llevar una frase que la presente, por ejemplo "Mismo producto, distinto precio". SHALL usar una versión compacta de un solo renglón: la frase, el producto y la cifra, sin la lista de cadenas. La tarjeta SHALL no repetirse al final de la página.

#### Scenario: Abrir la portada en un iPhone
- **GIVEN** un teléfono de 375 px de ancho
- **WHEN** el usuario abre la portada
- **THEN** ve la tarjeta de ejemplo con su frase haciendo como mucho dos desplazamientos de pantalla, y al final de la página no hay otra tarjeta de ejemplo

#### Scenario: Las promos siguen a la vista
- **GIVEN** la zona es Palermo y el teléfono es de 375 × 812
- **WHEN** el usuario abre la portada
- **THEN** ve el título "Las promos del día" sin desplazarse, con la tarjeta de ejemplo arriba

#### Scenario: Escritorio sin cambios
- **GIVEN** una pantalla de 1280 px
- **WHEN** el usuario abre la portada
- **THEN** la tarjeta de ejemplo sigue a la derecha del titular, como hoy

#### Scenario: Sin datos de ejemplo
- **GIVEN** la API no devuelve el producto de ejemplo
- **WHEN** el usuario abre la portada en el celular
- **THEN** no queda un hueco ni un título sin tarjeta
