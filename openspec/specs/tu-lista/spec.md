# tu-lista Specification

## Purpose
Que la lista de productos de cada persona se encuentre desde cualquier página y
se vea cuántos productos tiene, para que vuelva a usarla en cada compra.

## Requirements

### Requirement: Tu lista se ve desde todas las páginas
El acceso a Tu lista SHALL mostrar cuántos productos tiene y SHALL verse en todas las páginas. En el celular SHALL ser la pestaña "Mi compra" de la barra de abajo; en la computadora, el menú de secciones.

#### Scenario: Volver otro día
- **GIVEN** el usuario guardó 3 productos en su lista en una visita anterior
- **WHEN** abre cualquier página del sitio en el celular
- **THEN** ve "Mi compra" con un 3 en la barra de abajo

#### Scenario: Sin lista
- **GIVEN** el usuario no tiene productos en su lista
- **WHEN** abre cualquier página
- **THEN** ve "Mi compra" sin número

### Requirement: Agregar se nota en el momento
Al agregar o quitar un producto de la lista, el número del acceso a Tu lista SHALL cambiar sin recargar la página. Quitar un producto SHALL ofrecer "Deshacer" durante unos segundos, que lo devuelve a su lugar con su cantidad.

#### Scenario: Agregar desde una búsqueda
- **GIVEN** la lista tiene 2 productos
- **WHEN** el usuario suma un resultado de la búsqueda
- **THEN** el número de "Mi compra" pasa a 3

#### Scenario: Quitar sin querer
- **GIVEN** la lista tiene 12 productos
- **WHEN** el usuario saca los huevos y toca "Deshacer"
- **THEN** vuelve a tener 12, con los huevos en su lugar

### Requirement: Tu lista tiene su página
El sitio SHALL tener una página `/lista` llamada "Mi compra", con las reglas de zona de Tu lista. Arriba SHALL ir una sola respuesta: el súper que conviene y el total. Con tarjetas marcadas y una promo bancaria de hoy que las use, la cifra SHALL incluir esa promo y decir con qué pagar y el total sin ella. Cada producto SHALL mostrar su foto, su cantidad y su precio en ese súper. Debajo, solo si conviene, su promo cerca o la cadena de la zona donde sale menos.

#### Scenario: Abrir la lista
- **GIVEN** la lista tiene 12 productos, la zona es Palermo y no hay tarjetas marcadas
- **WHEN** el usuario abre `/lista`
- **THEN** ve arriba "Te conviene Día", $ 54.619, y cada producto con su foto y su precio en Día

#### Scenario: Un producto más barato en otra cadena
- **GIVEN** la leche sale $ 1.690 en Día y $ 1.540 en Vea, una cadena de la zona
- **WHEN** el usuario ve la leche en su lista
- **THEN** ve $ 1.690 y debajo "En Vea, $ 1.540"

#### Scenario: Con tu tarjeta un viernes
- **GIVEN** es viernes, el usuario marcó la Cuenta Digital de Carrefour Banco (15 % en caja en Market) y la lista sale $ 56.767 en Market y $ 54.619 en Día
- **WHEN** abre `/lista`
- **THEN** ve arriba Market, $ 48.252 con la Cuenta Digital, y que sin esa promo sale $ 54.619 en Día

### Requirement: Lo demás de Mi compra va plegado
Con productos, Mi compra SHALL mostrar de arriba a abajo: la respuesta, el changuito, el campo, "Lo de siempre" y la lista. Los otros súper con su promo bancaria del día, el día de la semana que más conviene con tus tarjetas, la compra en dos, la compra online y los mayoristas SHALL ir dentro de "¿Dónde la comprás?". Sin productos SHALL mostrar el changuito vacío, "¿Qué falta en casa?", el campo y "Lo de siempre".

#### Scenario: Lo demás plegado
- **WHEN** el usuario abre `/lista` con productos
- **THEN** ve la respuesta y su lista, y los otros súper aparecen al tocar la respuesta

#### Scenario: Lista vacía
- **GIVEN** la lista no tiene productos
- **WHEN** el usuario abre `/lista`
- **THEN** lee "¿Qué falta en casa?" y puede buscar, dictar, escanear o sumar algo de "Lo de siempre"

#### Scenario: El día que conviene
- **GIVEN** el usuario tiene Mercado Pago marcado y en Carrefour hay 15 % los jueves
- **WHEN** ve Carrefour en "¿Dónde la comprás?"
- **THEN** lee que los jueves con Mercado Pago le sale menos y cuánto

### Requirement: Una sola lista en todo el sitio
La lista SHALL ser la misma en el encabezado, en `/lista` y en Mismo producto, y
SHALL seguir guardándose en el navegador con la misma clave que antes. Un cambio
hecho en otra pestaña SHALL verse sin recargar. Con una cuenta activa, esa misma
lista SHALL ser también la del espacio de la cuenta (ver `lista-compartida`): un
cambio que llega de otro teléfono SHALL verse en el encabezado, en `/lista` y en
Mismo producto sin recargar.

#### Scenario: La lista que ya estaba guardada
- **GIVEN** el usuario armó una lista antes de este cambio
- **WHEN** abre el sitio
- **THEN** ve la misma lista, con los mismos productos y cantidades

#### Scenario: Otra pestaña
- **GIVEN** el sitio está abierto en dos pestañas
- **WHEN** el usuario agrega un producto en una
- **THEN** el número del encabezado de la otra también cambia

#### Scenario: Otro teléfono del hogar
- **GIVEN** el usuario tiene cuenta, está en un hogar y su lista tiene 3 productos
- **WHEN** otro miembro suma un producto y el teléfono sincroniza
- **THEN** el número de "Mi compra" pasa a 4 sin recargar

### Requirement: Abrir una lista compartida
Al abrir el link de una lista compartida, la página SHALL mostrar la lista recibida con sus productos y cantidades, cotizada con la zona de quien la abre. No SHALL cambiar la lista guardada hasta que la persona elija.
- Si no tenía lista, la recibida SHALL guardarse directo.
- Si tenía, SHALL elegir entre "Sumar a mi lista" (los nuevos se agregan, y en un producto repetido queda la cantidad mayor) y "Reemplazar mi lista".
- Un producto del link que ya no existe SHALL omitirse, diciendo cuántos.

#### Scenario: Sin lista propia
- **GIVEN** el usuario no tiene lista guardada
- **WHEN** abre un link con 3 productos
- **THEN** su lista pasa a tener esos 3 productos con sus cantidades

#### Scenario: Con lista propia
- **GIVEN** el usuario tiene 5 productos guardados
- **WHEN** abre un link con 3 productos, uno de ellos repetido
- **THEN** ve la lista recibida y sus precios, su lista no cambió, y puede sumar (queda con 7) o reemplazar (queda con 3)

### Requirement: Pegar una lista escrita
El campo de "¿Qué te falta comprar?" SHALL recibir texto libre, como el de un chat. Cada renglón, o cada ítem separado por comas si es uno solo, SHALL convertirse en un producto con el buscador del sitio:
- la cantidad del principio o del final ("2 leches", "atún x3") SHALL tomarse como cantidad;
- las viñetas y las palabras de relleno no SHALL buscarse;
- si el renglón nombra un básico, SHALL preferirse el producto de los básicos.

El pegado no SHALL usar IA ni consultar la base. Ya no hay una sección aparte "Pegar una lista de WhatsApp".

#### Scenario: Una lista de WhatsApp
- **WHEN** el usuario pega "- 2 leches
- yerba
- 1 docena de huevos
- pan lactal" en el campo y toca "Sumar"
- **THEN** se anotan 4 productos: leche con cantidad 2, la yerba de los básicos, huevos y pan lactal

#### Scenario: Una sola línea con comas
- **WHEN** el usuario pega "yerba, aceite, fideos" y toca "Sumar"
- **THEN** se anotan 3 productos

### Requirement: Tu canasta lleva a Mi compra
La dirección `/canasta-personalizada` SHALL llevar a `/lista`, conservando la zona del link si la tiene.

#### Scenario: Link viejo
- **WHEN** el usuario abre `/canasta-personalizada?zona=AR-C:Palermo`
- **THEN** llega a `/lista?zona=AR-C:Palermo`

### Requirement: Sumar un producto escaneando su código
Mi compra SHALL tener un botón para escanear que abre la cámara y lee el código de barras de un producto. Con un código conocido, SHALL mostrar su ficha, desde donde se suma. Con un código desconocido, SHALL decir que ese producto no está en los precios de SEPA y ofrecer buscarlo por nombre. Sin permiso de cámara o sin cámara, SHALL decirlo y ofrecer escribir el código. Leer el código NO SHALL consultar BigQuery.

#### Scenario: Escanear una yerba
- **WHEN** el usuario escanea el código de barras de un paquete de Yerba Playadito 1 kg
- **THEN** ve su ficha con el precio en las cadenas de su zona y puede sumarlo

#### Scenario: Código que no está
- **WHEN** el usuario escanea un código que no está en los precios de SEPA
- **THEN** lee que ese producto no figura y puede buscarlo por nombre

#### Scenario: Sin permiso de cámara
- **WHEN** el usuario no da permiso para la cámara
- **THEN** lee que sin cámara puede escribir el código, y tiene el campo para hacerlo

### Requirement: Armar la lista con lo que comprás
Mi compra SHALL mostrar "Lo de siempre": los productos de la compra habitual (la misma regla que Mis gastos: vinculados en al menos dos tickets de los últimos 90 días, con su cantidad típica) que no están en la lista. Cada uno SHALL sumarse con un toque, y todos juntos con otro, que se puede deshacer. Sin compra habitual SHALL mostrar en su lugar 12 productos comunes con el título "Lo que más se lleva", sin sugerir que son de la persona.

#### Scenario: Productos que se repiten
- **GIVEN** la compra habitual tiene la yerba con cantidad típica 1 y la leche con 3
- **WHEN** el usuario toca "Sumar los 2"
- **THEN** la lista suma la yerba con 1 y la leche con 3

#### Scenario: Sin compra habitual
- **GIVEN** el usuario solo anotó montos a mano
- **WHEN** abre Mi compra
- **THEN** ve "Lo que más se lleva" y no "Lo de siempre"

#### Scenario: Ya está todo
- **GIVEN** todos los productos habituales están en la lista
- **WHEN** abre Mi compra
- **THEN** no ve la sección

### Requirement: La zona guardada no parpadea
Con una zona guardada en el teléfono, Mi compra NO SHALL mostrar en ningún momento el pedido de elegir zona. Mientras llegan los precios de la zona, SHALL mostrar un aviso de carga.

#### Scenario: Entrar con zona guardada
- **GIVEN** el usuario eligió Palermo en una visita anterior
- **WHEN** abre `/lista` sin la zona en la dirección
- **THEN** no ve "Elegí tu zona arriba" mientras carga, y después ve la comparación de Palermo

### Requirement: Sin zona, Mi compra no nombra una cadena ganadora
Sin zona elegida, Mi compra SHALL NOT nombrar la cadena más barata del país. En el lugar de la respuesta SHALL invitar a elegir la zona (ubicación del teléfono o barrio o localidad). El total de la lista en cada cadena del país SHALL seguir disponible a un toque, en "Todas las cadenas". En el súper SHALL poder usarse igual, sin precios.

#### Scenario: Ejemplo sin zona
- **GIVEN** el usuario no eligió zona y tiene 5 productos
- **WHEN** abre Mi compra
- **THEN** arriba lee que eligiendo su zona le dice en qué súper cerca le conviene, sin el nombre de ninguna cadena, y puede abrir "Todas las cadenas"

#### Scenario: Después de elegir la zona
- **GIVEN** el usuario está en Mi compra sin zona
- **WHEN** elige Palermo
- **THEN** ve arriba el súper que conviene cerca de Palermo

### Requirement: Tu lista muestra los mayoristas cerca aparte
Con una zona elegida, Tu lista SHALL mostrar en una sección aparte cada mayorista con sucursal cerca que venda productos de la lista: cuántos de los productos tiene y cuánto suman por unidad comprando el bulto. Los mayoristas SHALL NOT entrar en el titular, el ahorro, los totales por cadena ni la combinación de cadenas.

#### Scenario: Maxiconsumo cerca con 7 de 10 productos
- **GIVEN** la lista tiene 10 productos y Maxiconsumo, con sucursal cerca, vende 7
- **WHEN** el usuario abre Tu lista
- **THEN** ve una línea de Maxiconsumo con 7 de 10 productos y su suma por unidad comprando el bulto, y el titular y el ahorro siguen siendo entre súper

#### Scenario: Sin mayoristas cerca
- **GIVEN** ningún mayorista tiene sucursal cerca de la zona
- **WHEN** el usuario abre Tu lista
- **THEN** no aparece la sección de mayoristas

### Requirement: Dictar o escribir lo que falta
Mi compra SHALL tener, en el campo de buscar, un botón para dictar. Dictar SHALL usar el reconocimiento de voz del navegador (`SpeechRecognition` o `webkitSpeechRecognition`) en `es-AR`, SHALL empezar solo cuando la persona toca el botón y SHALL mostrar en grande lo que va entendiendo. Tocar de nuevo, o que el navegador termine de escuchar, SHALL anotar lo dicho. NO SHALL usar un servicio pago ni mandar audio a la API de Changuito: recibe solo el texto.

#### Scenario: Dictar en un teléfono que puede
- **GIVEN** el navegador tiene `webkitSpeechRecognition`
- **WHEN** el usuario toca el micrófono y dice "dos leches, fideos y yerba"
- **THEN** ve el texto mientras habla y, al terminar, los 3 productos caen en el changuito

#### Scenario: Escribir igual
- **WHEN** el usuario escribe "leche, fideos" en el campo y elige anotarlos
- **THEN** se anotan 2 cosas, igual que dictando

### Requirement: Sin dictado, se escribe
Si el navegador no tiene reconocimiento de voz, la caja SHALL mostrar solo el campo, con un aviso que explique cómo usar el micrófono del teclado. Si el permiso del micrófono se niega, si no se oye nada, si falla la red o si el servicio no está disponible (como pasa en algunas apps instaladas en la pantalla de inicio del iPhone), SHALL decirse en palabras simples y el campo SHALL seguir andando.

#### Scenario: Firefox
- **GIVEN** el navegador no tiene `SpeechRecognition` ni `webkitSpeechRecognition`
- **WHEN** el usuario abre Mi compra
- **THEN** no ve el botón de micrófono y ve el campo con el aviso del teclado

#### Scenario: Permiso negado
- **GIVEN** el usuario negó el permiso del micrófono
- **WHEN** toca el micrófono
- **THEN** lee que Changuito no tiene permiso para usar el micrófono y cómo darlo, y puede escribir en el campo

### Requirement: Frases habladas
Con el texto dictado, el intérprete SHALL partir la frase en ítems por comas, puntos, " y " o " e ". Un tramo sin separadores SHALL cortarse donde el buscador deja de encontrar productos con todas las palabras juntas. En los dos modos, dictado y escrito, los números dichos al principio ("un", "una", "dos" … "doce") SHALL tomarse como cantidad y los envases ("paquete", "botella", "caja", "bolsa", "lata", "sachet", "frasco", "pack") no SHALL buscarse. Todo SHALL resolverse con el índice en memoria, sin consultar la base.

#### Scenario: Una frase sin comas
- **WHEN** el texto dictado es "dos leches un paquete de fideos yerba y papel higiénico"
- **THEN** salen 4 ítems: leche con cantidad 2, fideos con cantidad 1, yerba y papel higiénico

#### Scenario: Dos palabras que van juntas
- **WHEN** el texto dictado es "papel higiénico pan lactal"
- **THEN** salen 2 ítems, papel higiénico y pan lactal, y no 4

### Requirement: Se anota directo
Lo interpretado SHALL entrar a la lista sin un paso de revisión, con el producto elegido de cada ítem y su cantidad, y un aviso "Anotamos N cosas" con "Deshacer" durante unos segundos. "Deshacer" SHALL dejar la lista como estaba antes. Un producto que ya estaba en la lista SHALL quedar con la cantidad mayor. Los ítems sin resultado SHALL listarse aparte ("No encontramos: …") para escribirlos de otra forma, sin frenar a los demás. Anotar no SHALL superar el tope de 50 productos: si no entran todos, SHALL decirse cuántos quedaron afuera.

#### Scenario: Anotar y deshacer
- **GIVEN** la lista tiene 2 productos
- **WHEN** el usuario dicta "yerba y aceite" y después toca "Deshacer"
- **THEN** la lista vuelve a tener los 2 productos de antes

#### Scenario: Algo que no se encuentra
- **WHEN** el usuario dicta "yerba y xzqw"
- **THEN** la yerba queda anotada y se lee "No encontramos: xzqw"

### Requirement: El producto por defecto es el más común
Para cada ítem SHALL elegirse el producto de los básicos si el ítem nombra uno. Si no, SHALL elegirse el primero del buscador, que pone primero la categoría nombrada y después lo que venden más cadenas. No SHALL elegirse el más barato por defecto: suele ser una marca que vende una sola cadena, y entonces el total deja de compararse entre súper.

#### Scenario: Fideos
- **WHEN** el usuario dicta "fideos"
- **THEN** se anota el spaghetti de los básicos, y no una marca propia de una sola cadena

### Requirement: Lo que se pidió queda en el ítem
Un ítem anotado por dictado o escrito SHALL guardar lo que dijo la persona ("Fideos") y mostrarlo arriba del nombre del producto. Lo pedido SHALL guardarse en el teléfono junto con la lista. Una lista guardada antes, sin lo pedido, SHALL seguir viéndose igual que hoy.

#### Scenario: Volver otro día
- **GIVEN** el usuario anotó "fideos" y cerró el navegador
- **WHEN** vuelve a Mi compra
- **THEN** ve "Fideos" arriba de "Lucchetti spaghetti 500 g", con su cantidad

### Requirement: Cambiar un producto de la lista
Tocar un ítem de la lista SHALL abrir su ficha con el cambio primero, arriba de los precios:
- un buscador para otra marca u otro producto, que busca mientras se escribe y también se puede dictar donde el navegador lo permite;
- hasta 8 opciones con foto de lo que se pidió, una por marca primero, con el precio más bajo entre los súper de la zona; si el ítem no tiene pedido, las marcas comunes de su categoría;
- un orden "Más comunes" o "Más baratos".

Tocar una opción SHALL reemplazar el producto sin otro paso, cerrar la ficha y ofrecer "Deshacer".

Elegir una opción SHALL reemplazar el producto en el mismo lugar de la lista, con la misma cantidad y lo mismo pedido. Si se buscó y lo elegido es de otra categoría, lo pedido SHALL pasar a ser lo buscado. Una opción que vende una sola cadena de la zona SHALL decirlo ("Solo en Día"). Sin zona, el precio SHALL ser el más bajo del país y decirlo. Las opciones SHALL salir de una sola cotización sobre el índice en memoria, sin consultar la base.

#### Scenario: Cambiar los fideos por los más baratos
- **GIVEN** la lista tiene "Fideos: Lucchetti spaghetti 500 g", cantidad 2
- **WHEN** el usuario toca el producto, elige "Más baratos" y toca la primera opción
- **THEN** el ítem pasa a ese producto, con cantidad 2, sigue diciendo "Fideos" y el total por súper se recalcula

#### Scenario: Una opción de una sola cadena
- **GIVEN** la marca propia de Día solo tiene precio en Día entre los súper de la zona
- **WHEN** el usuario abre la ficha del producto
- **THEN** esa opción dice "Solo en Día"

#### Scenario: El dictado entendió otra cosa
- **GIVEN** la persona dijo "sprite" y se anotó "Spray: Roby extra fuerte"
- **WHEN** toca el producto, escribe o dice "sprite" y toca la lata
- **THEN** el renglón pasa a "Sprite" con la lata, en el mismo lugar, y puede deshacerlo

### Requirement: Tachar lo que ya está en el changuito
En "Estoy en el súper", cada producto SHALL poder tacharse y destacharse con un toque. Un producto tachado SHALL verse tachado y atenuado, en el mismo lugar, con su nombre todavía legible. Tachar no SHALL sacarlo de la lista ni cambiar su total. Esto SHALL andar con cuenta o sin ella.

#### Scenario: Tachar la leche
- **GIVEN** la lista tiene Leche y Pan
- **WHEN** el usuario toca Leche
- **THEN** Leche se ve tachada, sigue en la lista y el total de Mi compra no cambia

#### Scenario: Destachar
- **GIVEN** Leche está tachada
- **WHEN** el usuario vuelve a tocarla
- **THEN** Leche se ve como antes, sale del changuito y deja de sumar en lo que lleva

#### Scenario: Lector de pantalla
- **WHEN** un lector de pantalla llega a Leche
- **THEN** anuncia una casilla "Leche, en el changuito" marcada o sin marcar

### Requirement: Terminé la compra
En "Estoy en el súper" SHALL haber un control "Deslizá para terminar", que también SHALL andar con teclado y lector de pantalla. SHALL preguntar cuánto pagaste, con la suma de lo tachado ya escrita y editable, y ofrecer "Guardar en Gastos", escanear el ticket si la lectura de tickets está prendida, o terminar sin guardar. Los tachados SHALL salir de la lista y los demás quedar. Durante unos segundos SHALL poder deshacerse todo.

#### Scenario: Terminar la compra
- **GIVEN** la lista tiene 6 productos y 4 están tachados, por $ 14.900
- **WHEN** el usuario termina y toca "Guardar en Gastos"
- **THEN** Gastos tiene una compra de $ 14.900 con sus 4 productos y la lista queda con los otros 2

#### Scenario: Sin tachados
- **GIVEN** ningún producto está tachado
- **WHEN** el usuario desliza para terminar
- **THEN** el monto está vacío y puede escribirlo, y la lista no pierde productos

#### Scenario: Deshacer
- **GIVEN** el usuario guardó la compra en Gastos
- **WHEN** toca "Deshacer"
- **THEN** la compra sale de Gastos y los productos vuelven a la lista, tachados

#### Scenario: Compra en dos
- **GIVEN** eligió Maxi y Coto y tachó productos de los dos
- **WHEN** guarda la compra
- **THEN** Gastos tiene una compra por cada súper, con su monto

### Requirement: Vaciar se puede deshacer
Al final de la lista SHALL haber "Vaciar la lista", que SHALL ofrecer "Deshacer" durante unos segundos, el mismo que "Terminé la compra".

#### Scenario: Vaciar sin querer
- **GIVEN** la lista del hogar tiene Leche tachada y Pan
- **WHEN** el usuario vacía la lista y después toca "Deshacer"
- **THEN** vuelven Leche, tachada, y Pan

### Requirement: Lo tachado se recuerda
Un producto tachado SHALL seguir tachado al recargar la página o volver otro día. Las listas guardadas antes de este cambio SHALL abrirse sin ningún producto tachado. El link para compartir la lista no SHALL llevar lo tachado.

#### Scenario: Recargar
- **GIVEN** Leche está tachada
- **WHEN** el usuario recarga la página
- **THEN** Leche sigue tachada

#### Scenario: Compartir con tachados
- **GIVEN** la lista tiene Leche tachada y Pan sin tachar
- **WHEN** el usuario manda el link de la lista
- **THEN** quien lo abre recibe Leche y Pan, ninguno tachado

### Requirement: Dónde conviene la compra
Con zona, el súper que conviene SHALL ser el de menor costo entre las cadenas de la zona. Cuando a una le faltan productos, su costo SHALL sumar esos productos al precio más bajo de otra cadena de la zona. Una cadena a la que le falta más de 1 producto, o más del 10 % en listas de más de 10, SHALL ir después de las demás. El total SHALL sumar solo lo que esa cadena tiene. Lo que no vende ninguna cadena de la zona SHALL NOT contar como faltante.

#### Scenario: Le falta un producto y conviene igual
- **GIVEN** en una lista de 21, Maxi no tiene azúcar y los otros 20 salen $ 11.968 menos que en Carrefour Market
- **WHEN** la persona abre Mi compra
- **THEN** ve Maxi, con "$ 11.968 menos, pero sin azúcar"

#### Scenario: Le faltan varios
- **GIVEN** la lista tiene 12 productos y a Día le faltan 2
- **WHEN** la persona abre Mi compra
- **THEN** Día no es la respuesta, aunque su total sea el más bajo

#### Scenario: Faltar no abarata
- **GIVEN** a Coto le falta un producto que en otros súper sale $ 2.100, y sin él sale $ 1.000 menos que Vea, que tiene todo
- **WHEN** se ordenan los súper
- **THEN** Vea va antes que Coto

### Requirement: La misma respuesta en todos lados
Inicio, Mi compra y el texto para compartir SHALL nombrar el mismo súper y el mismo total para la misma lista y zona. Si a ese súper le falta un producto, el texto para compartir SHALL decirlo.

#### Scenario: Compartir con un faltante
- **GIVEN** conviene Maxi y no tiene azúcar
- **WHEN** la persona comparte la lista
- **THEN** el texto dice el total en Maxi y que falta el azúcar

### Requirement: Contra qué se compara
La diferencia SHALL medirse contra la siguiente cadena más barata que tenga los mismos productos. Con menos de 5 % SHALL decir que sale casi lo mismo, sin presentarla como ahorro. Sin otra cadena que los tenga, SHALL NOT mostrarse una diferencia.

#### Scenario: Una diferencia grande
- **GIVEN** la lista sale $ 53.498 en Maxi y $ 57.510 en Vea
- **WHEN** la persona abre Mi compra
- **THEN** lee "$ 4.012 menos que en Vea"

#### Scenario: Casi lo mismo
- **GIVEN** la lista sale $ 13.088 en Día y $ 13.300 en Coto
- **WHEN** la persona abre Mi compra
- **THEN** lee que en Coto sale casi lo mismo, sin "menos" ni color de ahorro

### Requirement: Elegir dónde comprar
Al tocar la respuesta SHALL abrirse "¿Dónde la comprás?", con todos los súper de la zona, su total y cuánto más salen o qué les falta. Elegir uno SHALL cambiar la cifra y los precios de toda la página. La elección SHALL durar hasta terminar la compra, vaciar la lista o cambiar la zona.

#### Scenario: Elegir otro súper
- **GIVEN** conviene Maxi y Vea sale $ 4.012 más
- **WHEN** la persona elige Vea
- **THEN** arriba dice "Comprás en Vea" con su total, que Maxi sale $ 4.012 menos, y cada producto muestra su precio en Vea

#### Scenario: Dejó de vender algo
- **GIVEN** la persona eligió Vea y suma un producto que Vea no tiene
- **WHEN** vuelve a la lista
- **THEN** sigue en Vea y ese producto dice que no está ahí

### Requirement: La compra en dos súper
"¿Dónde la comprás?" SHALL ofrecer "En dos" cuando repartir la lista entre dos cadenas de la zona cubre todos los productos y sale menos que en una sola. SHALL mostrar qué se compra en cada una, su subtotal y cuánto menos sale. Si no baja el total, SHALL NOT ofrecerse.

#### Scenario: Conviene repartir
- **GIVEN** todo en Maxi sale $ 53.498, y con la leche y la manteca en Coto sale $ 51.548
- **WHEN** la persona toca "En dos"
- **THEN** ve las dos partes con sus productos y "$ 1.950 menos que comprar todo en Maxi"

#### Scenario: No conviene
- **GIVEN** la cadena más barata tiene el mejor precio de cada producto
- **WHEN** la persona abre "¿Dónde la comprás?"
- **THEN** no ve "En dos"

### Requirement: El changuito
Arriba de Mi compra SHALL haber un changuito con los productos de la lista. Sumar un producto SHALL hacerlo caer adentro y sacarlo SHALL quitarlo. Tocar uno SHALL abrir su ficha. Es un adorno de la lista: para un lector de pantalla SHALL estar oculto, y todo lo que muestra SHALL estar en la lista. Con más de 24 productos SHALL mostrar los últimos 24.

#### Scenario: Sumar un producto
- **WHEN** la persona suma yerba
- **THEN** la yerba cae en el changuito y aparece primera en la lista

#### Scenario: Otro teléfono del hogar
- **GIVEN** la lista es compartida y está abierta
- **WHEN** otra persona del hogar suma leche
- **THEN** la leche cae en el changuito sin recargar

#### Scenario: Sin foto
- **GIVEN** un producto que no tiene foto
- **WHEN** entra a la lista
- **THEN** cae un paquete liso con su nombre

#### Scenario: Recorte dudoso
- **GIVEN** la foto no se puede recortar bien
- **WHEN** el producto cae en el changuito
- **THEN** se ve la foto entera sobre una tarjeta blanca, no un producto cortado

### Requirement: Buscar dentro de Mi compra
El campo de Mi compra SHALL abrir la búsqueda a pantalla completa, con el orden de resultados de siempre y un filtro por góndola. Cada resultado SHALL mostrar foto, nombre, tamaño, el precio más bajo de la zona y en qué cadena, y un botón para sumarlo que muestra cuántos lleva. Abajo SHALL verse el total de la lista y "Listo". Pegar una lista escrita SHALL anotarla entera.

#### Scenario: Sumar sin salir
- **WHEN** la persona busca "leche" y suma dos distintas
- **THEN** sigue en los resultados, ve el total actualizado y con "Listo" vuelve a la lista

#### Scenario: Sin resultados
- **WHEN** busca "xzqw"
- **THEN** lee que no se encontró y que pruebe con la marca o una palabra más corta

#### Scenario: Pegar una lista
- **WHEN** pega "2 leches, yerba, fideos"
- **THEN** se ofrece anotar los 3 productos de una vez

#### Scenario: Falla la búsqueda
- **GIVEN** no hay conexión
- **WHEN** busca "leche"
- **THEN** lee que no se pudo buscar, puede reintentar y no pierde lo escrito

### Requirement: Buscar como habla la gente
La búsqueda NO SHALL exigir las palabras que solo unen ("de", "la", "para"), y SHALL perdonar un error de una letra cuando lo escrito no encuentra nada. SHALL mostrar hasta 150 resultados, por tandas. Con pocos resultados SHALL agregar al final, con título propio, los que tienen casi todas las palabras. Al dictar o pegar una lista NO SHALL anotarse un parecido.

#### Scenario: Con la marca
- **WHEN** la persona busca "tapas de empanada la salteña"
- **THEN** ve las tapas para empanadas de La Salteña

#### Scenario: Muchos resultados
- **GIVEN** hay más de 30 tapas de empanadas
- **WHEN** la persona llega al final de la lista
- **THEN** aparecen las que siguen

#### Scenario: No hay uno igual
- **WHEN** ningún producto tiene todas las palabras
- **THEN** lee "No hay uno igual. Lo más parecido:" y los parecidos

### Requirement: Un súper que no publica sus precios
Un súper con sucursal en la zona que dejó de publicar SHALL verse en las filas de Inicio y Ofertas y en "¿Dónde la comprás?", diciendo desde cuándo. NO SHALL mostrar precios viejos.

#### Scenario: Parado en un Coto
- **GIVEN** hay un Coto en la zona y su último precio es del 19/12
- **WHEN** la persona toca Coto en Ofertas
- **THEN** lee que no publica sus precios desde el 19/12 y que los va a ver ahí cuando vuelva

### Requirement: La ficha del producto
Tocar un producto SHALL abrir una ficha con su foto, el precio en cada cadena de la zona del más barato al más caro, la promo cerca si mejora ese precio y las acciones: cambiar la cantidad, cambiarlo por otro o sumarlo. SHALL tener un acceso al detalle completo.

#### Scenario: Promo que conviene
- **GIVEN** la manteca sale $ 4.490 en Vea y Día la tiene en promo a $ 3.387 hasta el 27/12
- **WHEN** la persona abre su ficha
- **THEN** ve la promo de Día arriba de los precios, con su vencimiento

#### Scenario: Promo llevando dos
- **GIVEN** la promo pide comprar más de una unidad
- **WHEN** la persona abre la ficha
- **THEN** lee que ese precio es llevando dos, y NO SHALL usarse en el total

### Requirement: Estoy en el súper
Con productos, Mi compra SHALL ofrecer "Estoy en el súper", que abre un modo sin la barra de abajo: el changuito vacío, cuánto llevás y la lista por góndola, con lo de heladera al final. Con la compra en dos, SHALL agruparse por súper. El renglón entero SHALL tachar, con al menos 64 px de alto. "Atrás" SHALL volver a la lista sin perder lo tachado.

#### Scenario: Entrar y tachar
- **WHEN** la persona entra y tacha la yerba de $ 4.800
- **THEN** la yerba cae en el changuito y dice que lleva $ 4.800

#### Scenario: Volver más tarde
- **GIVEN** la persona tachó 3 productos y cerró la app
- **WHEN** abre Mi compra
- **THEN** ve "Seguir en el súper", y al entrar los 3 siguen tachados y en el changuito

#### Scenario: Un producto que ese súper no tiene
- **GIVEN** la persona compra en Maxi y Maxi no tiene azúcar
- **WHEN** llega al azúcar
- **THEN** lee que no está ahí, y puede tacharlo igual sin que sume
