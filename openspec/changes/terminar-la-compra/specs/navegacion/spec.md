# Spec Delta

## MODIFIED Requirements

### Requirement: Barra del celular con botón de ticket
En el celular, la barra de abajo SHALL tener, en este orden: "Inicio", "Mi compra", con cuántos productos tiene la lista, el botón central "Ticket", "Gastos" y "Fitness". "Ticket" SHALL destacarse, con el dibujo de un ticket, y llevar a cargar un gasto. Tarjetas SHALL estar solo dentro de Gastos. Con Comunidad visible, SHALL abrirse desde "Más".

#### Scenario: Ir a la lista desde cualquier página
- **GIVEN** el usuario tiene 5 productos en su lista y está en Gastos, en el celular
- **WHEN** mira la barra de abajo
- **THEN** ve "Mi compra" con un 5, y tocarla lo lleva a `/lista`

#### Scenario: Cargar un gasto con la lectura de fotos apagada
- **GIVEN** la lectura de fotos está apagada
- **WHEN** el usuario toca "Ticket"
- **THEN** llega a cargar un gasto, anota el monto a mano y lee que la foto llega pronto

#### Scenario: Tarjeta en lugar de Buscar
- **WHEN** el usuario mira la barra y el menú "Más"
- **THEN** no ve "Tarjetas" ni "Buscar": Tarjetas es una pestaña de Gastos y se busca en Mi compra

#### Scenario: En Ofertas
- **WHEN** el usuario está en `/ofertas`
- **THEN** "Inicio" se ve marcado

### Requirement: El botón central dice lo que hace
Fuera de Mi compra, el botón central SHALL llamarse "Ticket", con o sin lectura de fotos. En Mi compra SHALL llamarse "Dictar", con un micrófono, y empezar a escuchar. Si el teléfono no puede dictar, en Mi compra SHALL llamarse "Anotar" y abrir el campo con el teclado. En Mi compra, su nombre para lectores de pantalla SHALL incluir cuántos productos hay.

#### Scenario: Con la lectura de fotos prendida
- **GIVEN** la lectura de fotos está prendida
- **WHEN** el usuario toca "Ticket" desde Inicio
- **THEN** ve "Sacar foto del ticket"

#### Scenario: Adentro de Mi compra
- **WHEN** el usuario toca "Mi compra" desde Inicio
- **THEN** está en Mi compra y el botón central dice "Dictar"

#### Scenario: Sin dictado
- **GIVEN** el navegador no tiene reconocimiento de voz
- **WHEN** el usuario está en Mi compra
- **THEN** el botón central dice "Anotar", y tocarlo abre el campo para escribir

## ADDED Requirements

### Requirement: Dictar desde cualquier pantalla
Mantener apretado "Mi compra" en la barra, o el botón central estando en ella, SHALL empezar a dictar sin salir de la pantalla. Lo dicho SHALL anotarse en la lista, con un aviso que diga cuántos productos se anotaron y permita deshacer. SHALL ser un atajo: todo SHALL poder hacerse también con toques comunes. Si el teléfono no puede dictar, mantenerlo apretado SHALL abrir Mi compra.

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
