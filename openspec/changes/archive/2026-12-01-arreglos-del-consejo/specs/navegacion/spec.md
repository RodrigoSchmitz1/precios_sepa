## MODIFIED Requirements

### Requirement: Barra del celular con botón de ticket
En el celular, la barra de abajo SHALL tener, en este orden: "Promos" (la portada), "Buscar" (Mismo producto), un botón central, "Mi compra" (`/lista`, con la cantidad de productos de la lista) y "Mis gastos" (`/gastos`). El botón central SHALL destacarse del resto y llevar a cargar un gasto en Mis gastos. Mientras la lectura de fotos esté apagada, SHALL llamarse "Anotar", con un ícono de anotar y no de cámara, y SHALL abrir directamente la carga del monto a mano. Con la lectura prendida, SHALL llamarse "Ticket" con el ícono de cámara.

#### Scenario: Ir a la lista desde cualquier página
- **GIVEN** el usuario tiene 5 productos en su lista y está en Buscar, en el celular
- **WHEN** mira la barra de abajo
- **THEN** ve "Mi compra" con un 5, y tocarla lo lleva a `/lista`

#### Scenario: Cargar un gasto con la lectura de fotos apagada
- **GIVEN** la lectura de fotos está apagada
- **WHEN** el usuario mira la barra y toca el botón central
- **THEN** el botón dice "Anotar", sin cámara, y lo lleva a Mis gastos con la carga del monto a mano abierta

#### Scenario: Con la lectura de fotos prendida
- **GIVEN** la lectura de fotos está prendida
- **WHEN** el usuario mira la barra
- **THEN** el botón central dice "Ticket" con el ícono de cámara
