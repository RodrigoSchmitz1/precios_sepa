## ADDED Requirements

### Requirement: Lo que la página dice del aviso de promo bancaria
`/privacidad` SHALL tener una sección sobre el aviso que diga: qué se guarda (bancos, segmentos, súper, día y el código para avisarle a ese teléfono); que no se guardan nombre, dirección ni compras; que está en Firestore de Google, en Estados Unidos; que el aviso llega cifrado por el servicio de avisos del teléfono; y que se borra al apagarlo o a los 180 días sin abrir la app. Apagada la función, SHALL decir que todavía no está activa.

#### Scenario: Leer la sección
- **WHEN** alguien abre `/privacidad`
- **THEN** lee qué se guarda para avisarle y cómo borrarlo

### Requirement: La app lo dice antes de pedir el permiso
La hoja para activar el aviso SHALL decir, antes del permiso del teléfono, que se guardan los bancos y los súper de la zona y que no se guardan el nombre, la dirección ni las compras, con un enlace a la página de privacidad. Si marcó un segmento, SHALL nombrarlo entre lo que se guarda.

#### Scenario: Marcó que es jubilado
- **GIVEN** el usuario marcó "jubilados" en Mis tarjetas
- **WHEN** abre la hoja para activar el aviso
- **THEN** lee que eso también se guarda, antes de que el teléfono le pida permiso
