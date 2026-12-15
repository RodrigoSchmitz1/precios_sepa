## MODIFIED Requirements

### Requirement: Todo queda en el teléfono
Sin sesión, las anotaciones, las metas, los productos propios y las comidas guardadas SHALL guardarse solo en el teléfono, sin mandarlos a la API. Con sesión iniciada, SHALL copiarse además al espacio personal de la cuenta y SHALL bajar a cualquier teléfono donde se inicie esa sesión. NO SHALL copiarse nunca al espacio de un hogar. Si el almacenamiento falla (por ejemplo, en modo incógnito), la página SHALL avisarlo y seguir funcionando durante la visita. El usuario SHALL poder borrar todo lo de Mis comidas desde la página. Con sesión, eso SHALL borrar también la copia en la cuenta.

#### Scenario: Modo incógnito
- **GIVEN** el navegador no deja guardar
- **WHEN** el usuario anota una comida
- **THEN** la ve en el día y un aviso dice que se pierde al cerrar

#### Scenario: Teléfono nuevo
- **GIVEN** el usuario anotó 90 días con sesión iniciada en su teléfono viejo
- **WHEN** inicia sesión en un teléfono nuevo y abre Mis comidas
- **THEN** ve sus 90 días, sus metas, sus productos propios y sus comidas guardadas

#### Scenario: Usuario en un hogar
- **GIVEN** el usuario está en un hogar compartido
- **WHEN** anota una comida
- **THEN** la comida se copia a su espacio personal y nadie del hogar la ve

#### Scenario: Borrar todo con sesión
- **WHEN** el usuario toca "Borrar todo lo de Mis comidas" con sesión iniciada
- **THEN** se borra del teléfono y de la cuenta, y otro teléfono con la misma sesión queda vacío al sincronizar

## ADDED Requirements

### Requirement: La API valida las comidas que recibe
La API SHALL aceptar los tipos de comidas solo en el espacio personal de quien los sube, y SHALL rechazarlos en un hogar. SHALL validar cada registro: fecha `AAAA-MM-DD`, una lista de hasta 60 anotaciones con gramos entre 1 y 5.000, momento conocido y tabla que pase `nutricion.tabla_valida`. Lo que no pase SHALL rechazarse con su id, y el teléfono SHALL guardarlo igual en el teléfono. SHALL haber un tope de registros de comidas por espacio, con su mensaje.

#### Scenario: Un día en el hogar
- **WHEN** un teléfono sube un día de comidas al espacio de un hogar
- **THEN** la API lo rechaza y nada se guarda en el hogar

#### Scenario: Gramos imposibles
- **WHEN** un teléfono sube una anotación de 90.000 g
- **THEN** la API la rechaza con el id del día
