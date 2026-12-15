## ADDED Requirements

### Requirement: Ticket de otro comercio
La foto de un ticket SHALL servir para cualquier comercio, sin que el usuario elija antes el tipo. La API SHALL decir si es de un supermercado o de otro comercio. Para otro comercio SHALL devolver el tipo de comercio, el nombre, la fecha, el total y el comprobante si lo hay, sin líneas ni vínculo con SEPA. Un ticket de supermercado SHALL seguir como hasta ahora.

#### Scenario: Ticket de carnicería
- **GIVEN** la foto de un ticket de "Carnicería Don Pepe" del 12/12/2026 por $ 18.400 con 4 cortes
- **WHEN** el usuario la manda
- **THEN** la página muestra "Carnicería Don Pepe", $ 18.400, el 12/12/2026 y el rubro Carnicería, sin lista de productos

#### Scenario: Ticket de súper
- **GIVEN** la foto de un ticket de Coto
- **WHEN** el usuario la manda
- **THEN** ve la revisión de siempre, con las líneas y sus productos vinculados

### Requirement: Papel escrito a mano y comprobante de pago
El lector SHALL aceptar como gasto de otro comercio un papel escrito a mano con un total y la captura de un comprobante de pago (Mercado Pago, transferencia o QR). De una captura SHALL tomar a quién se le pagó como nombre del comercio, la fecha y el monto. La respuesta SHALL NOT incluir el nombre, el CVU, el CBU, el alias ni el número de cuenta de quien paga.

#### Scenario: Pago con QR en la verdulería
- **GIVEN** la captura de un pago de Mercado Pago por $ 9.300 a "Verdulería El Tano", con el nombre y el CVU de quien paga
- **WHEN** el usuario la manda
- **THEN** la página propone un gasto de $ 9.300 en "Verdulería El Tano", rubro Verdulería, y la respuesta de la API no trae el nombre ni el CVU de quien pagó

#### Scenario: Nota a mano
- **GIVEN** la foto de un papel que dice "papa 2 kg, tomate 1 kg — total 6.500"
- **WHEN** el usuario la manda
- **THEN** la página propone un gasto de $ 6.500 con la fecha de hoy y pide el nombre del comercio si no está escrito

### Requirement: Confirmar un gasto de otro comercio
Un ticket de otro comercio SHALL mostrarse en una tarjeta corta con el comercio, el total, la fecha y el rubro ya elegido, y un botón "Guardar". El usuario SHALL poder cambiar el rubro, el monto, la fecha y el nombre antes de guardar. Nada SHALL guardarse sin que lo confirme. El gasto guardado SHALL tener el rubro elegido, el nombre del comercio como detalle, origen "foto" y ninguna línea.

Un gasto guardado de otro comercio SHALL poder editarse como uno anotado a mano: monto, rubro, detalle, fecha y quién pagó. Si pasa a ser del súper, SHALL quedar como anotado a mano.

#### Scenario: Corregir un gasto guardado
- **GIVEN** un gasto de $ 12.000 cargado con la foto de una farmacia
- **WHEN** el usuario lo abre, toca "Editar este gasto" y pone $ 12.500
- **THEN** el mismo gasto queda en $ 12.500, sin duplicarse

#### Scenario: Guardar con un toque
- **GIVEN** un ticket de farmacia leído por $ 12.000
- **WHEN** el usuario toca "Guardar" sin cambiar nada
- **THEN** queda un gasto de $ 12.000 en Salud con el nombre de la farmacia, y el mes suma $ 12.000

### Requirement: Rubro propuesto para un comercio
El rubro de un ticket de otro comercio SHALL proponerse así, en este orden: el rubro del último gasto guardado con el mismo nombre de comercio; si no hay, el rubro que corresponde al tipo de comercio, si la lista del usuario lo tiene; si no hay ninguno, la tarjeta SHALL pedir que se elija uno, sin "Otros gastos" preseleccionado. El mapa entre tipo de comercio y rubro SHALL vivir en un solo lugar.

#### Scenario: El mismo comercio otra vez
- **GIVEN** el usuario guardó un gasto de "Kiosco Lalo" en el rubro "Kiosco" que creó él
- **WHEN** manda otro ticket de "Kiosco Lalo"
- **THEN** la tarjeta propone el rubro "Kiosco"

#### Scenario: Tipo sin rubro
- **GIVEN** un ticket de un kiosco que nunca se cargó y una lista de rubros sin "Kiosco"
- **WHEN** la página muestra la tarjeta
- **THEN** pide elegir el rubro y ofrece "+ Rubro nuevo" con el nombre "Kiosco" ya escrito

### Requirement: Crear un rubro al cargar un ticket
Desde la tarjeta de un ticket de otro comercio el usuario SHALL poder crear un rubro nuevo, con nombre e ícono, sin salir de la carga. Las reglas de nombre y de cantidad máxima SHALL ser las de "Tus rubros". Si el tipo de comercio es carnicería o verdulería y el usuario había sacado ese rubro, la tarjeta SHALL ofrecer volver a agregarlo con un toque.

#### Scenario: Rubro nuevo en el momento
- **GIVEN** un ticket de un kiosco y ningún rubro que encaje
- **WHEN** el usuario toca "+ Rubro nuevo", deja "Kiosco", elige ☕ y guarda
- **THEN** "Kiosco" aparece en Tus rubros y el gasto queda en ese rubro

#### Scenario: Lista con 20 rubros
- **GIVEN** el usuario ya tiene 20 rubros
- **WHEN** abre "+ Rubro nuevo" en la tarjeta
- **THEN** la página dice que llegó al máximo y deja elegir uno de los que tiene

### Requirement: Carnicería y verdulería por defecto
La lista de rubros que no son del súper SHALL traer por defecto "Carnicería" 🥩 y "Verdulería" 🥬. Un usuario con una lista ya guardada SHALL recibirlos la primera vez que carga un ticket de ese tipo, como en "Crear un rubro al cargar un ticket", sin que la página cambie su lista por su cuenta.

#### Scenario: Usuario nuevo
- **GIVEN** un teléfono sin lista de rubros guardada
- **WHEN** el usuario abre Tus rubros
- **THEN** ve Carnicería y Verdulería entre los rubros

### Requirement: Un ticket de comercio no se carga dos veces
La página SHALL reconocer un ticket de otro comercio ya cargado por su comprobante, si lo tiene, o por el nombre del comercio, la fecha y el total. Si coincide, SHALL avisar y no SHALL guardarlo de nuevo salvo que el usuario lo confirme.

#### Scenario: Misma captura dos veces
- **GIVEN** el usuario guardó el pago de $ 9.300 a "Verdulería El Tano" del 13/12/2026
- **WHEN** vuelve a mandar la misma captura
- **THEN** la página dice que ese gasto ya está cargado y no lo duplica

### Requirement: Carnicería y verdulería en los rubros de producto
En la vista Rubros, los gastos del rubro Carnicería SHALL sumar en "Carnes" y los del rubro Verdulería en "Verdulería y frutas", no en una fila aparte. Al abrir ese rubro, cada uno SHALL aparecer como un renglón con el nombre del comercio.

#### Scenario: Carne del súper y de la carnicería
- **GIVEN** el mes tiene $ 15.000 de carne en un ticket de Coto y un gasto de $ 18.400 en "Carnicería Don Pepe", rubro Carnicería
- **WHEN** el usuario ve la vista Rubros y toca "Carnes"
- **THEN** la barra "Carnes" muestra $ 33.400, y adentro aparecen los productos de Coto y el renglón "Carnicería Don Pepe · $ 18.400"

## MODIFIED Requirements

### Requirement: Foto que no se puede leer
Si la foto no es un ticket, una nota con un total ni un comprobante de pago, o si no se puede leer, la página SHALL decirlo y ofrecer volver a sacarla o anotar el monto a mano. Si se leyó el comercio pero no el total, SHALL abrir "Anotar el monto" con el comercio y el rubro ya puestos. Si la API está al límite de pedidos, SHALL decir que se pruebe de nuevo en un minuto, sin un error genérico.

#### Scenario: Foto borrosa
- **WHEN** el usuario manda una foto en la que no se lee ninguna línea
- **THEN** la página dice que no pudo leer el ticket y ofrece "Sacar otra foto" y "Anotar el monto"

#### Scenario: Comercio sin total
- **GIVEN** la foto de un ticket de "Panadería La Espiga" con el total cortado
- **WHEN** el usuario la manda
- **THEN** se abre "Anotar el monto" con "Panadería La Espiga" escrito y el monto vacío

#### Scenario: Límite de pedidos
- **GIVEN** el servicio de lectura responde que superó el límite de pedidos
- **WHEN** el usuario manda una foto
- **THEN** la página dice "Probá de nuevo en un minuto" y no pierde las fotos elegidas
