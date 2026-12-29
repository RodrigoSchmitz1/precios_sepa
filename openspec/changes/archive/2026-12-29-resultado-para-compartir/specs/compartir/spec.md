## MODIFIED Requirements

### Requirement: Tu lista se puede compartir
Tu lista SHALL tener un botón para compartirla arriba de la lista y otro, "Mandar el resultado", en la tarjeta de la cifra cuando la hay. Los dos SHALL mandar el mismo texto. En el celular SHALL abrir el menú nativo con un texto legible y un link. Donde no hay menú nativo, SHALL copiar el texto y el link juntos y avisarlo. El link SHALL rearmar la misma lista, con los mismos productos y cantidades.

Con zona y al menos una cadena de la zona con la lista completa, el texto SHALL empezar por el resultado:
- cuántos productos son y la zona de quien comparte;
- hasta 3 cadenas de la zona con la lista completa, de la más barata a la más cara, con su total y, desde la segunda, cuánto más sale que la más barata. Los totales SHALL ser los mismos que muestra la pantalla, sin promos bancarias ni de sucursal;
- si en la zona no se consiguen todos los productos, cuántos se compararon de cuántos;
- si una sola cadena de la zona tiene todo, que es la única, sin ahorro;
- la línea "Precios oficiales (SEPA) del <día de la semana> <día> de <mes>" con la fecha de los datos de la cotización, o "de hoy" si esa fecha es hoy en la Argentina.

Después SHALL ir los productos con su cantidad, hasta 10, y "y N más" si son más. Sin zona, o sin una cadena de la zona con todo, el texto no SHALL nombrar una cadena ganadora ni precios: SHALL decir cuántos productos son y listarlos.

#### Scenario: Compartir desde el celular
- **GIVEN** la zona es Lomas de Zamora y hay cadenas con la lista completa
- **WHEN** el usuario comparte la lista o el resultado desde el celular
- **THEN** el menú nativo recibe el texto del resultado y un link a /lista que rearma los mismos productos y cantidades

#### Scenario: Resultado con tres cadenas
- **GIVEN** la zona es Lomas de Zamora, la lista tiene 12 productos y Carrefour ($ 45.300), Día ($ 47.900), Coto ($ 49.100) y Vea ($ 51.000) los tienen todos, con precios del 06/12/2026
- **WHEN** el usuario toca "Mandar el resultado" el 07/12/2026
- **THEN** el texto dice "Mi compra de 12 productos en Lomas de Zamora", "Carrefour $ 45.300 (la más barata)", "Día $ 47.900 (+$ 2.600)", "Coto $ 49.100 (+$ 3.800)", no nombra a Vea y dice "Precios oficiales (SEPA) del domingo 6 de diciembre"

#### Scenario: Precios de hoy
- **GIVEN** los datos de la cotización son del día de hoy
- **WHEN** el usuario comparte
- **THEN** la línea dice "Precios oficiales (SEPA) de hoy"

#### Scenario: Faltan productos en la zona
- **GIVEN** 2 de los 12 productos no los informa ninguna cadena cerca
- **WHEN** el usuario comparte
- **THEN** el texto dice "comparando 10 de los 12 productos"

#### Scenario: Una sola cadena con todo
- **GIVEN** en la zona solo Carrefour tiene la lista completa
- **WHEN** el usuario comparte
- **THEN** el texto dice "Solo Carrefour tiene todo cerca: $ 45.300" y no dice cuánto se ahorra

#### Scenario: Sin zona
- **GIVEN** el usuario no eligió zona
- **WHEN** toca "Compartir lista"
- **THEN** el texto dice cuántos productos son, los lista y no nombra ninguna cadena ni precio

#### Scenario: Lista larga
- **GIVEN** la lista tiene 14 productos
- **WHEN** el usuario comparte
- **THEN** el texto lista 10 y termina con "y 4 más", y el link rearma los 14

#### Scenario: Compartir desde la computadora
- **GIVEN** el navegador no tiene menú nativo para compartir
- **WHEN** el usuario toca "Compartir lista"
- **THEN** el texto y el link quedan copiados juntos, y la página avisa que se copió
