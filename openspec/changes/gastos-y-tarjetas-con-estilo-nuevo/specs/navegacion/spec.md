# Spec Delta

## ADDED Requirements

### Requirement: Gastos y Tarjetas, una al lado de la otra
`/gastos` y `/tarjeta` SHALL tener arriba las pestañas "Gastos" y "Tarjetas", con la abierta marcada. Cambiar de pestaña SHALL cambiar la dirección, de modo que "atrás" y los enlaces directos funcionen. Cada una SHALL cargarse sin esperar a la otra.

#### Scenario: De Gastos a Tarjetas
- **WHEN** la persona toca "Tarjetas" en Gastos
- **THEN** está en `/tarjeta`, y "atrás" la devuelve a Gastos

## MODIFIED Requirements

### Requirement: Menú Más arriba a la derecha
En el celular, el encabezado SHALL tener arriba a la derecha un botón "Más", con el icono de una persona, que abre un menú con Tu mes, Tarjetas, Buscar (Mismo producto), Más barato, Inflación, Cómo se calcula y Privacidad, en ese orden. Estas secciones SHALL seguir accesibles desde el menú de la computadora, si estaban, y por su dirección. Con una de ellas abierta, "Más" SHALL verse marcado, salvo en Tarjetas, donde SHALL verse marcado "Gastos" en la barra.

#### Scenario: Buscar desde el menú
- **GIVEN** el usuario está en el celular
- **WHEN** toca "Más" y elige "Buscar"
- **THEN** ve Mismo producto, y "Más" queda marcado

#### Scenario: Tarjetas desde el menú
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
