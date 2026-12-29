# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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

### Requirement: Dictar o escribir lo que falta
Mi compra SHALL tener, en el campo de buscar, un botón para dictar. Dictar SHALL usar el reconocimiento de voz del navegador (`SpeechRecognition` o `webkitSpeechRecognition`) en `es-AR`, SHALL empezar solo cuando la persona toca el botón y SHALL mostrar en grande lo que va entendiendo. Tocar de nuevo, o que el navegador termine de escuchar, SHALL anotar lo dicho. NO SHALL usar un servicio pago ni mandar audio a la API de Changuito: recibe solo el texto.

#### Scenario: Dictar en un teléfono que puede
- **GIVEN** el navegador tiene `webkitSpeechRecognition`
- **WHEN** el usuario toca el micrófono y dice "dos leches, fideos y yerba"
- **THEN** ve el texto mientras habla y, al terminar, los 3 productos caen en el changuito

#### Scenario: Escribir igual
- **WHEN** el usuario escribe "leche, fideos" en el campo y elige anotarlos
- **THEN** se anotan 2 cosas, igual que dictando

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

## REMOVED Requirements

### Requirement: Armar la lista con productos básicos
**Reason**: 40 botones empujaban la lista fuera de la pantalla; "Lo de siempre" y la búsqueda hacen lo mismo con menos.
**Migration**: sin compra habitual se ven 12 productos comunes.

### Requirement: Con productos, los básicos quedan plegados
**Reason**: ya no está el armado con básicos.
**Migration**: ninguna.

### Requirement: Armar la compra describiendo el hogar
**Reason**: es un camino largo que duplica a dictar, y depende de una IA con límite de pedidos.
**Migration**: dictar o pegar la lista.

### Requirement: Empezar desde la canasta básica
**Reason**: arma la compra de una estadística, no la de la persona.
**Migration**: "Lo que más se lleva".

### Requirement: Una canasta guardada pasa a la lista
**Reason**: la canasta se retiró el 08-10-2026 y el camino para pasarla se va con el armado por categorías.
**Migration**: la canasta vieja del teléfono se borra sin aviso.

### Requirement: Dónde comprarla cerca
**Reason**: repetía la respuesta de arriba con otra cuenta, y el mapa sugería un precio por sucursal que el dato no tiene.
**Migration**: "¿Dónde la comprás?", en un súper o en dos.

### Requirement: Lista de ejemplo en la primera visita
**Reason**: la pantalla vacía ya muestra qué hacer, y el ejemplo obligaba a borrarlo.
**Migration**: "Lo que más se lleva" se suma con un toque.

### Requirement: Qué tiene el ejemplo
**Reason**: ya no hay compra de ejemplo.
**Migration**: una lista de ejemplo guardada en el teléfono se descarta al abrir.

### Requirement: Borrar el ejemplo entero o por grupo
**Reason**: ya no hay compra de ejemplo.
**Migration**: ninguna.

### Requirement: El ejemplo pasa a ser tuyo al tocarlo
**Reason**: ya no hay compra de ejemplo.
**Migration**: ninguna.
