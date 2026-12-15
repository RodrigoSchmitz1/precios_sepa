# navegacion Specification

## Purpose
Que en el celular se llegue en un toque a lo que la gente usa (Promos, Tarjeta,
Mi compra, Mis gastos y cargar un ticket) y que lo demas, Buscar incluido, quede
en el menu Mas, sin pesar en la primera carga.

## Requirements

### Requirement: Barra del celular con botón de ticket
En el celular, la barra de abajo SHALL tener, en este orden: "Promos" (la portada), "Tarjeta" (`/tarjeta`), un botón central, "Mi compra" (`/lista`, con la cantidad de productos de la lista) y "Mis gastos" (`/gastos`). El botón central SHALL destacarse del resto y llevar a cargar un gasto en Mis gastos. Mientras la lectura de fotos esté apagada, SHALL abrir directamente la carga del monto a mano.

#### Scenario: Ir a la lista desde cualquier página
- **GIVEN** el usuario tiene 5 productos en su lista y está en Tarjeta, en el celular
- **WHEN** mira la barra de abajo
- **THEN** ve "Mi compra" con un 5, y tocarla lo lleva a `/lista`

#### Scenario: Cargar un gasto con la lectura de fotos apagada
- **GIVEN** la lectura de fotos está apagada
- **WHEN** el usuario mira la barra y toca el botón central
- **THEN** el botón dice "Anotar", sin cámara, y lo lleva a Mis gastos con la carga del monto a mano abierta

#### Scenario: Tarjeta en lugar de Buscar
- **WHEN** el usuario mira la barra en el celular
- **THEN** ve "Tarjeta" con 💳 en el segundo lugar, y no ve "Buscar"

### Requirement: El botón central dice lo que hace
Mientras la lectura de fotos esté apagada, el botón central SHALL llamarse "Anotar", con un ícono de anotar y no de cámara. Con la lectura prendida, SHALL llamarse "Ticket" con el ícono de cámara.

#### Scenario: Con la lectura de fotos prendida
- **GIVEN** la lectura de fotos está prendida
- **WHEN** el usuario mira la barra
- **THEN** el botón central dice "Ticket" con el ícono de cámara

### Requirement: Menú Más arriba a la derecha
En el celular, el encabezado SHALL tener arriba a la derecha un botón "Más" que abre un menú con Buscar (Mismo producto), Más barato, Inflación, Cómo se calcula y Privacidad, en ese orden. Ese botón SHALL reemplazar al acceso del carrito, porque la lista ya está en la barra. Estas secciones SHALL seguir accesibles desde el menú de la computadora y por su dirección. Con una de ellas abierta, "Más" SHALL verse marcado.

#### Scenario: Buscar desde el menú
- **GIVEN** el usuario está en el celular
- **WHEN** toca "Más" y elige "Buscar"
- **THEN** ve Mismo producto, y "Más" queda marcado

#### Scenario: Más barato desde el menú
- **GIVEN** el usuario está en el celular
- **WHEN** toca "Más" y elige "Más barato"
- **THEN** ve la sección Más barato

#### Scenario: Inflación por su dirección
- **WHEN** el usuario abre `/inflacion`
- **THEN** ve la sección de Inflación

#### Scenario: Sin carrito repetido
- **WHEN** el usuario mira el encabezado en el celular
- **THEN** ve la zona y el botón "Más", y no un segundo acceso a Mi compra

### Requirement: Lo que no está en la barra no pesa al abrir
Más barato, Inflación, Cómo se calcula y Privacidad SHALL descargarse recién cuando el usuario abre una de esas secciones, y no al abrir la app. Mientras se descargan, SHALL verse un aviso de carga dentro del marco de la página, sin perder el encabezado ni la barra.

#### Scenario: Primera carga sin Inflación
- **WHEN** el usuario abre la portada por primera vez
- **THEN** el navegador no descarga el código de Inflación ni el de Más barato

#### Scenario: Abrir Inflación
- **WHEN** el usuario toca "Inflación" en el menú Más
- **THEN** ve un aviso de carga breve y después la sección, con el encabezado y la barra en su lugar

### Requirement: Tu mes en el menú Más
El menú Más SHALL tener la entrada "Tu mes", primera de la lista, que abre `/mes`. La pantalla SHALL abrirse también desde el panel del mes de Mis gastos y desde el cartel de socios fundadores. La dirección `/historial` SHALL redirigir a `/mes`. Como las demás secciones fuera de la barra, SHALL cargarse recién al abrirla.

#### Scenario: Abrir desde el menú
- **WHEN** la persona toca "Más" y elige "Tu mes"
- **THEN** se abre `/mes`

#### Scenario: Dirección vieja
- **WHEN** alguien abre `/historial`
- **THEN** termina en `/mes`

#### Scenario: No pesa al abrir la app
- **WHEN** un visitante abre la portada
- **THEN** no se descarga el código de Tu mes

### Requirement: Nutrición en el menú Más
El menú Más SHALL tener la entrada "Nutrición", inmediatamente después de "Buscar", que abre `/nutricion`. Como las demás secciones fuera de la barra, SHALL cargarse recién al abrirla y SHALL seguir accesible desde el menú de la computadora y por su dirección. Con ella abierta, "Más" SHALL verse marcado.

#### Scenario: Abrir Nutrición desde el menú
- **GIVEN** el usuario está en el celular
- **WHEN** toca "Más" y elige "Nutrición"
- **THEN** ve Nutrición por peso, y "Más" queda marcado

#### Scenario: Nutrición no pesa al abrir la app
- **WHEN** el usuario abre la portada
- **THEN** el código de Nutrición no se descarga hasta que abre la sección

### Requirement: Mis comidas en el menú Más
El menú Más SHALL tener la entrada "Mis comidas", inmediatamente después de "Nutrición", que abre `/comidas`. Como las demás secciones fuera de la barra, SHALL cargarse recién al abrirla y SHALL seguir accesible desde el menú de la computadora y por su dirección. Con ella abierta, "Más" SHALL verse marcado.

#### Scenario: Abrir Mis comidas desde el menú
- **GIVEN** el usuario está en el celular
- **WHEN** toca "Más" y elige "Mis comidas"
- **THEN** ve lo que anotó hoy, y "Más" queda marcado

#### Scenario: Mis comidas no pesa al abrir la app
- **WHEN** el usuario abre la portada
- **THEN** el código de Mis comidas no se descarga hasta que abre la sección

### Requirement: Frutas y verduras en el menú Más
El menú Más SHALL tener la entrada "Frutas y verduras", inmediatamente después de "Mis comidas", que abre `/frutas-y-verduras`. Como las demás secciones fuera de la barra, SHALL cargarse recién al abrirla y SHALL seguir accesible desde el menú de la computadora y por su dirección. Con ella abierta, "Más" SHALL verse marcado.

#### Scenario: Abrir Frutas y verduras desde el menú
- **GIVEN** el usuario está en el celular
- **WHEN** toca "Más" y elige "Frutas y verduras"
- **THEN** ve la lista de frutas y verduras, y "Más" queda marcado

#### Scenario: Frutas y verduras no pesa al abrir la app
- **WHEN** el usuario abre la portada
- **THEN** el código de Frutas y verduras no se descarga hasta que abre la sección
