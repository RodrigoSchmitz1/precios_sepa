## MODIFIED Requirements

### Requirement: Tu lista tiene su página
El sitio SHALL tener una página `/lista` llamada "Mi compra", con las mismas reglas de zona que Tu lista en Mismo producto. Arriba SHALL ir una sola cifra: la cadena donde la lista sale más barata y el total. Con tarjetas marcadas y una promo bancaria de hoy que las use, la cifra SHALL incluir esa promo y mostrar al lado la opción sin promo bancaria. Cada producto SHALL mostrar su foto, su cantidad y su precio en la cadena de la cifra. Debajo, su promo cerca o, si sale más barato en otra cadena de la zona, en cuál y a cuánto.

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
