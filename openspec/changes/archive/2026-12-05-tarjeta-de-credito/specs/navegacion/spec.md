# Spec Delta

## MODIFIED Requirements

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
