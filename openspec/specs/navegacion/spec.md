# navegacion Specification

## Purpose
Que en el celular se llegue en un toque a lo que la gente usa (Promos, Tarjeta,
Mi compra, Mis gastos y cargar un ticket) y que lo demas, Buscar incluido, quede
en el menu Mas, sin pesar en la primera carga.

## Requirements

### Requirement: Barra del celular con botón de ticket
En el celular, la barra de abajo SHALL tener, en este orden: "Inicio" (la portada), "Gastos" (`/gastos`), el botón central "Escanear", "Fitness" (`/fitness`) y "Mi compra" (`/lista`, con la cantidad de productos de la lista). Con Comunidad visible, "Comunidad" SHALL ocupar el lugar de "Mi compra", que pasa a "Más". El botón central SHALL destacarse del resto y llevar a cargar un ticket en Mis gastos.

#### Scenario: Ir a la lista desde cualquier página
- **GIVEN** el usuario tiene 5 productos en su lista y está en Gastos, en el celular
- **WHEN** mira la barra de abajo
- **THEN** ve "Mi compra" con un 5, y tocarla lo lleva a `/lista`

#### Scenario: Cargar un gasto con la lectura de fotos apagada
- **GIVEN** la lectura de fotos está apagada
- **WHEN** el usuario mira la barra
- **THEN** ve las cuatro secciones repartidas en el ancho, sin botón central, y anota el monto a mano desde Gastos

#### Scenario: Tarjeta en lugar de Buscar
- **WHEN** el usuario mira la barra en el celular
- **THEN** no ve "Tarjeta" ni "Buscar", y encuentra las dos en "Más"

#### Scenario: En Ofertas
- **WHEN** el usuario está en `/ofertas`
- **THEN** "Inicio" se ve marcado

### Requirement: El botón central dice lo que hace
Con la lectura de fotos prendida, el botón central SHALL llamarse "Escanear", con un icono de escanear. Con la lectura apagada SHALL NOT mostrarse, porque no hay nada que escanear.

#### Scenario: Con la lectura de fotos prendida
- **GIVEN** la lectura de fotos está prendida
- **WHEN** el usuario mira la barra
- **THEN** el botón central dice "Escanear"

### Requirement: Menú Más arriba a la derecha
En el celular, el encabezado SHALL tener arriba a la derecha un botón "Más", con el icono de una persona, que abre una hoja con Tu mes, Tarjetas y Tu hogar en bloques; Más barato e Inflación en renglones; el interruptor de datos anónimos; y Tu cuenta, Cómo se calcula y Privacidad al pie. Buscar SHALL NOT estar. Con una de esas secciones abierta, "Más" SHALL verse marcado, salvo en Tarjetas, donde SHALL marcarse "Gastos". Con el detalle de un producto SHALL marcarse "Mi compra".

#### Scenario: Buscar desde el menú
- **GIVEN** el usuario está en el celular
- **WHEN** toca "Más"
- **THEN** no ve "Buscar", y lo encuentra en Mi compra y en Inicio

#### Scenario: Tarjeta desde el menú
- **GIVEN** el usuario está en el celular
- **WHEN** toca "Más" y elige "Tarjetas"
- **THEN** ve la sección Tarjetas, y en la barra queda marcado "Gastos"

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

#### Scenario: Cerrar la hoja
- **GIVEN** el menú está abierto
- **WHEN** el usuario toca atrás, Escape, la cruz o afuera
- **THEN** el menú se cierra, la página sigue donde estaba y el foco vuelve al botón "Más"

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

### Requirement: Fitness en la barra
Fitness SHALL estar en la barra del celular y SHALL NOT repetirse en "Más". SHALL cargarse recién al abrirla y SHALL seguir accesible desde el menú de la computadora y por su dirección. Las direcciones viejas SHALL redirigir: `/comidas` a `/fitness`, `/nutricion` a `/fitness/alimentos` con Proteína barata, y `/frutas-y-verduras` a `/fitness/alimentos` con el filtro Frutas.

#### Scenario: Abrir Fitness
- **WHEN** la persona toca "Fitness" en la barra
- **THEN** se abre `/fitness` y queda marcada en la barra, no en "Más"

#### Scenario: Un link viejo
- **WHEN** alguien abre `/nutricion`
- **THEN** llega a Fitness, pestaña Alimentos, con Proteína barata

### Requirement: Bloques que ya dicen su dato
En el menú "Más", los bloques SHALL mostrar lo mismo que su pantalla:
- Tu mes, lo ahorrado en el mes;
- Tarjetas, el próximo cierre o vencimiento y su monto;
- Tu hogar, con quién se comparte.

Sin ese dato, SHALL decir en una frase para qué sirve. Con las cuentas apagadas, Tu hogar y Tu cuenta SHALL NOT aparecer. Los datos SHALL salir del teléfono y SHALL NOT demorar la apertura.

#### Scenario: Persona que usa todo
- **GIVEN** la persona ahorró $ 41.850 en diciembre, su Visa cierra el lunes con $ 148.000 y comparte el hogar con Sofía y Martín
- **WHEN** abre "Más"
- **THEN** ve esos tres datos sin entrar a ninguna pantalla

#### Scenario: Recién llega
- **GIVEN** la persona no cargó gastos ni tarjetas
- **WHEN** abre "Más"
- **THEN** ve los bloques con una frase, sin "$ 0"

#### Scenario: Cuentas apagadas
- **GIVEN** el interruptor de cuentas está apagado
- **WHEN** la persona abre "Más"
- **THEN** ve Tu mes y Tarjetas, y no ve Tu hogar ni Tu cuenta

#### Scenario: Llegar a la cuenta
- **GIVEN** la persona inició sesión
- **WHEN** abre "Más" y toca "Tu cuenta"
- **THEN** llega adonde puede cerrar sesión o borrar la cuenta
