# hogar-compartido Specification

## Purpose

TBD - created by archiving change cuentas-compartidas-con-estilo-nuevo. Update Purpose after archive.

## Requirements

### Requirement: La casa del hogar
La invitación y "Tu hogar" SHALL mostrar una casa con una ventana prendida por cada miembro que la persona puede ver, con su inicial. Los nombres SHALL estar también en texto en "Tu hogar". La casa SHALL tener lugar para todos los miembros que admite un hogar. Sin sesión, o con una invitación que no sirve, SHALL estar a oscuras y no SHALL nombrar a nadie.

#### Scenario: Seis personas
- **WHEN** en el hogar hay seis miembros
- **THEN** la casa tiene seis ventanas prendidas y la lista muestra los seis nombres

#### Scenario: Sin sesión
- **WHEN** alguien sin cuenta abre una invitación
- **THEN** ve la casa a oscuras, "Te invitaron a un hogar" y cómo entrar, sin nombres

### Requirement: Entrar al hogar
Al aceptar la invitación, SHALL prenderse la ventana de la persona y la pantalla SHALL decir que ya está en el hogar y qué ven los demás desde ahora, con un botón a los gastos del hogar. No SHALL prenderse antes de que el servidor lo confirme.

#### Scenario: Caro entra
- **WHEN** Caro toca "Sumarme" y el servidor lo confirma
- **THEN** se prende su ventana y lee que lo que anote lo ven los tres

#### Scenario: Se corta la conexión
- **WHEN** Caro toca "Sumarme" sin conexión
- **THEN** la ventana sigue apagada y puede probar de nuevo

### Requirement: Una invitación que no sirve
Con una invitación usada, vencida, anulada o que no existe, la app SHALL decir cuál es el caso y SHALL ofrecer pedir otra con un mensaje ya escrito, sin el código. Si el hogar está completo, SHALL decirlo sin ofrecer pedir otra. Si la persona ya es miembro, SHALL ofrecer ir a los gastos del hogar.

#### Scenario: Ya se usó
- **WHEN** Caro abre una invitación que usó otra persona
- **THEN** lee "Esta invitación ya se usó" y puede pedir otra por WhatsApp

#### Scenario: Hogar completo
- **WHEN** el hogar ya tiene ocho personas
- **THEN** lee que no hay lugar y no ve "Pedir otra"

### Requirement: La pantalla Tu hogar
Con cuenta y hogar, SHALL haber una pantalla "Tu hogar" con sus miembros, invitar por link o código QR, las invitaciones sin usar con "Anular", sacar a alguien, salir y borrar el hogar. Mis gastos SHALL llevar a ella. Sacar, salir y borrar SHALL pedir confirmación y decir qué pasa con los gastos. Sin hogar, la dirección SHALL llevar a Mis gastos.

#### Scenario: Invitar
- **WHEN** Caro toca "Invitar a alguien"
- **THEN** ve el código QR, el botón para mandar el link, y que sirve para una persona y vence en 7 días

#### Scenario: Salir
- **WHEN** Caro toca "Salir" y lee qué pasa con sus gastos
- **THEN** sigue en el hogar hasta que confirma
