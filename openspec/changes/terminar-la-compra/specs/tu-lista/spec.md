# Spec Delta

## ADDED Requirements

### Requirement: Terminar la compra
Con productos, Mi compra SHALL tener abajo un solo botón, "Terminar la compra", que abre "¿Cómo la terminás?" con hasta tres salidas: "La retiro", "Me la traen" y "Voy yo". Cada una SHALL mostrar el súper que conviene para esa salida, el total con el retiro o el envío incluido y lo que ese súper no tiene. Una salida sin ningún súper en la zona SHALL NOT mostrarse. "Voy yo" SHALL estar siempre.

#### Scenario: Las tres salidas
- **GIVEN** la lista sale $ 53.498 en Maxi, $ 61.211 en Carrefour Market con $ 3.990 de envío, y $ 53.097 en Día, sin 2 productos y con $ 799 de retiro
- **WHEN** la persona toca "Terminar la compra"
- **THEN** ve "La retiro" $ 53.896 en Día con los 2 que faltan, "Me la traen" $ 65.201 de Carrefour Market y "Voy yo" $ 53.498 a Maxi

#### Scenario: Nadie retira cerca
- **GIVEN** ningún súper de la zona confirma el retiro
- **WHEN** la persona toca "Terminar la compra"
- **THEN** ve "Me la traen" y "Voy yo"

#### Scenario: Sin conexión
- **GIVEN** no hay conexión
- **WHEN** la persona toca "Terminar la compra"
- **THEN** puede elegir "Voy yo", y lee que para pedirla hace falta internet

### Requirement: Qué súper conviene para cada salida
En "La retiro" y "Me la traen" SHALL ofrecerse solo súper con carrito de la zona, ordenados con la regla de "Dónde conviene la compra", sumando el retiro o el envío al costo. La persona SHALL poder elegir otro, viendo el total de cada uno. El súper elegido antes en Mi compra SHALL venir elegido si sirve para esa salida.

#### Scenario: El envío cambia el orden
- **GIVEN** dos súper tienen todo; uno sale $ 500 menos, pero su envío cuesta $ 1.000 más
- **WHEN** la persona abre "Me la traen"
- **THEN** ve primero el otro

#### Scenario: Elegir otro súper
- **GIVEN** "Me la traen" muestra Carrefour Market
- **WHEN** la persona toca Día
- **THEN** ve el total de Día con su envío y los productos que Día no tiene

### Requirement: Repetir la última compra
Con la lista vacía, Mi compra SHALL ofrecer "Repetir la última compra" si hay una compra terminada desde la app con al menos 2 productos, aunque no se haya guardado en Gastos, o un ticket con al menos 5 reconocidos. SHALL decir cuántos productos son. SHALL sumar esos productos con sus cantidades y poder deshacerse. En un hogar SHALL ser la última de cualquiera de la casa.

#### Scenario: Repetir
- **GIVEN** la lista está vacía y la última compra tuvo 12 productos
- **WHEN** la persona toca "Repetir la última compra"
- **THEN** la lista tiene esos 12 productos y puede deshacerlo

#### Scenario: Sin compras guardadas
- **GIVEN** nunca guardó una compra con productos
- **WHEN** abre Mi compra vacía
- **THEN** no ve "Repetir la última compra"

### Requirement: Bajá el total
Cuando cambiar productos por otros parecidos baja el total en el súper donde se compra, Mi compra SHALL decir cuánto y en cuántos productos. Al tocarlo SHALL mostrar cada cambio, con la foto de los dos y cuánto menos sale, todos marcados. Aceptar SHALL cambiar solo los marcados, con la misma cantidad y en el mismo lugar, y poder deshacerse. SHALL NOT cambiar nada sin que la persona lo acepte.

#### Scenario: Aceptar una parte
- **GIVEN** hay 3 cambios por $ 2.400
- **WHEN** la persona destilda el aceite, de $ 300, y acepta
- **THEN** cambian 2 productos, el total baja $ 2.100 y puede deshacerlo

#### Scenario: Lo destildado no insiste
- **GIVEN** la persona destildó el aceite y aceptó los otros
- **WHEN** vuelve a Mi compra antes de terminarla
- **THEN** no se le vuelve a ofrecer cambiar el aceite

#### Scenario: Nada para bajar
- **GIVEN** ningún parecido sale menos en ese súper
- **WHEN** abre Mi compra
- **THEN** no ve "Bajá el total"

### Requirement: Qué producto es parecido
Un parecido SHALL ser de la misma categoría, con la misma unidad y un tamaño que no difiera más de 10 %, y SHALL NOT cambiar lo que el producto es: descremada, integral, sin azúcar, sin TACC, el sabor o la forma. SHALL tener precio en el súper donde se compra y salir al menos $ 200 y 5 % menos. SHALL mostrarse hasta 5 cambios. Buscar parecidos SHALL NOT consultar BigQuery.

#### Scenario: Sin TACC
- **GIVEN** la lista tiene fideos sin TACC y hay otros más baratos que no lo son
- **WHEN** se buscan cambios
- **THEN** esos fideos no se ofrecen

#### Scenario: Otro tamaño
- **GIVEN** la yerba de la lista es de 1 kg y otra de 500 g sale menos
- **WHEN** se buscan cambios
- **THEN** la de 500 g no se ofrece

## MODIFIED Requirements

### Requirement: Lo demás de Mi compra va plegado
Con productos, Mi compra SHALL mostrar de arriba a abajo: la respuesta, el changuito, la compra en curso si hay, el campo, "Bajá el total", "Te estará faltando" y la lista, con "Terminar la compra" fijo abajo. Los otros súper con su promo bancaria, el día que más conviene con tus tarjetas, la compra en dos y los mayoristas SHALL ir en "¿Dónde la comprás?". Sin productos SHALL mostrar el changuito vacío, "¿Qué falta en casa?", el campo, lo que falta y "Repetir la última compra".

#### Scenario: Lo demás plegado
- **WHEN** el usuario abre `/lista` con productos
- **THEN** ve la respuesta y su lista, y los otros súper aparecen al tocar la respuesta

#### Scenario: Lista vacía
- **GIVEN** la lista no tiene productos
- **WHEN** el usuario abre `/lista`
- **THEN** lee "¿Qué falta en casa?" y puede buscar, dictar, escanear, repetir la última compra o sumar algo de lo que le estará faltando

#### Scenario: El día que conviene
- **GIVEN** el usuario tiene Mercado Pago marcado y en Carrefour hay 15 % los jueves
- **WHEN** ve Carrefour en "¿Dónde la comprás?"
- **THEN** lee que los jueves con Mercado Pago le sale menos y cuánto

### Requirement: Armar la lista con lo que comprás
Mi compra SHALL mostrar "Te estará faltando": los productos de la compra habitual que no están en la lista y de los que pasó al menos el 80 % del tiempo usual entre compras. Cada uno SHALL decir hace cuánto se compró y sumarse solo o todos juntos, con "Deshacer". En un hogar SHALL contar las compras de toda la casa. Si no falta ninguno SHALL mostrar "Lo que ya compraste", desde la primera compra. Sin compras SHALL NOT ofrecer productos.

#### Scenario: Productos que se repiten
- **GIVEN** la yerba se compra cada 4 semanas, con cantidad típica 1, y la leche cada semana, con 3; pasaron 4 semanas de la yerba y 1 de la leche
- **WHEN** el usuario toca "Sumar los 2"
- **THEN** la lista suma la yerba con 1 y la leche con 3

#### Scenario: Sin compra habitual
- **GIVEN** el usuario solo anotó montos a mano
- **WHEN** abre Mi compra
- **THEN** no ve productos sugeridos

#### Scenario: Una sola compra
- **GIVEN** una compra guardada con productos reconocidos
- **WHEN** abre Mi compra
- **THEN** ve "Lo que ya compraste" con esos productos

#### Scenario: Ya está todo
- **GIVEN** todo lo que toca comprar está en la lista
- **WHEN** abre Mi compra
- **THEN** no ve la sección

#### Scenario: Recién comprado
- **GIVEN** la yerba se compra cada 4 semanas y otra persona de la casa la compró ayer
- **WHEN** el usuario abre Mi compra
- **THEN** la yerba no está en "Te estará faltando"

### Requirement: Dictar o escribir lo que falta
Mi compra SHALL poder dictarse con el botón central de la barra. Dictar SHALL usar el reconocimiento de voz del navegador (`SpeechRecognition` o `webkitSpeechRecognition`) en `es-AR`, SHALL empezar solo cuando la persona toca el botón y SHALL mostrar en grande lo que va entendiendo. Tocar de nuevo, o que el navegador termine de escuchar, SHALL anotar lo dicho. NO SHALL usar un servicio pago ni mandar audio a la API de Changuito: recibe solo el texto.

#### Scenario: Dictar en un teléfono que puede
- **GIVEN** el navegador tiene `webkitSpeechRecognition`
- **WHEN** el usuario toca "Dictar" y dice "dos leches, fideos y yerba"
- **THEN** ve el texto mientras habla y, al terminar, los 3 productos caen en el changuito

#### Scenario: Escribir igual
- **WHEN** el usuario escribe "leche, fideos" en el campo y elige anotarlos
- **THEN** se anotan 2 cosas, igual que dictando

### Requirement: Estoy en el súper
"Voy yo" SHALL abrir el modo para comprar en persona, sin la barra de abajo: el changuito vacío, cuánto llevás y la lista por góndola, con lo de heladera al final. Con la compra en dos, SHALL agruparse por súper. El renglón entero SHALL tachar, con al menos 64 px de alto. "Atrás" SHALL volver a la lista sin perder lo tachado; con algo tachado, el botón de abajo SHALL decir "Seguir en el súper".

#### Scenario: Entrar y tachar
- **WHEN** la persona elige "Voy yo" y tacha la yerba de $ 4.800
- **THEN** la yerba cae en el changuito y dice que lleva $ 4.800

#### Scenario: Volver más tarde
- **GIVEN** la persona tachó 3 productos y cerró la app
- **WHEN** abre Mi compra
- **THEN** ve "Seguir en el súper", y al entrar los 3 siguen tachados y en el changuito

#### Scenario: Un producto que ese súper no tiene
- **GIVEN** la persona compra en Maxi y Maxi no tiene azúcar
- **WHEN** llega al azúcar
- **THEN** lee que no está ahí, y puede tacharlo igual sin que sume
