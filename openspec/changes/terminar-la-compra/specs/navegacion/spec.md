# Spec Delta

## MODIFIED Requirements

### Requirement: Barra del celular con botón de ticket
En el celular, la barra de abajo SHALL tener, en este orden: "Inicio", "Gastos", el botón central con el logo, "Fitness" y "Escanear", que lleva a cargar un ticket. El central SHALL destacarse y mostrar cuántos productos tiene la lista. Con la lectura de fotos apagada, el último lugar SHALL ser "Tarjetas". Con Comunidad visible, SHALL ser "Comunidad", y escanear queda en Gastos.

#### Scenario: Ir a la lista desde cualquier página
- **GIVEN** el usuario tiene 5 productos en su lista y está en Gastos, en el celular
- **WHEN** mira la barra de abajo
- **THEN** ve el logo con un 5 en el centro, y tocarlo lo lleva a `/lista`

#### Scenario: Cargar un gasto con la lectura de fotos apagada
- **GIVEN** la lectura de fotos está apagada
- **WHEN** el usuario mira la barra
- **THEN** ve "Tarjetas" en el último lugar, no ve "Escanear", y anota el monto a mano desde Gastos

#### Scenario: Tarjeta en lugar de Buscar
- **GIVEN** la lectura de fotos está prendida
- **WHEN** el usuario mira la barra en el celular
- **THEN** no ve "Tarjetas" ni "Buscar": Tarjetas está en "Más" y se busca en Mi compra

#### Scenario: En Ofertas
- **WHEN** el usuario está en `/ofertas`
- **THEN** "Inicio" se ve marcado

### Requirement: El botón central dice lo que hace
Fuera de Mi compra, el botón central SHALL llamarse "Mi compra" y abrirla. En Mi compra SHALL llamarse "Dictar", con un micrófono, y empezar a escuchar. Si el teléfono no puede dictar, en Mi compra SHALL llamarse "Anotar" y abrir el campo con el teclado. Su nombre para lectores de pantalla SHALL cambiar igual, e incluir cuántos productos hay.

#### Scenario: Con la lectura de fotos prendida
- **GIVEN** la lectura de fotos está prendida
- **WHEN** el usuario mira la barra desde Inicio
- **THEN** el botón central dice "Mi compra" y el último dice "Escanear"

#### Scenario: Adentro de Mi compra
- **WHEN** el usuario toca el logo desde Inicio
- **THEN** está en Mi compra y el botón central dice "Dictar"

#### Scenario: Sin dictado
- **GIVEN** el navegador no tiene reconocimiento de voz
- **WHEN** el usuario está en Mi compra
- **THEN** el botón central dice "Anotar", y tocarlo abre el campo para escribir

## ADDED Requirements

### Requirement: Dictar desde cualquier pantalla
Mantener apretado el botón central SHALL empezar a dictar sin salir de la pantalla. Lo dicho SHALL anotarse en la lista, con un aviso que diga cuántos productos se anotaron y permita deshacer. SHALL ser un atajo: todo SHALL poder hacerse también con toques comunes. Si el teléfono no puede dictar, mantenerlo apretado SHALL abrir Mi compra.

#### Scenario: Anotar desde Inicio
- **GIVEN** la lista tiene 12 productos y la persona está en Inicio
- **WHEN** mantiene apretado el logo y dice "yerba y dos leches"
- **THEN** sigue en Inicio, lee que se anotaron 2 productos, puede deshacer, y el logo dice 14

#### Scenario: Permiso negado
- **GIVEN** la persona negó el permiso del micrófono
- **WHEN** mantiene apretado el logo
- **THEN** lee que Changuito no tiene permiso para usar el micrófono y puede escribir lo que falta

### Requirement: Los mismos botones en la computadora
En la computadora, el menú de arriba SHALL tener los mismos botones que la barra del celular, en el mismo orden, con Mi compra en el centro. En Mi compra, dictar SHALL estar a un clic, sin depender de mantener apretado.

#### Scenario: Dictar en la computadora
- **GIVEN** el navegador puede dictar
- **WHEN** la persona abre Mi compra en la computadora y hace clic en "Dictar"
- **THEN** empieza a escuchar
