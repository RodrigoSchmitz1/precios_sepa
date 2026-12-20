## Purpose

Define qué ofrece Changuito como app de Android instalada desde Play Store y en qué se diferencia del sitio web, para que las dos versiones no se separen sin que quede escrito.

## ADDED Requirements

### Requirement: La app muestra el mismo Changuito
La app de Android SHALL ofrecer las mismas secciones que el sitio, con los mismos datos de la misma API. Nada de lo que haga la app SHALL disparar una consulta nueva en BigQuery.

#### Scenario: Abrir la app
- **GIVEN** el teléfono tiene internet
- **WHEN** el usuario abre la app
- **THEN** ve la portada con los mismos precios y la misma fecha de datos que el sitio

#### Scenario: Sin conexión
- **GIVEN** el teléfono está sin internet
- **WHEN** el usuario abre la app
- **THEN** la app abre, dice que no pudo traer los datos y muestra lo que está guardado en el teléfono

### Requirement: El botón atrás de Android
El botón o gesto "atrás" SHALL cerrar la ventana abierta o volver a la pantalla anterior. En la primera pantalla SHALL salir de la app.

#### Scenario: Con el escáner o una ventana abierta
- **GIVEN** hay una ventana abierta sobre la página
- **WHEN** el usuario vuelve atrás
- **THEN** se cierra la ventana y queda en la misma pantalla

### Requirement: Compartir y guardar archivos desde la app
Cada botón de la web que comparte un texto, un link o una imagen, o que descarga un archivo, SHALL hacerlo en la app con el diálogo de Android. Un botón que no pueda cumplir NO SHALL mostrarse.

#### Scenario: Mandar el resultado
- **WHEN** el usuario toca "Mandar el resultado" en la app
- **THEN** se abre el diálogo de compartir de Android con el mismo texto que en la web

#### Scenario: Exportar los gastos
- **WHEN** el usuario exporta sus gastos a Excel en la app
- **THEN** recibe el archivo y puede abrirlo o mandarlo

### Requirement: Los links que salen de la app son del sitio
Todo link que la app le manda a otra persona SHALL usar la dirección pública del sitio, y SHALL abrir en la web lo mismo que un link generado desde la web.

#### Scenario: Lista compartida por link
- **WHEN** el usuario comparte su lista desde la app
- **THEN** quien recibe el link lo abre en su navegador y ve la lista

### Requirement: Permisos del teléfono
La app SHALL pedir cada permiso recién cuando se usa la función que lo necesita. Si la persona lo niega, SHALL ofrecer la misma alternativa a mano que la web.

#### Scenario: Ubicación negada
- **WHEN** el usuario toca usar su ubicación y niega el permiso
- **THEN** puede elegir la zona escribiendo el lugar

### Requirement: Lo que la primera versión de la app no ofrece
La primera versión NO SHALL mostrar el inicio de sesión ni el dictado por voz si no funcionan dentro de la app. NO SHALL mostrar un botón que falle al tocarlo. La app SHALL avisar que lo guardado en el navegador no pasa solo a la app.

#### Scenario: Primera vez en la app
- **GIVEN** el usuario ya usaba Changuito en el navegador
- **WHEN** abre la app por primera vez
- **THEN** ve que la lista y los gastos del navegador no aparecen en la app

### Requirement: La lectura de tickets no cambia con la app
La app SHALL leer los tickets mandando la foto, como la web, con el mismo consentimiento, los mismos topes y el mismo interruptor. El OCR del teléfono NO SHALL reemplazar esa lectura en este cambio.

#### Scenario: Ticket desde la app
- **GIVEN** la lectura de tickets está activa
- **WHEN** el usuario saca la foto de un ticket en la app
- **THEN** ve el mismo resultado que daría la web con esa foto

### Requirement: Sin reconocimiento de platos
La app NO SHALL ofrecer reconocer una comida a partir de una foto.

#### Scenario: Anotar una comida
- **WHEN** el usuario abre "Anotar" en la app
- **THEN** no hay ningún botón para sacar una foto de un plato
