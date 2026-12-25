# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
