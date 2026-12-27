# Spec Delta

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Los formatos de una cadena con el mismo precio van en una fila
**Reason**: Ahora se juntan todas las cadenas que cobran exactamente lo mismo, no solo las de una empresa. Lo reemplaza "Las cadenas con el mismo precio van en una fila".
**Migration**: Ninguna. Las que cobran distinto siguen en filas separadas, incluida Maxi.

## ADDED Requirements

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
