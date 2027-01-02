# carrito-del-super Specification

## Purpose
Llevar la compra de Mi compra a Carrefour, Día, ChangoMás, Comodín o Toledo con el carrito ya cargado de un toque, con las mismas cantidades, sin volver a buscar cada producto. Solo se ofrecen los súper donde el carrito se puede armar desde afuera; la compra y el pago siguen siendo del súper.

## Requirements

### Requirement: Llevar la compra al súper desde Mi compra
Con zona y productos, "¿Dónde la comprás?" SHALL tener un bloque "Llevá tu compra a {súper}" solo para los súper con carrito (Carrefour, Día, ChangoMás, Comodín y Toledo), si alguno está en la zona. SHALL arrancar en el súper elegido si es una de esas; si no, en la más barata de ellas y mostrar su total. SHALL dejar elegir otra de la zona. SHALL aclarar que el precio online puede no ser el de la sucursal. Sin zona, o sin ninguno de esos súper en la zona, SHALL NOT aparecer.

#### Scenario: La compra conviene en Día
- **GIVEN** la zona es Palermo y la cifra de Mi compra es "$ 54.984 en Día"
- **WHEN** el usuario abre "¿Dónde la comprás?"
- **THEN** ve "Llevá tu compra a Día" con el botón "Cargar en el carrito de Día" y la aclaración del precio online

#### Scenario: Una cadena sin tienda soportada
- **GIVEN** la cifra es de Coto y en la zona también están Día ($ 56.100) y Market ($ 57.300)
- **WHEN** el usuario abre "¿Dónde la comprás?"
- **THEN** ve "Llevá tu compra a Día" con "Tu compra en Día: $ 56.100", y puede elegir Carrefour

#### Scenario: Una zona sin Carrefour ni Día
- **GIVEN** en la zona solo hay Jumbo y Coto
- **WHEN** el usuario abre "¿Dónde la comprás?"
- **THEN** no ve el bloque

#### Scenario: La compra conviene en ChangoMás
- **GIVEN** la cifra es "$ 52.000 en HiperChangomas"
- **WHEN** el usuario abre "¿Dónde la comprás?"
- **THEN** ve "Llevá tu compra a ChangoMás" con el botón "Cargar en el carrito de ChangoMás"

### Requirement: Carrito cargado de un toque
Para Carrefour (Hiper, Market, Express), Día, ChangoMás, Comodín y Toledo, el botón SHALL abrir el sitio del súper con los productos de la lista que el súper tiene online ya cargados en su carrito, en una pestaña nueva. En Día SHALL abrir la portada con el carrito cargado, sin pasar por la página de pago. Los productos que el súper no tiene online SHALL nombrarse antes del botón. El carrito SHALL quedar con las mismas cantidades que Mi compra.

#### Scenario: Cargar la compra en Día
- **GIVEN** la lista tiene arroz (2), yerba (1) y aceite (1), y Día los tiene online
- **WHEN** el usuario toca "Cargar en el carrito de Día"
- **THEN** se abre la portada de Día Online con los tres productos en el carrito, con esas cantidades y sin el cartel de "sesión expirada"

#### Scenario: Un producto que no está online
- **GIVEN** la lista tiene un fiambre que se pesa y Día no lo tiene en su catálogo online
- **WHEN** el usuario ve el bloque
- **THEN** lee que ese producto no está en Día Online y el botón carga los demás

#### Scenario: Cargar la compra en Comodín
- **GIVEN** la lista tiene arroz (3), yerba (1) y aceite (2), y Comodín los tiene online
- **WHEN** el usuario toca "Cargar en el carrito de Comodín"
- **THEN** se abre Comodín en casa con los tres productos en el carrito, con esas cantidades

### Requirement: En Carrefour, las cantidades exactas con un solo toque
En Carrefour, el carrito SHALL quedar con las mismas cantidades que Mi compra aunque sean distintas entre sí, con un solo botón. La persona SHALL NOT tener que corregir cantidades ni tocar más de un botón.

#### Scenario: Cantidades distintas en Carrefour
- **GIVEN** la lista tiene 9 productos de a 1 y un arroz de a 3
- **WHEN** el usuario ve el bloque de Carrefour
- **THEN** ve un solo botón, y al tocarlo el carrito de Carrefour tiene los 10 productos con esas cantidades

#### Scenario: Todos de a uno en Carrefour
- **GIVEN** todos los productos de la lista están de a 1
- **WHEN** el usuario ve el bloque de Carrefour
- **THEN** ve un solo botón que carga todo

### Requirement: El carrito no guarda la lista ni consulta BigQuery
`POST /api/carrito` SHALL recibir la cadena y los productos en el cuerpo y devolver el link. La API SHALL NOT guardar la lista ni consultarla en BigQuery. El código interno de cada producto SHALL buscarse en el catálogo público del súper por código de barras, aceptando solo el producto cuyo código coincide exacto, con caché por producto. Una cadena que no sea un súper con carrito (Carrefour, Market, Express, Día, las tres de ChangoMás, Comodín, Maxi Comodín o Toledo) SHALL responder 422.

#### Scenario: Dos listas con el mismo producto
- **WHEN** dos usuarios llevan a Día listas con la misma yerba
- **THEN** la API busca la yerba en el catálogo de Día una sola vez

#### Scenario: Una cadena sin tienda soportada
- **WHEN** alguien pide el carrito de Coto o de Maxi
- **THEN** recibe 422

### Requirement: Recordar la compra que se llevó al súper
Al tocar "Cargar en el carrito de {súper}", el teléfono SHALL guardar una compra pendiente con el súper, cada producto que se llevó (código, nombre, cantidad y precio en esa cadena) y el total estimado. Una sola compra pendiente SHALL existir a la vez: llevar otra SHALL reemplazarla. La compra pendiente SHALL NOT salir del teléfono.

#### Scenario: Llevar la compra a Día
- **GIVEN** la lista tiene 12 productos y la cifra es "$ 54.984 en Día"
- **WHEN** el usuario toca "Cargar en el carrito de Día"
- **THEN** el teléfono guarda una compra pendiente en Día con los productos que Día tiene online y el total estimado

#### Scenario: Llevar otra compra
- **GIVEN** hay una compra pendiente en Día
- **WHEN** el usuario lleva su compra a Carrefour
- **THEN** la compra pendiente pasa a ser la de Carrefour

### Requirement: Códigos con ceros de relleno en el carrito
Al buscar un producto en el catálogo del súper, el carrito SHALL tratar como iguales un código y el mismo código con ceros adelante, y SHALL seguir rechazando cualquier otra diferencia.

#### Scenario: Un alfajor con código de 8 dígitos
- **GIVEN** Mi compra tiene el alfajor de código 0000077903792 y el súper lo publica como 77903792
- **WHEN** la persona arma el carrito
- **THEN** el alfajor está en el carrito

#### Scenario: Un código distinto
- **GIVEN** el catálogo responde con un producto de código 77903785
- **WHEN** se busca el 0000077903792
- **THEN** ese producto no se agrega
