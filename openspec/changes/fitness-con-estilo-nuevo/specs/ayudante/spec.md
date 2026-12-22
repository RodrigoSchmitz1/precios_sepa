## MODIFIED Requirements

### Requirement: El ayudante al costado del panel
En Hoy, el ayudante elegido SHALL verse animado, con sus ilustraciones, sosteniendo la barra del día, sin tapar las calorías mientras está en reposo. SHALL decir como mucho una frase corta, que se va sola. El consejo completo, las preguntas y el foco SHALL verse solo al tocar esa frase o su botón. Sin mascota SHALL verse la barra sola, con un botón para preguntar.

#### Scenario: Entrar a Hoy
- **WHEN** el usuario con la coneja abre Hoy
- **THEN** la ve en movimiento con la barra y una frase corta, y ningún párrafo

#### Scenario: Arrastrarlo
- **WHEN** el usuario arrastra el dedo sobre el ayudante hacia un costado
- **THEN** el ayudante se inclina y al soltar vuelve a su lugar, sin abrir el panel

## ADDED Requirements

### Requirement: El ayudante se mueve
El ayudante animado SHALL moverse mientras se ve en pantalla: cada pocos segundos SHALL hacer un movimiento distinto del anterior, y SHALL hacer uno al tocarlo. Anotar SHALL tener prioridad sobre cualquier movimiento. Fuera de pantalla NO SHALL moverse.

#### Scenario: Tocarlo
- **WHEN** el usuario toca al gorila
- **THEN** el gorila apoya la barra si necesita las manos, hace un movimiento y la vuelve a levantar

#### Scenario: Anotar mientras baila
- **GIVEN** la coneja está bailando
- **WHEN** el usuario anota una cena
- **THEN** la cena queda guardada, el disco entra en la barra y la coneja termina levantándola

#### Scenario: Reducir movimiento
- **GIVEN** el teléfono tiene "Reducir movimiento"
- **WHEN** el usuario abre Hoy
- **THEN** ve al ayudante quieto con los discos cargados
