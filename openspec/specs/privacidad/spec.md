# privacidad Specification

## Purpose
Informar en palabras simples qué pasa con los datos en Changuito, quién es el responsable y cómo ejercer los derechos, como pide la Ley 25.326.

## Requirements

### Requirement: Página de privacidad
El sitio SHALL tener una página `/privacidad` que diga quién es el responsable y su contacto, qué datos quedan solo en el teléfono, qué pasa con las fotos de tickets, cómo funcionan los datos anónimos, qué registran los servidores y por cuánto tiempo, y cómo pedir acceso, rectificación o supresión, con la leyenda de la AAIP como órgano de control. Lo que todavía esté apagado SHALL decir que todavía no está activo.

#### Scenario: Leer la página
- **WHEN** alguien abre `/privacidad`
- **THEN** ve el nombre del responsable, el mail de contacto, las secciones de teléfono, fotos, datos anónimos, registros del servidor y derechos, y la leyenda de la AAIP

### Requirement: Lo que la página dice de la foto del ticket
La sección de fotos SHALL decir que las lee Google Gemini en Estados Unidos, que Changuito no las guarda, que Google puede conservarlas hasta 55 días solo para detectar abusos, que es solo para mayores de 18 y que los datos personales se descartan.

#### Scenario: Lo que pasa con la foto
- **WHEN** alguien lee la sección de fotos
- **THEN** lee que Changuito no guarda la foto y que Google puede conservarla hasta 55 días para detectar abusos, sin la frase "no se guarda en ningún lado"

### Requirement: Se llega desde todo el sitio
La página SHALL estar enlazada desde el pie de página y desde el menú Más del celular.

#### Scenario: Desde el celular
- **WHEN** el usuario abre el menú Más
- **THEN** ve "Privacidad"

### Requirement: Tu compra no viaja en la dirección
Ningún pedido de la app a la API SHALL llevar en la dirección (la URL) la lista de productos de la persona junto con su zona: esos datos SHALL ir en el cuerpo de un `POST`, que no queda en los registros del servidor. Las promos de los productos de la lista SHALL pedirse con `POST /api/promos/productos`.

#### Scenario: Las promos de la lista
- **GIVEN** el usuario tiene 12 productos en la lista y la zona es Palermo
- **WHEN** Mi compra pide las promos cerca de esos productos
- **THEN** el pedido es un `POST` con los productos y la zona en el cuerpo, y la dirección no los incluye

### Requirement: Lo que la página dice de la tarjeta de crédito
`/privacidad` SHALL tener una sección sobre la tarjeta de crédito que diga que los consumos anotados quedan solo en ese teléfono, que no se mandan a ningún servidor y que no se pide el número de la tarjeta.

#### Scenario: Leer la sección
- **WHEN** alguien abre `/privacidad`
- **THEN** lee que los consumos con tarjeta quedan solo en el teléfono y que no se pide el número de la tarjeta

### Requirement: Lo que la página dice de los gastos especiales
`/privacidad` SHALL tener una sección sobre los gastos especiales que diga: que se guardan en el servidor de Changuito (Firestore de Google, en Estados Unidos) los nombres de los participantes y los gastos que anotan; que los ve y los edita cualquiera que tenga el link; que no se piden cuenta, mail ni teléfono; y que se borran a los 180 días sin uso.

#### Scenario: Leer la sección
- **WHEN** alguien abre `/privacidad`
- **THEN** lee qué se guarda de un gasto especial, que quien tiene el link lo ve y que se borra a los 180 días sin uso

### Requirement: Lo que la página dice de la comparación de cada ticket
La página de privacidad SHALL decir que la comparación de cada ticket con los súper de la zona se guarda junto con ese gasto, que con cuenta se copia a la cuenta como el resto del gasto, y que se borra al borrar el gasto.

#### Scenario: Leer sobre el ahorro
- **WHEN** alguien lee la sección de Tu mes en la página de privacidad
- **THEN** encuentra qué se guarda de cada ticket y cómo borrarlo

### Requirement: Lo que la página dice del dictado
La página de privacidad SHALL tener una sección sobre el dictado de la lista. SHALL decir:
- que la voz la pasa a texto el navegador del teléfono: Chrome usa servidores de Google y Safari los de Apple, con sus propias políticas;
- que Changuito no recibe ni guarda audio, solo el texto, que se usa para buscar los productos y no queda registrado;
- que el micrófono escucha solo mientras el botón está activo.

#### Scenario: Leer qué pasa con la voz
- **WHEN** alguien lee la sección de dictado
- **THEN** lee que Changuito recibe solo el texto y que la voz la procesa el navegador, con Google en Chrome y Apple en Safari

### Requirement: Lo que la página dice de la lista compartida
`/privacidad` SHALL decir, en la sección de la cuenta y el hogar, que con una cuenta la lista se guarda en el servidor de Changuito (Firestore de Google, en Estados Unidos), con cada producto, su cantidad, si está tachado y quién lo cambió por última vez; que la ven y la cambian los miembros del hogar; y que sin cuenta la lista queda solo en el navegador.

#### Scenario: Leer la sección
- **WHEN** alguien abre `/privacidad`
- **THEN** lee que, con cuenta, la lista se guarda en el servidor y la ven los miembros del hogar, y que sin cuenta queda solo en el navegador

### Requirement: Lo que la página dice de dictar un gasto
La sección sobre el dictado SHALL decir que también se puede dictar un gasto compartido, que la voz la pasa a texto el navegador y que Changuito guarda solo el monto y la descripción que la persona confirma.

#### Scenario: Leer la sección
- **WHEN** alguien lee la sección de dictado
- **THEN** lee que de un gasto dictado se guarda lo que confirmó, y no el audio

### Requirement: Lo que la página dice de tus marcas
La página de privacidad SHALL decir que las marcas seguidas quedan en el teléfono y viajan solo para buscar sus ofertas, igual que los productos que se compran seguido para reconocer su marca, sin guardarse. SHALL decir que un pedido de desafío guarda la marca, la fecha y un número al azar, que no se sabe de quién es, que a la marca se le muestra solo la cantidad, y cómo deshacerlo. Mientras Comunidad esté apagada, SHALL decir que todavía no está activa.

#### Scenario: Leer sobre los pedidos
- **WHEN** alguien abre `/privacidad`
- **THEN** encuentra qué se guarda al pedirle un desafío a una marca y qué ve la marca
