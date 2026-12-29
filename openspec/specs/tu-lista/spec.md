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
Al agregar o quitar un producto de la lista, el número del acceso a Tu lista SHALL cambiar sin recargar la página.

#### Scenario: Agregar desde una búsqueda
- **GIVEN** la lista tiene 2 productos
- **WHEN** el usuario toca "+ Lista" en un resultado de Buscar
- **THEN** el número de "Mi compra" pasa a 3

### Requirement: Tu lista tiene su página
El sitio SHALL tener una página `/lista` llamada "Mi compra", con las reglas de zona de Tu lista. Arriba SHALL ir una sola cifra: la cadena donde la lista sale más barata y el total. Con tarjetas marcadas y una promo bancaria de hoy que las use, la cifra SHALL incluir esa promo y mostrar al lado la opción sin promo bancaria. Cada producto SHALL mostrar su foto, su cantidad y su precio en la cadena de la cifra. Debajo, su promo cerca o la cadena de la zona donde sale menos y a cuánto.

#### Scenario: Abrir la lista
- **GIVEN** la lista tiene 12 productos, la zona es Palermo y no hay tarjetas marcadas
- **WHEN** el usuario abre `/lista`
- **THEN** ve arriba "$ 54.619 en Día" y cada producto con su foto y su precio en Día

#### Scenario: Un producto más barato en otra cadena
- **GIVEN** la leche sale $ 1.690 en Día y $ 1.540 en Vea, una cadena de la zona
- **WHEN** el usuario ve la leche en su lista
- **THEN** ve $ 1.690 y debajo "Más barato en Vea: $ 1.540"

#### Scenario: Con tu tarjeta un viernes
- **GIVEN** es viernes, el usuario marcó la Cuenta Digital de Carrefour Banco (15 % en caja en Market) y la lista sale $ 56.767 en Market y $ 54.619 en Día
- **WHEN** abre `/lista`
- **THEN** ve arriba "$ 48.252 en Market" con la Cuenta Digital y, al lado, "$ 54.619 en Día, sin promo bancaria"

### Requirement: Lo demás de Mi compra va plegado
Con productos, Mi compra SHALL mostrar "Otras opciones hoy" a la vista: las otras cadenas de la zona con su total y su promo bancaria del día, la compra en 2 súper y, para cada cadena, el día de la semana en que más conviene con tus tarjetas. El detalle de la compra en 2 o 3 súper y el total con las promos de góndola SHALL quedar plegados. Sin productos, la página SHALL explicar cómo se agregan y ofrecer "Ver un ejemplo", el buscador, el escaneo, los básicos y armarla describiendo el hogar.

#### Scenario: Lo demás plegado
- **WHEN** el usuario abre `/lista` con productos
- **THEN** ve "Otras opciones hoy" con cada cadena y su total, y el detalle de 2 súper y el total con promos de góndola aparecen cerrados

#### Scenario: Lista vacía
- **GIVEN** la lista no tiene productos
- **WHEN** el usuario abre `/lista`
- **THEN** lee cómo agregar productos y tiene "Ver un ejemplo", el buscador, "Escanear", los básicos y "Contanos quiénes viven en tu casa"

#### Scenario: El día que conviene
- **GIVEN** el usuario tiene Mercado Pago marcado y en Carrefour hay 15 % los jueves
- **WHEN** ve Carrefour en "Otras opciones hoy"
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

### Requirement: Armar la lista con productos básicos
Tu lista SHALL ofrecer un armado rápido con unos 40 productos básicos agrupados (almacén, desayuno, lácteos, bebidas, limpieza, higiene). Cada uno SHALL sumarse a la lista con un toque y sacarse con otro. Los productos SHALL salir de una lista fija de búsquedas resuelta con el buscador del sitio, que la API resuelve sin consultar BigQuery.

#### Scenario: Lista vacía
- **GIVEN** el usuario no tiene productos en su lista
- **WHEN** abre Tu lista
- **THEN** ve los básicos agrupados, y al tocar "Yerba" se suma la Playadito de 1 kg a la lista

#### Scenario: Sacar un básico
- **GIVEN** el usuario sumó la yerba desde el armado rápido
- **WHEN** la vuelve a tocar
- **THEN** la yerba sale de su lista

### Requirement: Con productos, los básicos quedan plegados
Cuando la lista ya tiene productos, el armado rápido SHALL quedar plegado bajo "Sumar básicos" y abrirse a pedido, para no tapar la comparación.

#### Scenario: Lista con productos
- **GIVEN** la lista tiene 8 productos
- **WHEN** el usuario abre Tu lista
- **THEN** ve primero la comparación, y "Sumar básicos" cerrado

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

### Requirement: Armar la compra describiendo el hogar
Mi compra SHALL ofrecer "Contanos quiénes viven en tu casa": con una descripción libre, la IA propone categorías y cantidades por mes, y para cada categoría la persona elige una marca entre las más comunes con un toque. Cada marca elegida SHALL sumarse a la lista con las unidades que cubren la cantidad del mes.

#### Scenario: Familia de cuatro
- **GIVEN** la lista está vacía
- **WHEN** el usuario escribe "somos 2 adultos y 2 chicos" y elige una yerba de 500 g para "Yerba, 2 kg por mes"
- **THEN** la yerba entra a la lista con 4 unidades

#### Scenario: La IA está al límite
- **GIVEN** el servicio de la IA responde que superó el límite de pedidos
- **WHEN** el usuario manda la descripción
- **THEN** la página dice que pruebe en un minuto y ofrece empezar desde la canasta básica

### Requirement: Empezar desde la canasta básica
Mi compra SHALL ofrecer empezar desde la canasta básica del INDEC sin usar la IA: muestra sus categorías con la cantidad por mes y la persona elige las marcas igual que con la descripción del hogar.

#### Scenario: Canasta básica
- **WHEN** el usuario toca "Empezar con la canasta básica"
- **THEN** ve las categorías de la canasta básica con sus cantidades y puede elegir una marca en cada una

### Requirement: Dónde comprarla cerca
Con una zona elegida y productos en la lista, Mi compra SHALL mostrar la mejor forma de comprarla en 1, 2 y 3 cadenas con sucursal dentro del radio, con la sucursal más cercana de cada una en un mapa y qué productos se compran en cada una. SHALL decir que usa el precio de cada cadena para todo el país. Primero cuenta cubrir más productos y después el total.

#### Scenario: Dos paradas
- **GIVEN** la lista tiene 10 productos, la zona es Palermo y en Coto salen $ 30.000 y en Día $ 28.000, pero comprando 6 en Día y 4 en Coto salen $ 26.500
- **WHEN** el usuario mira "Dónde comprarla cerca"
- **THEN** ve la opción de 1 cadena (Día, $ 28.000) y la de 2 (Día y Coto, $ 26.500), con la sucursal más cercana de cada una

#### Scenario: Sin zona
- **GIVEN** el usuario no eligió zona
- **WHEN** abre Mi compra con productos
- **THEN** "Dónde comprarla cerca" le pide elegir la zona

#### Scenario: Ninguna sucursal en el radio
- **GIVEN** no hay sucursales dentro del radio elegido
- **WHEN** el usuario mira "Dónde comprarla cerca"
- **THEN** la página lo dice y ofrece un radio más grande

### Requirement: Una canasta guardada pasa a la lista
Si el navegador tiene una canasta guardada de Tu canasta, Mi compra SHALL ofrecer elegir las marcas de sus categorías para pasarla a la lista. Al terminar o descartarla, la oferta SHALL dejar de aparecer.

#### Scenario: Visitante que usaba Tu canasta
- **GIVEN** el navegador tiene una canasta guardada con 12 categorías
- **WHEN** el usuario abre Mi compra
- **THEN** ve "Tenés una canasta guardada: elegí las marcas para pasarla a tu lista" con sus 12 categorías

### Requirement: Tu canasta lleva a Mi compra
La dirección `/canasta-personalizada` SHALL llevar a `/lista`, conservando la zona del link si la tiene.

#### Scenario: Link viejo
- **WHEN** el usuario abre `/canasta-personalizada?zona=AR-C:Palermo`
- **THEN** llega a `/lista?zona=AR-C:Palermo`

### Requirement: Lista de ejemplo en la primera visita
La app NO SHALL cargar la lista de ejemplo sola. Con la lista vacía, Mi compra y la portada SHALL ofrecer un botón "Ver un ejemplo". Al tocarlo SHALL cargar la lista de ejemplo, marcada como "Lista de ejemplo", con la comparación de dónde comprarla en la zona visible sin ningún toque más. Una lista recibida por link SHALL tener prioridad sobre el ejemplo.

#### Scenario: Primera visita
- **WHEN** alguien abre la app por primera vez
- **THEN** su lista está vacía y Mi compra ofrece "Ver un ejemplo"

#### Scenario: Ver el ejemplo
- **GIVEN** la zona es Palermo y la lista está vacía
- **WHEN** el usuario toca "Ver un ejemplo"
- **THEN** ve la lista de ejemplo marcada como tal y cuánto sale en cada cadena de su zona

#### Scenario: No vuelve si se borró
- **WHEN** el usuario borró el ejemplo y vuelve a entrar con la lista vacía
- **THEN** ve "Ver un ejemplo" y el armado rápido, sin lista de ejemplo cargada

### Requirement: Qué tiene el ejemplo
El ejemplo SHALL tener unos 12 básicos de al menos cinco grupos, tomados de los básicos que sirve la API. Si la API falla o devuelve menos de 8 de los elegidos, el botón SHALL decir que no se pudo armar el ejemplo, y Mi compra SHALL seguir con el armado rápido.

#### Scenario: Sin básicos
- **WHEN** el pedido de básicos falla al tocar "Ver un ejemplo"
- **THEN** la lista queda vacía, el usuario lee que no se pudo armar el ejemplo y Mi compra muestra el armado rápido

### Requirement: Borrar el ejemplo entero o por grupo
Mientras la lista sea de ejemplo, Mi compra SHALL ofrecer un botón "Borrar el ejemplo", que vacía la lista y recuerda que no hay que volver a cargarla, y un chip por cada grupo presente, que saca de la lista todos los productos de ese grupo.

#### Scenario: Sacar un grupo
- **WHEN** el usuario toca el chip "Limpieza"
- **THEN** salen de la lista todos los productos de Limpieza y la comparación se recalcula con el resto

### Requirement: El ejemplo pasa a ser tuyo al tocarlo
Con la lista de ejemplo, sumar un producto propio SHALL reemplazar el ejemplo: la lista queda solo con ese producto, sin la marca ni el cartel. Durante unos segundos SHALL ofrecer "Deshacer", que vuelve a dejar el ejemplo con el producto sumado. Quitar un producto suelto o cambiar una cantidad SHALL quitar la marca y dejar la lista como propia, con lo que tenía. Sacar un grupo con su chip no la convierte.

#### Scenario: Sumar un producto
- **GIVEN** la lista es de ejemplo, con 12 productos
- **WHEN** el usuario suma Yerba Playadito 1 kg desde Buscar
- **THEN** su lista tiene solo la yerba y deja de decir "Lista de ejemplo"

#### Scenario: Deshacer
- **GIVEN** el usuario acaba de sumar la yerba y el ejemplo se reemplazó
- **WHEN** toca "Deshacer"
- **THEN** la lista vuelve a tener los 12 productos del ejemplo más la yerba, como lista propia

#### Scenario: Cambiar una cantidad
- **WHEN** con la lista de ejemplo el usuario sube la leche a 3
- **THEN** la lista deja de decir "Lista de ejemplo" y conserva los 12 productos

### Requirement: Sumar un producto escaneando su código
Mi compra y Buscar SHALL tener un botón "Escanear" que abre la cámara y lee el código de barras de un producto. Con un código conocido, SHALL mostrar el producto con su precio y "+ Lista". Con un código desconocido, SHALL decir que ese producto no está en los precios de SEPA y ofrecer buscarlo por nombre. Sin permiso de cámara o sin cámara, SHALL decirlo y ofrecer escribir el código. Leer el código NO SHALL consultar BigQuery.

#### Scenario: Escanear una yerba
- **WHEN** el usuario escanea el código de barras de un paquete de Yerba Playadito 1 kg
- **THEN** ve el producto con su precio en las cadenas de su zona y puede sumarlo con "+ Lista"

#### Scenario: Código que no está
- **WHEN** el usuario escanea un código que no está en los precios de SEPA
- **THEN** lee que ese producto no figura y puede buscarlo por nombre

#### Scenario: Sin permiso de cámara
- **WHEN** el usuario no da permiso para la cámara
- **THEN** lee que sin cámara puede escribir el código, y tiene el campo para hacerlo

### Requirement: Armar la lista con lo que comprás
Cuando Mis gastos tiene una compra habitual (la misma regla que Mis gastos: productos vinculados en al menos dos tickets de los últimos 90 días, con su cantidad típica), Mi compra SHALL ofrecer "Armarla con lo que comprás". Esa opción SHALL sumar a la lista los productos de la compra habitual con su cantidad típica. Los productos que ya están en la lista no se repiten. Sin compra habitual, la opción NO SHALL mostrarse.

#### Scenario: Productos que se repiten
- **GIVEN** la compra habitual tiene la yerba con cantidad típica 1 y la leche con 3
- **WHEN** el usuario toca "Armarla con lo que comprás"
- **THEN** la lista suma la yerba con 1 y la leche con 3

#### Scenario: Sin compra habitual
- **GIVEN** el usuario solo anotó montos a mano
- **WHEN** abre Mi compra
- **THEN** no ve la opción "Armarla con lo que comprás"

### Requirement: La zona guardada no parpadea
Con una zona guardada en el teléfono, Mi compra NO SHALL mostrar en ningún momento el pedido de elegir zona. Mientras llegan los precios de la zona, SHALL mostrar un aviso de carga.

#### Scenario: Entrar con zona guardada
- **GIVEN** el usuario eligió Palermo en una visita anterior
- **WHEN** abre `/lista` sin la zona en la dirección
- **THEN** no ve "Elegí tu zona arriba" mientras carga, y después ve la comparación de Palermo

### Requirement: Sin zona, Mi compra no nombra una cadena ganadora
Sin zona elegida, la cifra de arriba de Mi compra SHALL NOT nombrar la cadena más barata del país. En su lugar SHALL invitar a elegir la zona (ubicación del teléfono o barrio o localidad), con el total de productos de la lista. El total de la lista en cada cadena del país SHALL seguir disponible plegado en "Todas las cadenas". Vale igual para la lista propia y para la lista de ejemplo.

#### Scenario: Ejemplo sin zona
- **GIVEN** el usuario no eligió zona y tocó "Ver un ejemplo"
- **WHEN** abre Mi compra
- **THEN** arriba lee que eligiendo su zona le dice en qué súper cerca le conviene, sin el nombre de Maxi ni de otra cadena, y puede desplegar "Todas las cadenas" para ver los totales del país

#### Scenario: Después de elegir la zona
- **GIVEN** el usuario está en Mi compra sin zona
- **WHEN** elige Palermo
- **THEN** ve arriba la cifra de la cadena más barata cerca de Palermo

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
Mi compra SHALL mostrar arriba de todo una caja "¿Qué te falta comprar?" con un botón para dictar y un campo para escribir o pegar. El dictado SHALL usar el reconocimiento de voz del navegador (`SpeechRecognition` o `webkitSpeechRecognition`) en `es-AR`, SHALL empezar solo cuando la persona toca el botón y SHALL mostrar lo que va entendiendo mientras habla. Tocar de nuevo el botón, o que el navegador termine de escuchar, SHALL anotar lo dicho. Con productos en la lista, la caja SHALL quedar compacta, con "Dictar más" y el campo.

El dictado no SHALL usar ningún servicio pago ni mandar audio a la API de Changuito: la API recibe solo el texto.

#### Scenario: Dictar en un teléfono que puede
- **GIVEN** el navegador tiene `webkitSpeechRecognition`
- **WHEN** el usuario toca el micrófono y dice "dos leches, fideos y yerba"
- **THEN** ve el texto mientras habla y, al terminar, se anotan 3 cosas

#### Scenario: Escribir igual
- **WHEN** el usuario escribe "leche, fideos" en el campo y toca "Sumar"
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
Cada ítem de la lista SHALL tener "Cambiar", que abre una hoja con:
- hasta 8 marcas comunes de la misma categoría, cada una con el precio más bajo entre los súper de la zona y en cuántos de ellos está;
- un orden "Más comunes" o "Más baratos";
- un buscador para otra marca u otro tipo.

Elegir una opción SHALL reemplazar el producto en el mismo lugar de la lista, con la misma cantidad y lo mismo pedido. Una opción que vende una sola cadena de la zona SHALL decirlo ("Solo en Día"). Sin zona, el precio SHALL ser el más bajo del país y decirlo. Si el ítem no tiene categoría, la hoja SHALL abrir con el buscador, completado con lo pedido o con el nombre del producto. Las opciones SHALL salir de una sola cotización sobre el índice en memoria, sin consultar la base.

#### Scenario: Cambiar los fideos por los más baratos
- **GIVEN** la lista tiene "Fideos: Lucchetti spaghetti 500 g", cantidad 2
- **WHEN** el usuario toca "Cambiar", elige "Más baratos" y toca la primera opción
- **THEN** el ítem pasa a ese producto, con cantidad 2, sigue diciendo "Fideos" y el total por súper se recalcula

#### Scenario: Una opción de una sola cadena
- **GIVEN** la marca propia de Día solo tiene precio en Día entre los súper de la zona
- **WHEN** el usuario abre "Cambiar"
- **THEN** esa opción dice "Solo en Día"

### Requirement: Tachar lo que ya está en el changuito
En `/lista`, cada producto SHALL poder tacharse y destacharse con un toque, con un control de al menos 24 px. Un producto tachado SHALL verse tachado y atenuado, en el mismo lugar, con su nombre todavía legible. Tachar no SHALL sacarlo de la lista ni cambiar los totales de Mi compra. Esto SHALL andar con cuenta o sin ella.

#### Scenario: Tachar la leche
- **GIVEN** la lista tiene Leche y Pan
- **WHEN** el usuario toca el control de Leche
- **THEN** Leche se ve tachada, sigue en la lista y el total de Mi compra no cambia

#### Scenario: Destachar
- **GIVEN** Leche está tachada
- **WHEN** el usuario vuelve a tocar su control
- **THEN** Leche se ve como antes

#### Scenario: Lector de pantalla
- **WHEN** un lector de pantalla llega al control de Leche
- **THEN** anuncia una casilla "Leche, en el changuito" marcada o sin marcar

### Requirement: Terminé la compra
Con al menos un producto tachado, `/lista` SHALL ofrecer "Terminé la compra", que saca de la lista todos los tachados y deja los demás. Durante unos segundos SHALL poder deshacerse.

#### Scenario: Terminar la compra
- **GIVEN** la lista tiene 6 productos y 4 están tachados
- **WHEN** el usuario toca "Terminé la compra"
- **THEN** la lista queda con los 2 que no estaban tachados y se ofrece "Deshacer"

#### Scenario: Sin tachados
- **GIVEN** ningún producto está tachado
- **WHEN** el usuario abre `/lista`
- **THEN** no ve "Terminé la compra"

### Requirement: Vaciar se puede deshacer
Al tocar "vaciar", `/lista` SHALL ofrecer "Deshacer" durante unos segundos, el
mismo que "Terminé la compra". Borrar la compra de ejemplo no SHALL ofrecerlo.

#### Scenario: Vaciar sin querer
- **GIVEN** la lista del hogar tiene Leche tachada y Pan
- **WHEN** el usuario toca "vaciar" y después "Deshacer"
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
