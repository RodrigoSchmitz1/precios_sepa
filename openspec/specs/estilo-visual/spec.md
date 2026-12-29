# estilo-visual Specification

## Purpose

Que todas las secciones de Changuito se vean y se muevan como una sola app: un juego de iconos, una letra para las cifras, colores con significado, movimiento con límites y el mismo encabezado.

## Requirements

### Requirement: Un solo juego de iconos
La barra, el encabezado, el menú "Más", Inicio y las piezas compartidas SHALL usar iconos del mismo juego, de un color y un grosor, y SHALL NOT usar emojis como iconos. Una pantalla que todavía tiene emojis SHALL NOT sumar nuevos. Un icono sin texto al lado SHALL tener un nombre accesible en su botón.

#### Scenario: La barra
- **WHEN** la persona mira la barra de abajo
- **THEN** ve iconos de línea del mismo grosor, y el de la sección abierta con el color de la marca

#### Scenario: Un emoji nuevo
- **WHEN** alguien agrega un emoji como icono en una pantalla que ya no tiene
- **THEN** los tests fallan y dicen en qué archivo

### Requirement: Las cifras protagonistas
Los precios y ahorros destacados SHALL usar la letra de cartel, con dígitos del mismo ancho y formato `$ 23.400`, sin partirse en dos renglones. Las palabras SHALL NOT usarla. Si la letra no carga, la cifra SHALL verse completa con la de respaldo.

#### Scenario: Cifra larga en un teléfono chico
- **GIVEN** un teléfono de 360 px de ancho y un ahorro de $ 123.400
- **WHEN** la persona abre Inicio
- **THEN** ve la cifra entera en un renglón, sin desplazamiento horizontal

### Requirement: Color con significado
El verde lima SHALL usarse para el ahorro, los descuentos y la acción principal sobre fondo violeta u oscuro, y SHALL NOT ser color de texto sobre fondo claro. La marca SHALL ser un violeta pleno, sin degradé. Todo texto SHALL tener un contraste de 4,5:1 o más, en claro y en oscuro.

#### Scenario: Ahorro sobre fondo claro
- **WHEN** un ahorro se muestra sobre una tarjeta blanca
- **THEN** va en el verde de ahorro y no en lima

### Requirement: Movimiento medido
Cada pantalla SHALL tener como mucho un efecto protagonista. Los movimientos SHALL durar hasta 300 ms, y hasta 500 ms los de una capa que ocupa la pantalla, salvo lo permitido en Comunidad. Las promos destacadas de Inicio SHALL poder caer y rebotar en hasta 1 segundo al aparecer y al cambiar de súper. Las listas para recorrer precios SHALL NOT moverse solas, rebotar ni inclinarse. Con "Reducir movimiento" SHALL mostrarse el estado final sin desplazamientos. Ninguna animación SHALL impedir tocar.

#### Scenario: Reducir movimiento
- **GIVEN** el teléfono tiene "Reducir movimiento"
- **WHEN** la persona abre una promo de Inicio
- **THEN** la ficha aparece completa, sin crecer

#### Scenario: Cambiar de súper con "Reducir movimiento"
- **GIVEN** el teléfono tiene "Reducir movimiento"
- **WHEN** la persona toca otro súper
- **THEN** la promo nueva aparece en su lugar, sin caer

#### Scenario: Agregar mientras rebota
- **WHEN** la persona toca "Agregar" antes de que la promo termine de rebotar
- **THEN** se agrega en el momento

#### Scenario: Recorrer todas las promos
- **WHEN** la persona baja por las promos de Carrefour
- **THEN** las tarjetas están quietas y solo se hunden apenas al tocarlas

### Requirement: Encabezado igual en todas las secciones
En el celular, el encabezado SHALL tener la zona a la izquierda y "Más" a la derecha, en el mismo lugar en todas las secciones. En Inicio SHALL ir sobre el violeta de la marca.

#### Scenario: Cambiar de sección
- **WHEN** la persona pasa de Inicio a Gastos y a Fitness
- **THEN** la zona y "Más" no cambian de lugar

### Requirement: Movimiento en Comunidad
En Comunidad, la pared de elegidos SHALL poder moverse sola mientras se ve, y SHALL ser lo único que se mueve sin que la persona toque algo. El premio de un desafío SHALL poder armarse por piezas, con rebote, en hasta 1,2 segundos, una vez por apertura. La confirmación de un video sumado SHALL durar hasta 1,5 segundos.

#### Scenario: Comunidad con "Reducir movimiento"
- **GIVEN** el teléfono tiene "Reducir movimiento"
- **WHEN** la persona entra a Comunidad y abre un desafío
- **THEN** la pared está quieta y el premio aparece armado

#### Scenario: Volver mientras se arma el premio
- **WHEN** la persona toca "Volver" antes de que el premio termine de armarse
- **THEN** el desafío se cierra en el momento
