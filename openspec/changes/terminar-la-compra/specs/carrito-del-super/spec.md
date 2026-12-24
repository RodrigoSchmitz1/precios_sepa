# Spec Delta

## ADDED Requirements

### Requirement: Retiro y envío con su costo
Para cada súper con carrito, la app SHALL averiguar si ofrece retiro a no más de 10 km y envío a la zona para esos productos, y cuánto cuesta cada uno. SHALL ofrecer retiro solo si el súper lo confirma para la compra, y decir en qué sucursal. El costo SHALL mostrarse aparte de la compra. Si el súper no informa el envío, SHALL mostrar el total sin él y decir que lo informa el súper. SHALL NOT inventar un costo.

#### Scenario: Retirar en Día
- **GIVEN** Día confirma el retiro a 200 m por $ 799 y la compra sale $ 53.097
- **WHEN** la persona abre "La retiro"
- **THEN** ve $ 53.896, con la compra y el retiro por separado y la sucursal

#### Scenario: Puntos publicados sin retiro
- **GIVEN** Carrefour publica un punto cerca, pero no confirma el retiro de esos productos
- **WHEN** la persona abre "La retiro"
- **THEN** no ve Carrefour

#### Scenario: Envío sin precio
- **GIVEN** Toledo no informa cuánto cuesta el envío
- **WHEN** la persona lo ve en "Me la traen"
- **THEN** lee el total de la compra y que el envío lo informa Toledo

### Requirement: Decir qué falta hacer en el súper
Antes de abrir el súper, la app SHALL decir que se abre con todo cargado y qué queda por hacer ahí: elegir retiro si corresponde, el horario y pagar. Changuito SHALL NOT cobrar ni pedir datos de pago. Para retirar, SHALL aconsejar tener a mano el comprobante.

#### Scenario: Antes de pagar un retiro
- **WHEN** la persona ve "La retirás en Día"
- **THEN** lee que ahí elige "Retiro", el horario y paga

## MODIFIED Requirements

### Requirement: Llevar la compra al súper desde Mi compra
Con zona y productos, "La retiro" y "Me la traen" SHALL llevar la compra solo a los súper con carrito (Carrefour, Día, ChangoMás, Comodín y Toledo) de la zona, con el botón "Pagar en {súper}". SHALL dejar elegir otro de la zona. SHALL aclarar que el precio online puede no ser el de la sucursal. Sin zona, o sin ninguno de esos súper en la zona, SHALL NOT aparecer ninguna de las dos.

#### Scenario: La compra conviene en Día
- **GIVEN** la zona es Palermo, Día es el que conviene con envío y sale $ 54.984 más $ 4.999
- **WHEN** el usuario toca "Terminar la compra" y "Me la traen"
- **THEN** ve $ 59.983, el botón "Pagar en Día" y la aclaración del precio online

#### Scenario: Una cadena sin tienda soportada
- **GIVEN** la cifra es de Coto y en la zona también están Día y Market
- **WHEN** el usuario abre "Me la traen"
- **THEN** ve la más barata entre Día y Market con envío, puede elegir la otra y no ve Coto

#### Scenario: Una zona sin Carrefour ni Día
- **GIVEN** en la zona solo hay Jumbo y Coto
- **WHEN** el usuario toca "Terminar la compra"
- **THEN** ve solo "Voy yo"

#### Scenario: La compra conviene en ChangoMás
- **GIVEN** HiperChangomas es la que conviene con envío
- **WHEN** el usuario abre "Me la traen"
- **THEN** ve "Pagar en ChangoMás"

### Requirement: Carrito cargado de un toque
Para Carrefour (Hiper, Market, Express), Día, ChangoMás, Comodín y Toledo, "Pagar en {súper}" SHALL abrir el sitio del súper con los productos que tiene online ya cargados en su carrito, en una pestaña nueva. En Día SHALL abrir la portada con el carrito cargado, sin pasar por la página de pago. Los productos que el súper no tiene online SHALL nombrarse antes del botón. El carrito SHALL quedar con las mismas cantidades que Mi compra.

#### Scenario: Cargar la compra en Día
- **GIVEN** la lista tiene arroz (2), yerba (1) y aceite (1), y Día los tiene online
- **WHEN** el usuario toca "Pagar en Día"
- **THEN** se abre la portada de Día Online con los tres productos en el carrito, con esas cantidades y sin el cartel de "sesión expirada"

#### Scenario: Un producto que no está online
- **GIVEN** la lista tiene un fiambre que se pesa y Día no lo tiene en su catálogo online
- **WHEN** el usuario ve "Te la trae Día"
- **THEN** lee que Día no lo tiene y que queda en su lista, y el botón carga los demás

#### Scenario: Cargar la compra en Comodín
- **GIVEN** la lista tiene arroz (3), yerba (1) y aceite (2), y Comodín los tiene online
- **WHEN** el usuario toca "Pagar en Comodín"
- **THEN** se abre Comodín en casa con los tres productos en el carrito, con esas cantidades

### Requirement: El carrito no guarda la lista ni consulta BigQuery
`POST /api/carrito` SHALL recibir la cadena, los productos y, si hay, el punto de la zona elegida redondeado a cerca de 1 km, y devolver el link, el retiro y el envío. SHALL NOT guardar la lista ni consultar BigQuery. El código interno SHALL buscarse en el catálogo del súper por código de barras exacto, con caché por producto. Si retiro y envío no se pueden averiguar, el link SHALL devolverse igual. Una cadena sin carrito SHALL responder 422.

#### Scenario: Dos listas con el mismo producto
- **WHEN** dos usuarios llevan a Día listas con la misma yerba
- **THEN** la API busca la yerba en el catálogo de Día una sola vez

#### Scenario: Una cadena sin tienda soportada
- **WHEN** alguien pide el carrito de Coto o de Maxi
- **THEN** recibe 422

#### Scenario: El súper no contesta el envío
- **GIVEN** la consulta del envío falla o tarda más de 6 segundos
- **WHEN** alguien pide el carrito de Día
- **THEN** recibe el link, sin retiro ni envío

### Requirement: Recordar la compra que se llevó al súper
Al tocar "Pagar en {súper}", el teléfono SHALL guardar una compra pendiente con el súper, si se retira o se envía, cada producto que se llevó (código, nombre, cantidad y precio) y el total estimado. Una sola compra pendiente SHALL existir a la vez: llevar otra SHALL reemplazarla. Los productos y los montos de la compra pendiente SHALL NOT salir del teléfono.

#### Scenario: Llevar la compra a Día
- **GIVEN** la lista tiene 12 productos, Día tiene 10 y salen $ 53.097 más $ 799 de retiro
- **WHEN** el usuario toca "Pagar en Día"
- **THEN** el teléfono guarda una compra pendiente en Día, para retirar, con esos 10 productos y $ 53.896

#### Scenario: Llevar otra compra
- **GIVEN** hay una compra pendiente en Día
- **WHEN** el usuario lleva su compra a Carrefour
- **THEN** la compra pendiente pasa a ser la de Carrefour
