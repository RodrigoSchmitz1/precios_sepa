# carrito-del-super Specification

## Purpose
Llevar la compra de Mi compra al sitio del súper elegido sin volver a buscar cada producto: con el carrito cargado de un toque donde el súper lo permite, y con una lista de productos para ir agregando donde no. La compra y el pago siguen siendo del súper.

## Requirements

### Requirement: Llevar la compra al súper desde Mi compra
Con zona y una cifra en Mi compra, debajo de la cifra SHALL haber un bloque "Llevá tu compra a {súper}" para la cadena de la cifra, si es una de las que tienen tienda online soportada (Carrefour, Market, Express, Día, Jumbo, Disco, Vea, Coto). SHALL dejar elegir otra cadena soportada de la zona. SHALL aclarar que el precio online puede no ser el de la sucursal. Sin zona, o si ninguna cadena de la zona está soportada, el bloque SHALL NOT aparecer.

#### Scenario: La compra conviene en Día
- **GIVEN** la zona es Palermo y la cifra de Mi compra es "$ 54.984 en Día"
- **WHEN** el usuario mira debajo de la cifra
- **THEN** ve "Llevá tu compra a Día" con el botón "Cargar en el carrito de Día" y la aclaración del precio online

#### Scenario: Una cadena sin tienda soportada
- **GIVEN** la cifra es de Maxi y en la zona también están Día y Coto
- **WHEN** el usuario mira el bloque
- **THEN** puede elegir Día o Coto para llevar su compra

### Requirement: Carrito cargado de un toque en Carrefour y Día
Para Carrefour (Hiper, Market, Express) y Día, el botón SHALL abrir el sitio del súper con los productos de la lista que el súper tiene online ya cargados en su carrito, en una pestaña nueva. Los productos que el súper no tiene online SHALL nombrarse antes del botón. El carrito SHALL quedar con las mismas cantidades que Mi compra.

#### Scenario: Cargar la compra en Día
- **GIVEN** la lista tiene arroz (2), yerba (1) y aceite (1), y Día los tiene online
- **WHEN** el usuario toca "Cargar en el carrito de Día"
- **THEN** se abre Día Online con los tres productos en el carrito, con esas cantidades

#### Scenario: Un producto que no está online
- **GIVEN** la lista tiene un fiambre que se pesa y Día no lo tiene en su catálogo online
- **WHEN** el usuario ve el bloque
- **THEN** lee que ese producto no está en Día Online y el botón carga los demás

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

### Requirement: Lista para armar el carrito en Jumbo, Disco, Vea y Coto
Para Jumbo, Disco, Vea y Coto, el bloque SHALL listar cada producto con un botón que abre ese producto en el sitio del súper, buscado por su código de barras, en una pestaña nueva, y con la cantidad a agregar. Cada producto SHALL poder marcarse como agregado. La marca SHALL guardarse en el teléfono para esa lista y esa cadena, y SHALL borrarse si la lista cambia.

#### Scenario: Armar la compra en Coto
- **GIVEN** la lista tiene 12 productos y la cadena elegida es Coto
- **WHEN** el usuario toca el botón del arroz
- **THEN** se abre Coto con ese arroz buscado por su código de barras, y al volver puede marcarlo como agregado

#### Scenario: Volver más tarde
- **GIVEN** el usuario marcó 5 de 12 productos en Jumbo
- **WHEN** vuelve a Mi compra sin cambiar la lista
- **THEN** sigue viendo esos 5 marcados

### Requirement: El carrito no guarda la lista ni consulta BigQuery
`POST /api/carrito` SHALL recibir la cadena y los productos en el cuerpo y devolver el link o los links. La API SHALL NOT guardar la lista ni consultarla en BigQuery. Para Carrefour y Día, el código interno de cada producto SHALL buscarse en el catálogo público del súper por código de barras, aceptando solo el producto cuyo código coincide exacto, con caché por producto. Una cadena no soportada SHALL responder 422.

#### Scenario: Dos listas con el mismo producto
- **WHEN** dos usuarios llevan a Día listas con la misma yerba
- **THEN** la API busca la yerba en el catálogo de Día una sola vez

#### Scenario: Una cadena sin tienda soportada
- **WHEN** alguien pide el carrito de Maxi
- **THEN** recibe 422
