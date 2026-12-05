## ADDED Requirements

### Requirement: Dictar o escribir lo que falta
Mi compra SHALL mostrar arriba de todo una caja "¿Qué te falta comprar?" con un botón para dictar y un campo para escribir o pegar. El dictado SHALL usar el reconocimiento de voz del navegador (`SpeechRecognition` o `webkitSpeechRecognition`) en `es-AR`, SHALL empezar solo cuando la persona toca el botón y SHALL mostrar lo que va entendiendo mientras habla. Tocar de nuevo el botón, o que el navegador termine de escuchar, SHALL anotar lo dicho. Con productos en la lista, la caja SHALL quedar compacta, con "Dictar más" y el campo.

El dictado no SHALL usar ningún servicio pago ni mandar audio a la API de Changuito: la API recibe solo el texto.

#### Scenario: Dictar en un teléfono que puede
- **GIVEN** el navegador tiene `webkitSpeechRecognition`
- **WHEN** el usuario toca el micrófono y dice "dos leches, fideos y yerba"
- **THEN** ve el texto mientras habla y, al terminar, se anotan 3 cosas

#### Scenario: Escribir igual
- **WHEN** el usuario escribe "leche, fideos" en el campo y toca "Anotar"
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

## MODIFIED Requirements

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
- pan lactal" en el campo y toca "Anotar"
- **THEN** se anotan 4 productos: leche con cantidad 2, la yerba de los básicos, huevos y pan lactal

#### Scenario: Una sola línea con comas
- **WHEN** el usuario pega "yerba, aceite, fideos" y toca "Anotar"
- **THEN** se anotan 3 productos

## REMOVED Requirements

### Requirement: Lo pegado se revisa antes de sumarlo
**Reason**: lo escrito, pegado o dictado se anota directo y se corrige en la lista ("Se anota directo" y "Cambiar un producto de la lista"). Así lo pidió Rodrigo: anotar rápido y corregir después.
**Migration**: "Deshacer" reemplaza al "Volver a pegar"; "Cambiar" en cada ítem reemplaza al selector de opciones de cada renglón.
