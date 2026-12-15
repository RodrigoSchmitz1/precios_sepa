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
Con una zona elegida, Mismo producto SHALL separar las cadenas que tienen al
menos una sucursal en la zona de las que no, y mostrar primero las de la zona,
ordenadas de la más barata a la más cara.

#### Scenario: Producto con cadenas en la zona
- **GIVEN** la zona es "Palermo, CABA", donde hay Dia, Coto y Express (Carrefour)
- **WHEN** el usuario abre la yerba Playadito de 1 kg
- **THEN** ve primero "En tu zona" con esas tres cadenas ordenadas por precio, y después el resto de las cadenas

#### Scenario: Sin zona elegida
- **WHEN** no hay zona elegida
- **THEN** ve todas las cadenas juntas, ordenadas por precio, como hasta ahora

### Requirement: La más barata de tu zona
Con una zona elegida y al menos una cadena de la zona que venda el producto,
Mismo producto SHALL decir en el titular cuál es la más barata de la zona y
cuánto más barata es que la más cara de la zona. No SHALL repetirlo en un
recuadro aparte.

#### Scenario: Titular con zona
- **GIVEN** en Palermo el producto sale $ 4.775 en Dia y $ 6.000 en Express
- **WHEN** el usuario lo abre
- **THEN** el titular dice que en su zona la más barata es Dia, un 20% menos que Express

#### Scenario: Ninguna cadena de la zona lo vende
- **GIVEN** ninguna cadena con sucursal en la zona vende el producto
- **WHEN** el usuario lo abre
- **THEN** ve que en su zona no se consigue, y la lista de las cadenas que sí lo venden en el país

### Requirement: La búsqueda del inicio conserva la zona
Buscar un producto desde el inicio SHALL llevar a Mismo producto con la zona que
estaba elegida.

#### Scenario: Recorrido desde el inicio
- **GIVEN** el usuario eligió "Rosario, Santa Fe" en el inicio
- **WHEN** busca "aceite natura" desde el buscador del inicio
- **THEN** llega a Mismo producto con los resultados y la zona "Rosario, Santa Fe" aplicada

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
Con una zona elegida, Tu lista SHALL armar su cifra principal, el ahorro y la lista de cadenas con todos los productos usando solo las cadenas que tienen al menos una sucursal en la zona. El ahorro SHALL medirse entre la más barata y la siguiente de esas cadenas, no la más cara. Las cadenas sin sucursal en la zona SHALL ir en una sección aparte, sin entrar en el ahorro.

#### Scenario: Palermo
- **GIVEN** la zona es Palermo y la lista sale $ 54.619 en Día, $ 56.767 en Market y $ 58.030 en Express, todas con sucursal cerca
- **WHEN** el usuario ve Tu lista
- **THEN** la cifra principal dice Día, $ 54.619, y $ 2.148 menos que en Market

#### Scenario: Lomas de Zamora
- **GIVEN** la zona es "Lomas de Zamora, Buenos Aires", donde hay Carrefour, Coto, Dia, Disco, Express (Carrefour) y Maxi (Carrefour)
- **AND** la Cooperativa Obrera es la más cara del país para la lista
- **WHEN** el usuario ve Tu lista
- **THEN** la cifra principal compara la más barata de la zona con la siguiente de la zona, y la Cooperativa Obrera aparece solo en "Otras cadenas del país"

#### Scenario: Sin zona elegida
- **WHEN** no hay zona elegida
- **THEN** Tu lista compara todas las cadenas del país con la misma regla de la siguiente opción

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
Con una zona elegida, la estimación de comprar cada producto donde está más
barato SHALL usar solo cadenas de la zona.

#### Scenario: La más barata del país está afuera de la zona
- **GIVEN** un producto de la lista es más barato en una cadena sin sucursal en la zona
- **WHEN** el usuario ve cuánto sale combinando cadenas
- **THEN** ese producto entra con el precio de la cadena más barata de la zona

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
- **THEN** Tu lista pasa a comparar todas las cadenas del país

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
Cuando hay una búsqueda de 2 letras o más o un producto elegido, Mismo producto SHALL mostrar su titular en versión compacta, sin bajada. En un celular de 414x896, el primer resultado SHALL empezar antes de los 320 px.

#### Scenario: Buscar desde el celular
- **WHEN** el usuario busca "yerba playadito" en un celular
- **THEN** el primer resultado se ve sin bajar la pantalla

#### Scenario: Primera visita sin nada
- **GIVEN** no hay búsqueda ni producto elegido
- **WHEN** el usuario entra a Mismo producto
- **THEN** ve el titular completo, con la cifra del día y la bajada

### Requirement: Con zona, el titular del producto es el de la zona
Con una zona elegida y al menos una cadena de la zona que venda el producto con
precio creíble, el titular del producto, la tira de precios y las tarjetas de
cifras SHALL usar solo las cadenas de la zona. Debajo de las tarjetas, una línea
SHALL decir el rango de precios del país.

#### Scenario: Lomas de Zamora
- **GIVEN** la zona es "Lomas de Zamora, Buenos Aires" y el producto es la Playadito de 1 kg
- **WHEN** el usuario lo abre
- **THEN** el titular, la tira y las tarjetas nombran solo cadenas con sucursal en Lomas de Zamora, y Vea aparece solo en la línea del país y en la lista de otras cadenas del país

#### Scenario: Ninguna cadena de la zona lo vende
- **GIVEN** ninguna cadena con sucursal en la zona vende el producto
- **WHEN** el usuario lo abre
- **THEN** el titular dice que en su zona no se consigue, y las tarjetas muestran los precios del país

### Requirement: Una diferencia chica se dice como chica
Cuando la cadena más cara cobra menos de un 5% más que la más barata, el titular
del producto SHALL decir que cuesta casi lo mismo y la diferencia en pesos, sin
destacar el porcentaje. Vale para la comparación de la zona y para la del país.

#### Scenario: Playadito con 3% de diferencia
- **GIVEN** un producto que cuesta $ 5.079 en la más barata y $ 5.250 en la más cara
- **WHEN** el usuario lo abre
- **THEN** el titular dice que cuesta casi lo mismo en todas, con una diferencia de $ 171

### Requirement: En Tu lista, una diferencia chica se dice como chica
Cuando en Tu lista la cadena más cara entre las comparadas cobra menos de un 5%
más que la más barata, el titular SHALL decir que la compra cuesta casi lo mismo
y la diferencia en pesos, y SHALL NOT presentarla como ahorro. Vale con zona y
sin zona, con el mismo umbral que el detalle del producto.

#### Scenario: Lomas de Zamora con 2% de diferencia
- **GIVEN** la lista sale $ 13.088 en la cadena más barata de la zona y $ 13.300 en la más cara
- **WHEN** el usuario ve Tu lista
- **THEN** el titular dice que cuesta casi lo mismo, con una diferencia de $ 212, sin "ahorrás"

#### Scenario: Una diferencia grande
- **GIVEN** la lista sale $ 10.000 en la más barata y $ 11.000 en la más cara
- **WHEN** el usuario ve Tu lista
- **THEN** el titular dice cuánto ahorra, como hasta ahora

### Requirement: Los formatos de una cadena con el mismo precio van en una fila
En el detalle de un producto, los formatos de una misma cadena que tienen exactamente el mismo precio SHALL ir en una sola fila, con sus nombres y la suma de sus sucursales. Los formatos que cobran distinto SHALL seguir en filas separadas. Son formatos de una cadena Carrefour, Market y Express, y Changomás, SuperChangomás e HiperChangomás. Maxi, Vea, Disco y Jumbo NO SHALL agruparse.

#### Scenario: Dos formatos al mismo precio
- **GIVEN** la yerba cuesta $ 2.700 en Changomás y en HiperChangomás, y $ 2.600 en SuperChangomás
- **WHEN** el usuario abre el detalle
- **THEN** ve una fila "Changomás · HiperChangomás" a $ 2.700 y otra fila SuperChangomás a $ 2.600

#### Scenario: Maxi no se agrupa
- **GIVEN** el producto cuesta lo mismo en Carrefour y en Maxi (Carrefour)
- **WHEN** el usuario abre el detalle
- **THEN** Carrefour y Maxi van en filas separadas

#### Scenario: Un precio no creíble no se agrupa con uno creíble
- **GIVEN** Market tiene el mismo número que Carrefour, pero marcado fuera de la comparación
- **WHEN** el usuario abre el detalle
- **THEN** cada uno va en su fila, con su marca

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
En la sección "En tu zona" del detalle, la cantidad de sucursales de cada cadena SHALL decir que es del país ("969 sucursales en el país"), porque el precio y el conteo son de toda la cadena y no de la zona.

#### Scenario: Día en Palermo
- **GIVEN** la zona es Palermo y Día tiene 969 sucursales en el país
- **WHEN** el usuario abre un producto
- **THEN** la fila de Día en "En tu zona" dice "969 sucursales en el país"

### Requirement: Sin precio cerca no es sin stock
Cuando ninguna cadena cerca de la zona informa precio de un producto de la lista, Tu lista SHALL decir que ninguna cadena cerca informa su precio. NO SHALL decir que el producto no se consigue o que nadie lo vende: SEPA es una lista de precios, no de existencias.

#### Scenario: Un producto sin precio cerca
- **GIVEN** la zona es Rafaela y ninguna cadena cerca informa precio del alfajor regional
- **WHEN** el usuario abre Tu lista
- **THEN** lee "Ninguna cadena cerca informa precio de: Alfajor regional", y no "No se consigue en tu zona"

### Requirement: Buscar no repite la lista
La página de búsqueda NO SHALL mostrar la lista entera debajo de los resultados. Cada resultado que ya está en la lista SHALL decir "✓ En la lista". Con productos en la lista, SHALL haber un acceso "Ver mi compra (N)" que lleva a `/lista`.

#### Scenario: Buscar con una lista de 12
- **GIVEN** la lista tiene 12 productos
- **WHEN** el usuario busca "yerba playadito"
- **THEN** ve los resultados y el acceso "Ver mi compra (12)", sin los 12 productos debajo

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
