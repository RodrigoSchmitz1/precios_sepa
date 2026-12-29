# mismo-producto Specification

## Purpose
Mostrar cuánto cuesta un mismo producto (mismo código de barras) en cada
cadena, y con una zona elegida, cuál de las cadenas que el usuario tiene cerca
es la más barata.

## Requirements

### Requirement: El precio de un producto es el de la cadena
Mismo producto SHALL presentar un precio por cadena, que vale para todas sus
sucursales del país, y SHALL decirlo en la pantalla. No SHALL presentarlo como
el precio de una sucursal en particular, con o sin zona.

#### Scenario: Aclaración visible
- **WHEN** el usuario abre un producto
- **THEN** la pantalla dice que cada precio es el de la cadena en todo el país

### Requirement: Las cadenas de tu zona van primero
Con una zona elegida, el detalle SHALL listar primero las cadenas de la zona, de la más barata a la más cara, y dejar las demás plegadas en "En el resto del país", con su precio más bajo a la vista. El título de la lista SHALL decir la zona y permitir cambiarla. Sin zona, SHALL mostrar las 6 filas más baratas del país, plegar el resto e invitar a elegir la zona.

#### Scenario: Producto con cadenas en la zona
- **GIVEN** la zona es "Palermo, CABA", donde hay Dia, Coto y Express (Carrefour)
- **WHEN** el usuario abre la yerba Playadito de 1 kg
- **THEN** ve esas tres cadenas ordenadas por precio, y "En el resto del país, desde $ 4.102 en Unicoop" plegado

#### Scenario: Sin zona elegida
- **GIVEN** no hay zona y el producto tiene 13 precios distintos
- **WHEN** el usuario lo abre
- **THEN** ve los 6 más baratos, los otros 7 plegados y "Elegir mi zona"

### Requirement: La más barata de tu zona
Con una zona elegida y alguna cadena de la zona con precio creíble, el detalle SHALL mostrar en grande el precio más bajo y en qué cadena está, y el título de la lista SHALL decir cuántos pesos más se pagan en la más cara de la zona. Con una sola cadena, SHALL decir que es la única que informa su precio cerca y NO SHALL mostrar una diferencia.

#### Scenario: Titular con zona
- **GIVEN** en Palermo el producto sale $ 4.775 en Día y $ 6.000 en Express
- **WHEN** el usuario lo abre
- **THEN** ve en grande $ 4.775 en Día, el más bajo cerca, y que en Express paga $ 1.225 más

#### Scenario: Una sola cadena
- **GIVEN** en Rafaela solo La Anónima informa el producto, a $ 2.412
- **WHEN** el usuario lo abre
- **THEN** ve $ 2.412 y que es la única cerca que informa su precio, sin barras ni "pagás más"

#### Scenario: Ninguna cadena de la zona lo vende
- **GIVEN** ninguna cadena con sucursal en la zona informa el producto
- **WHEN** el usuario lo abre
- **THEN** lee que cerca suyo ningún súper informa su precio, y ve abierta la lista del resto del país

### Requirement: La búsqueda del inicio conserva la zona
Buscar un producto desde el inicio SHALL llevar a la búsqueda de Mi compra con la zona que estaba elegida.

#### Scenario: Recorrido desde el inicio
- **GIVEN** el usuario eligió "Rosario, Santa Fe" en el inicio
- **WHEN** busca "aceite natura" desde el buscador del inicio
- **THEN** llega a los resultados dentro de Mi compra con la zona "Rosario, Santa Fe" aplicada

### Requirement: El precio arrastrado dice su fecha
En un producto, cada cadena cuyo precio sale de otro día SHALL mostrar de qué
fecha es ese precio, junto al precio. Las cadenas con precio del día SHALL NOT
llevar fecha.

#### Scenario: Producto con Jumbo arrastrada
- **GIVEN** el último día es el 2026-11-11 y Jumbo se muestra con su precio del 2026-11-10
- **WHEN** el usuario abre un producto que vende Jumbo
- **THEN** la fila de Jumbo dice "precio del 10/11" y las demás filas no dicen fecha

### Requirement: Los precios arrastrados cuentan en la brecha
Los precios arrastrados SHALL contar para la referencia del mercado, para la
credibilidad y para la cadena más barata y la más cara, igual que los del día.

#### Scenario: Cencosud era la más cara
- **GIVEN** un producto cuya cadena más cara es Disco, con precio del día anterior
- **WHEN** el usuario lo abre
- **THEN** la diferencia entre la más barata y la más cara se calcula contra Disco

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

### Requirement: Un producto que no se consigue en tu zona no anula la comparación
Con una zona elegida, Tu lista SHALL nombrar los productos que no vende ninguna
cadena de la zona y SHALL dejarlos afuera de los totales de la zona. Una cadena
de la zona SHALL contar como completa si tiene todos los productos que se venden
en la zona.

#### Scenario: Un producto que solo vende una cadena de otra región
- **GIVEN** la lista tiene 5 productos y ninguna cadena de la zona vende uno de ellos
- **WHEN** el usuario ve Tu lista
- **THEN** lee que ese producto no se consigue en su zona, y el titular compara las cadenas de la zona que tienen los otros 4

#### Scenario: Ningún producto se consigue en la zona
- **GIVEN** ninguna cadena de la zona vende ningún producto de la lista
- **WHEN** el usuario ve Tu lista
- **THEN** lee que en su zona no se consigue ninguno, y ve la comparación de las cadenas del país

### Requirement: Combinar cadenas dentro de tu zona
Con una zona elegida, la compra en dos súper SHALL usar solo cadenas de la zona.

#### Scenario: La más barata del país está afuera de la zona
- **GIVEN** un producto de la lista es más barato en una cadena sin sucursal en la zona
- **WHEN** el usuario abre "En dos"
- **THEN** ese producto va al súper más barato de los dos, y los dos son de la zona

### Requirement: Una zona con una sola cadena no inventa un ahorro
Con una zona elegida en la que una sola cadena vende productos de la lista, Tu
lista SHALL decir cuánto sale la lista en esa cadena y SHALL NOT mostrar un
ahorro.

#### Scenario: Rafaela
- **GIVEN** la zona es "Rafaela, Santa Fe", donde la única cadena es La Anónima
- **WHEN** el usuario ve Tu lista
- **THEN** lee cuánto le sale en La Anónima, que es la única cadena de su zona, sin un "ahorrás"

### Requirement: Cambiar la zona vuelve a cotizar la lista
Tu lista SHALL volver a cotizarse cuando el usuario cambia o borra la zona, sin
recargar la página.

#### Scenario: Borrar la zona
- **GIVEN** Tu lista muestra la comparación de "Lomas de Zamora, Buenos Aires"
- **WHEN** el usuario borra la zona
- **THEN** arriba lo invitan a elegir una zona, sin nombrar una cadena ganadora

### Requirement: La búsqueda encuentra palabras, no pedazos
Cada palabra buscada SHALL coincidir con el comienzo de una palabra del producto
(su descripción, su marca, su tamaño o como lo llama alguna cadena). Una palabra
buscada SHALL NOT coincidir con el medio de una palabra. El plural SHALL
encontrar el singular.

#### Scenario: Pan no es empanada
- **WHEN** el usuario busca "pan"
- **THEN** no aparecen tapas de empanada, y los pañales (que sin tilde empiezan con "pan") van después de todo lo que dice "pan" entero

#### Scenario: Una palabra empezada
- **WHEN** el usuario busca "gall"
- **THEN** aparecen galletitas

#### Scenario: Plural
- **GIVEN** un producto que se llama "HUEVO BLANCO AVICOPER CARTON X 30 UNI"
- **WHEN** el usuario busca "huevos"
- **THEN** ese producto aparece

### Requirement: La búsqueda tolera la ortografía
La búsqueda SHALL tratar como iguales la b y la v, la s, la z y la c antes de e o
de i, la y y la ll, y SHALL ignorar la h. La comparación SHALL seguir sin
distinguir mayúsculas ni tildes.

#### Scenario: Yerva
- **WHEN** el usuario busca "yerva"
- **THEN** aparecen los mismos productos que buscando "yerba"

### Requirement: La categoría buscada va primero
Los resultados SHALL ir primero si la categoría del producto tiene alguna
palabra buscada entera, con su plural. Entre ellos SHALL ir primero los de la
categoría que la búsqueda nombra entera.

#### Scenario: Leche
- **WHEN** el usuario busca "leche"
- **THEN** los primeros resultados son de la categoría Leche fluida, y los chocolates y golosinas con leche van después

#### Scenario: Huevos
- **WHEN** el usuario busca "huevos"
- **THEN** los primeros resultados son de la categoría Huevos, y el huevo Kinder va después

#### Scenario: Pan antes que pan rallado
- **WHEN** el usuario busca "pan"
- **THEN** la categoría Pan va antes que Rebozadores y pan rallado, y ninguna de las dos coincide con Panales

### Requirement: Después, el nombre que muestra la página
Dentro del mismo nivel de categoría, SHALL ir primero el producto cuyo nombre
visible tiene todas las palabras buscadas, después el que las tiene enteras, y
a igualdad el que venden más cadenas y el de descripción más corta.

#### Scenario: Una búsqueda que ya andaba
- **WHEN** el usuario busca "fideos"
- **THEN** los resultados siguen siendo fideos, primero los que dicen FIDEOS en su nombre

### Requirement: El resultado entra en la primera pantalla
Con una búsqueda de 2 letras o más o un producto elegido, el resultado SHALL verse sin bajar. En un celular de 414x896, el primero SHALL empezar antes de los 320 px.

#### Scenario: Buscar desde el celular
- **WHEN** el usuario busca "yerba playadito" en un celular
- **THEN** el primer resultado se ve sin bajar la pantalla

#### Scenario: Primera visita sin nada
- **GIVEN** no hay búsqueda ni producto elegido
- **WHEN** el usuario abre la búsqueda
- **THEN** ve el campo listo para escribir, las góndolas y productos para sumar

### Requirement: Con zona, el titular del producto es el de la zona
Con zona y alguna cadena de la zona con precio creíble, el precio grande, el título y las barras SHALL usar solo cadenas de la zona. Si ninguna tiene precio creíble, SHALL decirlo y mostrar en grande el más bajo del país, dicho como del país.

#### Scenario: Lomas de Zamora
- **GIVEN** la zona es "Lomas de Zamora, Buenos Aires" y el producto es la Playadito de 1 kg
- **WHEN** el usuario lo abre
- **THEN** el precio grande, el título y las barras nombran solo cadenas con sucursal cerca, y Vea aparece solo en "En el resto del país"

#### Scenario: Ninguna cadena de la zona lo vende
- **GIVEN** ninguna cadena con sucursal en la zona vende el producto y el más bajo del país es $ 4.983 en Unicoop
- **WHEN** el usuario lo abre
- **THEN** ve $ 4.983 con la aclaración de que es el más bajo del país, y no "cerca tuyo"

#### Scenario: Precio dudoso en la zona
- **GIVEN** la única cadena de la zona tiene un precio fuera de la comparación
- **WHEN** el usuario abre el producto
- **THEN** lee que ese precio puede estar mal cargado, y ese precio no es el grande

### Requirement: Una diferencia chica se dice como chica
Cuando la opción más cara cobra menos de un 5% más que el precio de arriba, el título SHALL decir que sale casi lo mismo y la diferencia en pesos, y ninguna fila SHALL ir destacada como la que conviene. Vale para la zona, para el país y cuando el precio de arriba es una oferta.

#### Scenario: Playadito con 3% de diferencia
- **GIVEN** un producto que cuesta $ 5.079 en la más barata y $ 5.250 en la más cara
- **WHEN** el usuario lo abre
- **THEN** el título dice que sale casi lo mismo en todos, con $ 171 de diferencia, y ninguna fila va en lima

#### Scenario: El mismo precio en todas
- **GIVEN** todas las cadenas de la zona cobran $ 2.200
- **WHEN** el usuario abre el producto
- **THEN** lee que sale lo mismo en todas y ve una sola fila, sin barra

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

### Requirement: Las cadenas se nombran completas
Donde Mismo producto nombra las cadenas de un precio (el titular, los extremos y "en todo el país"), SHALL decir sus nombres en lugar de "y N más": hasta tres nombres con "y", y con más de tres, tres nombres y "y N más". Los formatos de una cadena con el mismo precio SHALL nombrarse juntos, como una sola.

#### Scenario: Dos cadenas al precio más bajo
- **GIVEN** el precio más bajo lo tienen Changomás e HiperChangomás
- **WHEN** el usuario lee el titular
- **THEN** dice "Changomás · HiperChangomás" y no "Changomás y 1 más"

#### Scenario: Cinco cadenas
- **GIVEN** el precio más alto lo tienen Coto, Día, Vea, Disco y Jumbo
- **WHEN** el usuario lee el extremo caro
- **THEN** dice "Coto, Día, Vea y 2 más"

### Requirement: La búsqueda entiende las unidades escritas
La búsqueda SHALL leer las unidades escritas con palabras como su abreviatura. "litro", "litros", "lt" y "lts" valen "l"; "kilo", "kilos" y "kilogramos" valen "kg"; "gramo", "gramos" y "grs" valen "g". Un número seguido de su unidad, con o sin espacio, SHALL encontrar el mismo tamaño que "1l", "1kg" o "500g".

#### Scenario: Un litro escrito entero
- **GIVEN** La Serenísima tiene leches de 1 L en Mismo producto
- **WHEN** el usuario busca "leche la serenisima 1 litro"
- **THEN** ve las mismas leches que con "leche la serenisima 1l"

#### Scenario: Gramos
- **WHEN** el usuario busca "playadito 500 gramos"
- **THEN** ve la yerba Playadito de 500 g

### Requirement: Las sucursales de la zona se dicen como del país
El detalle SHALL decir cuántas sucursales respaldan un precio solo cuando son menos de 3, y SHALL decir que son del país, porque el precio y el conteo son de toda la cadena y no de la zona.

#### Scenario: Día en Palermo
- **GIVEN** Día tiene 969 sucursales en el país
- **WHEN** el usuario abre un producto
- **THEN** la fila de Día no dice la cantidad de sucursales

#### Scenario: Un precio de una sola sucursal
- **GIVEN** el precio de una cadena sale de 1 sucursal en todo el país
- **WHEN** el usuario abre el producto
- **THEN** su fila dice "1 sucursal en el país"

### Requirement: Sin precio cerca no es sin stock
Cuando ninguna cadena cerca de la zona informa precio de un producto de la lista, Tu lista SHALL decir que ninguna cadena cerca informa su precio. NO SHALL decir que el producto no se consigue o que nadie lo vende: SEPA es una lista de precios, no de existencias.

#### Scenario: Un producto sin precio cerca
- **GIVEN** la zona es Rafaela y ninguna cadena cerca informa precio del alfajor regional
- **WHEN** el usuario abre Tu lista
- **THEN** lee "Ninguna cadena cerca informa precio de: Alfajor regional", y no "No se consigue en tu zona"

### Requirement: Buscar no repite la lista
La búsqueda NO SHALL mostrar la lista entera debajo de los resultados. Cada resultado que ya está en la lista SHALL mostrar cuántas unidades lleva. Con productos en la lista, SHALL verse cuántos son, el total y "Listo", que vuelve a la lista.

#### Scenario: Buscar con una lista de 12
- **GIVEN** la lista tiene 12 productos
- **WHEN** el usuario busca "yerba playadito"
- **THEN** ve los resultados y abajo "12 productos" con su total, sin los 12 productos debajo

### Requirement: El titular de una búsqueda sale de sus resultados
Con una búsqueda, el titular compacto SHALL decir la mayor diferencia entre cadenas de los resultados que se muestran. Sin búsqueda, SHALL mostrar la mayor diferencia del día, como hasta ahora. Si ningún resultado tiene diferencia para mostrar, SHALL decir "El mismo producto, otro precio".

#### Scenario: Buscar yerba Playadito
- **GIVEN** los resultados de "yerba playadito" tienen diferencias de 28 %, 37 %, 94 %, 83 %, 31 % y 58 %
- **WHEN** el usuario busca "yerba playadito"
- **THEN** el titular dice que el mismo producto puede costar 94 % más según la cadena, no la cifra de otro producto del día

### Requirement: El nombre de un producto no cambia solo
El nombre, la marca y el tamaño que Mismo producto muestra para un producto, y los
textos con que se lo busca, SHALL ser los mismos en dos corridas hechas con los mismos datos. Cuando dos marcas o
dos tamaños empatan en todos los criterios de elección, SHALL ganar siempre el
mismo, decidido por su texto.

#### Scenario: Dos marcas empatadas
- **GIVEN** un producto cuya marca informan dos comercios como "PUREZA D LAS SIERRAS" y otros dos como "PUREZA DE LAS SIERRA", del mismo largo
- **WHEN** se calcula Mismo producto dos veces con los mismos datos
- **THEN** las dos veces muestra la misma marca, "PUREZA D LAS SIERRAS", la primera en orden alfabético

#### Scenario: Dos tamaños empatados
- **GIVEN** un producto que una empresa declara de 500 g y otra de 900 g, con la misma cantidad de sucursales
- **WHEN** se calcula Mismo producto dos veces con los mismos datos
- **THEN** las dos veces muestra el mismo tamaño, 500 g, el de menor cantidad

#### Scenario: Los textos de búsqueda salen en el mismo orden
- **GIVEN** un producto que cuatro comercios describen de formas distintas
- **WHEN** se calcula Mismo producto dos veces con los mismos datos
- **THEN** los textos con que se lo busca son idénticos, en el mismo orden

### Requirement: Los mayoristas se muestran aparte, comprando el bulto
En el detalle de un producto, los mayoristas que lo venden SHALL aparecer en un bloque aparte de las cadenas de súper, identificados como mayoristas. Cada uno SHALL mostrar el precio por unidad, las unidades del bulto y el precio del bulto.

#### Scenario: Desodorante en Maxiconsumo
- **GIVEN** Maxiconsumo vende un desodorante a $1.979,87 por unidad en bulto de 12
- **WHEN** el usuario abre ese producto
- **THEN** ve a Maxiconsumo en el bloque de mayoristas con "$ 1.980 c/u" y "comprando el bulto de 12 ($ 23.758)", en pesos sin centavos como el resto del sitio

#### Scenario: Un producto que ningún mayorista vende
- **GIVEN** ningún mayorista informa un producto
- **WHEN** el usuario lo abre
- **THEN** no aparece el bloque de mayoristas

### Requirement: Los mayoristas no cuentan para la más barata ni la brecha
La cadena más barata, la más cara, la diferencia entre ellas, la referencia del mercado y la credibilidad de un precio SHALL calcularse solo con las cadenas que no son mayoristas, con zona o sin ella.

#### Scenario: Nini más barato que todos los súper
- **GIVEN** un producto cuesta $1.500 por unidad en Nini y entre $2.000 y $2.400 en los súper
- **WHEN** el usuario abre ese producto
- **THEN** el titular nombra al súper de $2.000 como el más barato y la diferencia es entre $2.000 y $2.400

### Requirement: El bloque de mayoristas compara con el súper más barato
Cada mayorista del bloque SHALL decir cuánto más barato o más caro sale por unidad que la cadena de súper más barata del producto, con zona o sin ella según corresponda.

#### Scenario: Maxiconsumo contra el súper más barato
- **GIVEN** el súper más barato cobra $2.000 y Maxiconsumo $1.700 por unidad comprando el bulto
- **WHEN** el usuario abre ese producto
- **THEN** Maxiconsumo dice que sale 15% menos por unidad comprando el bulto

### Requirement: Con zona, los mayoristas cerca van primero
Con una zona elegida, el bloque de mayoristas SHALL mostrar primero los que tienen sucursal cerca de la zona, con el mismo radio que las cadenas de la zona, y después los demás.

#### Scenario: Zona con Makro cerca
- **GIVEN** la zona tiene una sucursal de Makro a 2 km y Maxiconsumo no tiene ninguna cerca
- **WHEN** el usuario abre un producto que venden los dos
- **THEN** Makro aparece primero, marcado como cerca

### Requirement: Con dos empresas, el precio de menos de la mitad no es creíble
Si un producto tiene precio en exactamente dos empresas de supermercado, el precio más bajo NO SHALL ser creíble cuando es menor que el piso creíble (hoy 0,5) por el precio de la otra empresa. Ese precio SHALL quedar marcado como sin verificar, como cualquier precio fuera de rango, y NO SHALL usarse para el más barato, la brecha, los rankings ni el costo de Mis comidas. El precio más alto de las dos SHALL seguir siendo creíble. Con tres empresas o más, SHALL seguir la regla de la mediana. Con una sola, el precio SHALL seguir siendo creíble.

#### Scenario: Arroz a $ 190 contra $ 1.320
- **GIVEN** un arroz tiene precio solo en California ($ 190) y La Agrícola Regional ($ 1.320)
- **WHEN** se arma el mart
- **THEN** el precio de California queda sin verificar, y el más barato del producto es el de La Agrícola Regional, con brecha 0

#### Scenario: Dos precios parecidos
- **GIVEN** un producto tiene precio solo en dos empresas, $ 1.200 y $ 1.400
- **WHEN** se arma el mart
- **THEN** los dos son creíbles

### Requirement: Las direcciones de Buscar siguen andando
`/mismo-producto` sin producto SHALL llevar a Mi compra con la búsqueda abierta, conservando lo buscado y la zona. Con un producto SHALL abrir su detalle completo, como hasta ahora, y desde ahí SHALL poder sumarse a la lista.

#### Scenario: Un link a una búsqueda
- **WHEN** alguien abre `/mismo-producto?q=yerba&zona=AR-C:Palermo`
- **THEN** llega a Mi compra con Palermo y los resultados de "yerba"

#### Scenario: Un producto compartido
- **WHEN** alguien abre `/mismo-producto?p=7793704000928`
- **THEN** ve el detalle de la Yerba Playadito 1 kg

### Requirement: Las cadenas con el mismo precio van en una fila
En el detalle, las cadenas con exactamente el mismo precio SHALL ir en una sola fila con todos sus nombres, sean o no de la misma empresa. NO SHALL ir juntos un precio creíble y uno fuera de la comparación, precios de fechas distintas, ni un súper con una farmacia o una tienda online. Las que cobran distinto SHALL ir separadas.

#### Scenario: Dos cadenas al mismo precio
- **GIVEN** el dulce de leche cuesta $ 4.500 en Disco y en Jumbo, y $ 4.190 en Vea
- **WHEN** el usuario abre el detalle
- **THEN** ve una fila "Disco y Jumbo" a $ 4.500 y otra "Vea" a $ 4.190

#### Scenario: Un precio de otro día
- **GIVEN** Disco cuesta $ 4.500 hoy y Jumbo $ 4.500 con precio del 10/11
- **WHEN** el usuario abre el detalle
- **THEN** van en filas separadas, y solo la de Jumbo dice "precio del 10/11"

#### Scenario: Un precio no creíble no se agrupa con uno creíble
- **GIVEN** Market tiene el mismo número que Carrefour, pero marcado fuera de la comparación
- **WHEN** el usuario abre el detalle
- **THEN** cada uno va en su fila, con su marca

### Requirement: El detalle empieza por el producto y su precio
En un celular de 360 × 640, el detalle SHALL mostrar sin bajar la foto, el nombre, la marca y el tamaño, el precio más bajo, dónde está y el botón para sumarlo. Un nombre largo SHALL verse entero. Sin foto, SHALL verse un ícono en el mismo lugar. La página NO SHALL saltar cuando llega la foto o el precio.

#### Scenario: Un nombre largo
- **WHEN** el usuario abre en un celular de 360 × 640 un producto cuyo nombre ocupa 3 líneas
- **THEN** lee el nombre entero, y el precio y "Sumar a mi compra" se ven sin bajar

#### Scenario: Sin foto
- **GIVEN** un producto sin foto en ninguna fuente
- **WHEN** el usuario lo abre
- **THEN** ve un ícono en el lugar de la foto, y el precio en el mismo lugar que siempre

### Requirement: Cada fila dice cuánto más se paga
Cada fila más cara que el precio de arriba SHALL decir su precio y cuántos pesos más son, con una barra proporcional a esa diferencia que empieza en cero. Una diferencia chica SHALL verse chica. Un precio fuera de la comparación SHALL ir al final, sin barra ni diferencia, con el motivo.

#### Scenario: Fideos en Almagro
- **GIVEN** el precio de arriba es $ 1.790 en Vea, y salen $ 2.310 en Día y $ 2.350 en Disco
- **WHEN** el usuario mira la lista
- **THEN** la fila de Día dice "+ $ 520" y la de Disco "+ $ 560", con una barra apenas más larga

#### Scenario: Dos por ciento más
- **GIVEN** el precio de arriba es $ 2.190 y otra cadena cobra $ 2.225
- **WHEN** el usuario mira la lista
- **THEN** la barra ocupa menos de un décimo del ancho, y dice "+ $ 35"

### Requirement: Sumar a la compra desde el detalle
"Sumar a mi compra" SHALL agregar una unidad y convertirse en el control de cantidad, con el número que ya hay en la lista. Bajar de 1 SHALL sacarlo y volver al botón. El contador de Mi compra en la barra SHALL cambiar en el momento. La foto SHALL ir hasta Mi compra como confirmación, salvo con "Reducir movimiento".

#### Scenario: Sumar dos
- **GIVEN** el producto no está en la lista
- **WHEN** el usuario toca "Sumar a mi compra" y después "Uno más"
- **THEN** lee "2 en tu compra", y la lista tiene 2 unidades

#### Scenario: Ya estaba en la lista
- **GIVEN** la lista tiene 3 unidades del producto
- **WHEN** el usuario abre el detalle
- **THEN** ve "3 en tu compra" con más y menos, y no el botón de sumar

#### Scenario: Sacarlo
- **GIVEN** el producto tiene 1 unidad en la lista
- **WHEN** el usuario toca "Sacar de Mi compra"
- **THEN** sale de la lista y vuelve "Sumar a mi compra", con el foco en ese botón

### Requirement: Lo que salió la última vez
Si un ticket o una compra online de los últimos 90 días tiene el producto, el detalle SHALL decir cuánto salió la unidad, dónde y cuándo, y SHALL agregar cuánto menos sale hoy solo si sale menos. NO SHALL usar compras estimadas, productos por peso ni el mes de ejemplo. El dato SHALL salir del teléfono sin enviarse a la API.

#### Scenario: Hoy sale menos
- **GIVEN** el último ticket con el producto es del 5/12, con 2 unidades por $ 9.000 en Disco, y hoy el precio de arriba es $ 2.715
- **WHEN** el usuario abre el detalle
- **THEN** lee que la última vez salió $ 4.500 en Disco el 5/12, y que hoy sale $ 1.785 menos

#### Scenario: Hoy sale más
- **GIVEN** la última vez salió $ 2.000 y hoy el precio de arriba es $ 2.300
- **WHEN** el usuario abre el detalle
- **THEN** lee cuánto salió, dónde y cuándo, sin nada sobre la suba

#### Scenario: Un precio que no cierra
- **GIVEN** el ticket dice $ 450 por unidad y hoy el producto sale $ 4.500
- **WHEN** el usuario abre el detalle
- **THEN** no ve esa línea, porque menos de la mitad o más del doble puede ser un error de lectura

#### Scenario: Un ticket con descuentos al pie
- **GIVEN** el ticket tiene descuentos que no dicen a qué producto corresponden
- **WHEN** el usuario abre el detalle
- **THEN** lee cuánto salió "antes de descuentos"

#### Scenario: Nunca lo compró
- **GIVEN** ningún gasto guardado tiene el producto
- **WHEN** el usuario abre el detalle
- **THEN** no ve esa línea

### Requirement: Volver a donde estabas
El botón de volver SHALL llevar a la pantalla de la app desde la que se abrió el producto, en el mismo lugar. Si se llegó por un enlace, SHALL llevar a Mi compra.

#### Scenario: Desde Ofertas
- **GIVEN** el usuario abrió el producto desde una oferta
- **WHEN** toca volver
- **THEN** está otra vez en Ofertas

#### Scenario: Un enlace de WhatsApp
- **GIVEN** el usuario abrió el producto desde un enlace
- **WHEN** toca "Mi compra"
- **THEN** llega a Mi compra

### Requirement: Lo que respalda el precio queda a un toque
Al pie, el detalle SHALL decir a la vista de qué día son los precios y que son los de cada cadena en todo el país. Un plegado "Sobre este precio" SHALL tener el código de barras, el nombre en SEPA si es distinto, que el precio es la mediana de las sucursales, y por qué un precio quedó fuera de la comparación.

#### Scenario: Un precio descartado
- **GIVEN** una cadena informa menos de la mitad que las demás
- **WHEN** el usuario abre "Sobre este precio"
- **THEN** lee qué cadena es, qué precio informa y por qué no entra en la comparación

### Requirement: El detalle avisa si no pudo traer el producto
Si el producto no se puede traer, el detalle SHALL decirlo y ofrecer probar de nuevo, y volver SHALL seguir andando. Si el código no existe, SHALL ofrecer buscarlo por nombre. Si fallan solo las promos, la nutrición o la foto, el resto SHALL verse igual.

#### Scenario: Sin conexión
- **GIVEN** el teléfono no tiene conexión
- **WHEN** el usuario abre un producto
- **THEN** lee que no se pudo traer, y puede probar de nuevo o volver

#### Scenario: Fallan las promos
- **GIVEN** el pedido de promos falla
- **WHEN** el usuario abre un producto
- **THEN** ve el precio de lista más bajo de la zona, sin mensajes de error

### Requirement: La búsqueda entiende las abreviaturas de SEPA
Las palabras de un producto SHALL incluir las completas de sus abreviaturas según el diccionario de abreviaturas. Una palabra entera buscada SHALL encontrar el producto que solo la tiene abreviada. Las reglas de "La búsqueda encuentra palabras, no pedazos" SHALL seguir valiendo.

#### Scenario: Hamburguesa abreviada en todas las cadenas
- **GIVEN** un producto que todas las cadenas describen con "HAMB"
- **WHEN** el usuario busca "hamburguesa"
- **THEN** el producto aparece

#### Scenario: Pañales no trae pan
- **WHEN** el usuario busca "pañales"
- **THEN** no aparecen productos solo porque dicen "PAN"

### Requirement: El producto se muestra con su nombre desplegado
Mismo producto, Tu lista y las tarjetas de promos SHALL mostrar el nombre desplegado según "El nombre se muestra completo sin inventar". El orden de la búsqueda por "el nombre que muestra la página" SHALL usar ese nombre.

#### Scenario: Una búsqueda que ya andaba
- **WHEN** el usuario busca "fideos"
- **THEN** los resultados siguen siendo fideos, y los que decían "FID" también se ven como "Fideos"
