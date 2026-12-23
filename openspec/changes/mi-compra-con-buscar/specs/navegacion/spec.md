# Spec Delta

## MODIFIED Requirements

### Requirement: Menú Más arriba a la derecha
En el celular, el encabezado SHALL tener arriba a la derecha un botón "Más", con el icono de una persona, que abre un menú con Tu mes, Tarjetas, Más barato, Inflación, Cómo se calcula y Privacidad, en ese orden. Buscar SHALL NOT estar en "Más" ni en el menú de la computadora: se busca en Mi compra. Con una de esas secciones abierta, "Más" SHALL verse marcado, salvo en Tarjetas, donde SHALL verse marcado "Gastos". Con el detalle de un producto abierto SHALL verse marcado "Mi compra".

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
