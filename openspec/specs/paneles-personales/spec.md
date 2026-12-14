# paneles-personales Specification

## Purpose

Fijar el lenguaje visual común de las pantallas que muestran datos del propio usuario (Mis gastos, Tarjeta y las que vengan), para que se vean como una herramienta moderna y pareja y no como formularios sueltos.

## Requirements

### Requirement: Panel principal con la cifra que importa
Cada pantalla personal SHALL abrir con un panel principal que muestre una sola cifra grande, una frase que la explica en una línea y, debajo, como máximo cuatro indicadores en mosaico. La cifra SHALL animarse desde cero hasta su valor en menos de 900 ms la primera vez que se ve en la sesión.

#### Scenario: Abrir Mis gastos con datos
- **GIVEN** el usuario tiene gastos en diciembre
- **WHEN** abre Mis gastos
- **THEN** ve el total del mes como cifra grande, que llega a su valor en menos de 900 ms, con una frase de una línea y hasta cuatro indicadores

### Requirement: Movimiento reducido
Si el sistema pide reducir el movimiento, las pantallas personales SHALL mostrar las cifras y los gráficos en su estado final, sin animaciones de entrada.

#### Scenario: iPhone con "Reducir movimiento"
- **GIVEN** el teléfono tiene activado "Reducir movimiento"
- **WHEN** el usuario abre Mis gastos o Tarjeta
- **THEN** las cifras y los gráficos aparecen en su valor final, sin contar ni crecer

### Requirement: Una frase por bloque
Cada bloque de una pantalla personal SHALL tener un título y como máximo una frase de texto corrido, más su gráfico o su lista. Las explicaciones largas SHALL ir detrás de un "¿Cómo se calcula?" plegado.

#### Scenario: Bloque de inflación sin datos suficientes
- **GIVEN** el usuario tiene tickets de un solo mes
- **WHEN** ve el bloque de su inflación
- **THEN** lee una sola línea que dice qué falta y no un párrafo

### Requirement: Carga y vacío con forma
Mientras una pantalla personal espera datos de la API, SHALL mostrar esqueletos con la forma del contenido, no un texto "Cargando". Un bloque sin datos SHALL plegarse en una línea con lo que hay que hacer para llenarlo.

#### Scenario: Bloque vacío
- **GIVEN** el usuario no anotó con qué pagó ninguna compra
- **WHEN** abre Mis gastos
- **THEN** "Con qué pagaste" ocupa una sola línea con la acción para completarlo

### Requirement: Legible y tocable en el celular
Los paneles SHALL verse a 375 px sin desplazamiento horizontal, con contraste AA en el texto sobre el panel oscuro y con objetivos táctiles de al menos 24 px.

#### Scenario: Panel en un iPhone chico
- **GIVEN** una pantalla de 375 px
- **WHEN** se muestra el panel principal con cuatro indicadores
- **THEN** ningún elemento se sale del ancho y los textos tienen contraste AA
