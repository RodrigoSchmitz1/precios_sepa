# Spec Delta

## ADDED Requirements

### Requirement: Lo que la página dice de la cuenta y el hogar
La página de privacidad SHALL tener una sección "Tu cuenta y tu hogar" que diga:
- que sin cuenta los gastos no salen del teléfono;
- que con una cuenta los gastos se guardan en el servidor de Changuito y solo los ven la persona y los miembros de su hogar;
- qué datos de Google o de Apple se reciben: nombre, mail y un identificador;
- que cualquier miembro puede sacar a otro o borrar el hogar.

Mientras el interruptor esté apagado, la sección SHALL decir que la función todavía no está activa.

#### Scenario: Leer la sección
- **WHEN** alguien lee la sección "Tu cuenta y tu hogar" de `/privacidad`
- **THEN** lee que con cuenta los gastos se guardan en el servidor, que solo los ve su hogar y qué datos se reciben de Google o de Apple

### Requirement: Dónde se guardan los datos de la cuenta y cómo se borran
La sección "Tu cuenta y tu hogar" SHALL decir:
- dónde se guardan los datos: Google Cloud, en Estados Unidos;
- que "Borrar mi cuenta" borra la cuenta y sus gastos, en el momento o en menos de 30 días;
- que una cuenta sin uso durante 2 años se borra sola.

#### Scenario: Plazos
- **WHEN** alguien lee la sección "Tu cuenta y tu hogar"
- **THEN** lee dónde se guardan los datos, cómo borrar la cuenta y que una cuenta sin uso se borra a los 2 años

### Requirement: Lo que la página dice de los estudios
La página de privacidad SHALL tener una sección "Estudios de Changuito" que diga:
- que sumar los gastos a los estudios es opcional, se acepta aparte y se puede retirar;
- que las empresas reciben solo informes agregados, nunca datos de una persona;
- que cada número publicado reúne al menos el mínimo de hogares definido;
- que el consentimiento queda registrado con la fecha y la versión del texto.

#### Scenario: Leer la sección de estudios
- **WHEN** alguien lee la sección "Estudios de Changuito"
- **THEN** lee que es opcional, que se puede retirar y que las empresas reciben solo informes agregados

## MODIFIED Requirements

### Requirement: Página de privacidad
El sitio SHALL tener una página `/privacidad` que diga quién es el responsable y su contacto, y que explique:
- qué datos quedan solo en el teléfono;
- qué pasa con las fotos de tickets;
- qué pasa con la cuenta y el hogar;
- los estudios;
- cómo funcionan los datos anónimos;
- qué registran los servidores y por cuánto tiempo;
- cómo pedir acceso, rectificación o supresión.

SHALL incluir la leyenda de la AAIP como órgano de control. Lo que todavía esté apagado SHALL decir que todavía no está activo.

#### Scenario: Leer la página
- **WHEN** alguien abre `/privacidad`
- **THEN** ve el nombre del responsable, el mail de contacto, las secciones de teléfono, fotos, cuenta y hogar, estudios, datos anónimos, registros del servidor y derechos, y la leyenda de la AAIP
