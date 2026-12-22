# compartir-mi-ahorro Specification

## Purpose

Que la persona pueda contarle a alguien, con una imagen para WhatsApp, cuánto ahorró este mes con Changuito, ofrecida solo cuando el dato vale la pena y sin dato personal alguno.

## Requirements

### Requirement: La imagen dice cuánto ahorraste este mes
La imagen de ahorro SHALL poder mostrar el total del mes: "Ahorré $ X en <mes> con Changuito", con la marca, el mes y el año y el enlace del sitio. El total SHALL ser el que muestra Tu mes para ese mes, calculado con el mismo cálculo que la pantalla, sin gastos de ejemplo. La imagen SHALL armarse en el teléfono, sin pedir nada a la API.

#### Scenario: Imagen de diciembre
- **GIVEN** el ahorro de los gastos de diciembre suma $ 38.400
- **WHEN** la persona comparte la imagen del mes de diciembre de 2026
- **THEN** la imagen dice "Ahorré", "$ 38.400", "en diciembre 2026" y el enlace de Changuito

#### Scenario: Mismo número que la pantalla
- **GIVEN** Tu mes muestra $ 38.400 de ahorro para diciembre
- **WHEN** se arma la imagen del mes
- **THEN** la cifra de la imagen es $ 38.400

#### Scenario: Reintegro marcado como no recibido
- **GIVEN** un reintegro de $ 2.000 marcado como no recibido
- **WHEN** se arma la imagen del mes
- **THEN** esos $ 2.000 no están en la cifra

### Requirement: La imagen no lleva datos personales
La imagen SHALL contener solo: el nombre Changuito, la frase, la cifra en pesos, el mes y el año, y el enlace del sitio. NO SHALL contener nombres, gastos individuales, productos, supermercados, cadenas, bancos, tarjetas, zona, ubicación ni la cifra de lo que se gastó. El texto que acompaña al compartirla SHALL ser solo el enlace.

#### Scenario: Una persona con tickets de varias cadenas
- **GIVEN** la persona tiene tickets de Carrefour y Coto, promos de Galicia y la zona Palermo
- **WHEN** comparte la imagen del mes
- **THEN** la imagen y el texto que la acompaña no nombran ninguna de esas cadenas, el banco ni la zona

#### Scenario: Metadatos del archivo
- **WHEN** se genera el archivo de la imagen
- **THEN** es un PNG dibujado desde cero, con un nombre fijo, sin la hora ni nada de la persona

### Requirement: Cuándo se ofrece compartir
La app SHALL ofrecer compartir el ahorro solo cuando el total que se va a mostrar llega a un mínimo, una única constante que leen la lógica, el texto de la pantalla y los tests. Con menos del mínimo, SHALL no ofrecerlo ni mostrar un botón que lleve a una imagen vacía. La oferta SHALL ser una línea y un botón dentro de la pantalla, sin ventanas que tapen ni se interpongan en lo que la persona estaba haciendo.

#### Scenario: Ahorro bajo
- **GIVEN** el mes suma $ 1.200 de ahorro y el mínimo es $ 5.000
- **WHEN** se cierra el mes
- **THEN** no se ofrece compartir

#### Scenario: Ahorro que llega
- **GIVEN** el mes suma $ 38.400 y el mínimo es $ 5.000
- **WHEN** se cierra el mes
- **THEN** se ofrece compartir

### Requirement: Al cerrar el mes
Del día 1 al 5 de cada mes, Tu mes SHALL mostrar arriba una línea con el total del mes anterior ("Cerraste noviembre ahorrando $ 38.400") y el botón "Compartir", si ese total llega al mínimo. Pasado el día 5, SHALL no mostrarla. La persona SHALL poder descartarla con "Ahora no", y SHALL no volver a aparecer para ese mes. Sin gastos reales en el mes anterior, SHALL no aparecer.

#### Scenario: Primer día del mes
- **GIVEN** noviembre sumó $ 38.400 de ahorro y hoy es 2 de diciembre
- **WHEN** la persona abre Tu mes
- **THEN** lee "Cerraste noviembre ahorrando $ 38.400" con "Compartir" y "Ahora no"

#### Scenario: Ya pasaron los días
- **GIVEN** noviembre sumó $ 38.400 y hoy es 9 de diciembre
- **WHEN** la persona abre Tu mes
- **THEN** no ve la línea de cierre

#### Scenario: Ahora no
- **WHEN** la persona toca "Ahora no" y vuelve a abrir Tu mes ese mismo mes
- **THEN** la línea de cierre no aparece

#### Scenario: Mes anterior sin gastos
- **GIVEN** la persona no cargó gastos en noviembre
- **WHEN** abre Tu mes el 2 de diciembre
- **THEN** no ve la línea de cierre

### Requirement: Sin juego
Ninguna parte de compartir el ahorro SHALL mostrar rachas, niveles, insignias, puntajes, cuenta regresiva, confeti ni mensajes que presionen ("no pierdas", "compartí ya"). La oferta SHALL decirse una sola vez por cierre de mes, y SHALL NOT aparecer al guardar un ticket.

#### Scenario: La oferta no insiste
- **GIVEN** la persona descartó la oferta del cierre de noviembre
- **WHEN** vuelve a abrir Tu mes
- **THEN** esa oferta no aparece otra vez

#### Scenario: Ticket con mucho ahorro
- **GIVEN** un ticket con $ 7.200 de ahorro
- **WHEN** la persona lo guarda
- **THEN** el resultado no ofrece compartir

### Requirement: Compartir en un toque, sin error si se cancela
El botón SHALL abrir el menú de compartir del teléfono con la imagen. Donde el navegador no pueda compartir archivos, SHALL descargar la imagen y avisar "Imagen descargada". Si la persona cierra el menú, SHALL no mostrar ningún error. Si no se pudo armar la imagen, SHALL decirlo en una frase.

#### Scenario: iPhone con menú nativo
- **GIVEN** el navegador puede compartir archivos
- **WHEN** la persona toca "Compartir"
- **THEN** se abre el menú del teléfono con la imagen y el enlace

#### Scenario: Navegador sin menú
- **GIVEN** el navegador no puede compartir archivos
- **WHEN** toca "Compartir"
- **THEN** se descarga la imagen y ve "Imagen descargada"

#### Scenario: Cancelar
- **WHEN** la persona cierra el menú de compartir sin elegir
- **THEN** la pantalla queda como estaba, sin mensajes
