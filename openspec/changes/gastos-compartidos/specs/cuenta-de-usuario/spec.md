# Spec Delta

## Purpose
Cuenta de Changuito con Google o con Apple, para guardar los gastos en la nube y compartirlos con el hogar. Lo que no la necesita sigue sin cuenta. El borrado de la cuenta y el consentimiento para los estudios quedan bajo control de la persona.

## ADDED Requirements

### Requirement: Iniciar sesión con Google o con Apple
La app SHALL ofrecer "Continuar con Google" y "Continuar con Apple", con la misma jerarquía visual. No SHALL pedir contraseña ni crear una propia. Si el inicio de sesión falla o se cancela, la app SHALL seguir como estaba, sin cuenta.

#### Scenario: Iniciar sesión
- **WHEN** Rodrigo toca "Continuar con Google" y elige su cuenta
- **THEN** la app muestra su nombre en la sección Cuenta, y Mis gastos ofrece guardar en la nube

#### Scenario: Cancelar
- **WHEN** la persona cierra la ventana de Google sin elegir cuenta
- **THEN** la app sigue sin cuenta y no muestra un error

### Requirement: Qué pide cuenta y qué no
Buscar precios, las promos, Mi lista, Tu canasta, la inflación y Mis gastos en el teléfono SHALL funcionar sin cuenta. La cuenta SHALL pedirse solo para guardar los gastos en la nube y para el hogar compartido. Ninguna pantalla SHALL bloquear la app con un pedido de cuenta al abrirla.

#### Scenario: Primera visita
- **WHEN** alguien abre la app por primera vez
- **THEN** puede buscar un producto y cargar un ticket sin iniciar sesión

#### Scenario: Compartir pide cuenta
- **WHEN** una persona sin cuenta toca "Compartir con mi hogar"
- **THEN** la app le explica que hace falta una cuenta y le ofrece Google o Apple

### Requirement: Subir los gastos que ya estaban en el teléfono
Al iniciar sesión por primera vez en un teléfono con gastos guardados, la app SHALL preguntar si los sube a la cuenta. Si la persona dice que no, esos gastos SHALL quedar en el teléfono marcados "solo en este teléfono".

#### Scenario: Subirlos
- **GIVEN** el teléfono tiene 12 gastos
- **WHEN** la persona inicia sesión y elige subirlos
- **THEN** los 12 gastos quedan en su cuenta y aparecen en otro teléfono donde inicie sesión

### Requirement: Cerrar sesión
La persona SHALL poder cerrar la sesión. Al cerrarla, la app SHALL preguntar si deja una copia de los gastos en el teléfono o la borra. La cuenta y sus datos en el servidor SHALL seguir intactos.

#### Scenario: Cerrar sesión sin dejar copia
- **WHEN** Sofía cierra la sesión y elige no dejar copia
- **THEN** el teléfono queda sin gastos, y al volver a iniciar sesión los recupera

### Requirement: Borrar mi cuenta
La sección Cuenta SHALL ofrecer "Borrar mi cuenta", con una confirmación que explique lo que se borra. Al confirmar, el servidor SHALL borrar:
- la cuenta;
- los gastos de la persona;
- su consentimiento;
- su pertenencia a hogares.

El borrado SHALL completarse en el momento o, si no se puede, en menos de 30 días. La app SHALL decir cuál de los dos pasó.

#### Scenario: Borrar la cuenta
- **WHEN** Sofía toca "Borrar mi cuenta" y confirma
- **THEN** su sesión se cierra y sus datos ya no están en el servidor

### Requirement: Borrar la cuenta de un miembro del hogar
Si quien borra la cuenta está en un hogar:
- los gastos que cargó SHALL borrarse;
- los gastos que cargaron otros SHALL quedar en el hogar, con "ex miembro" en lugar de su nombre;
- el saldo de los demás miembros SHALL seguir cerrando.

#### Scenario: El hogar después del borrado
- **GIVEN** Sofía está en el hogar de Rodrigo
- **WHEN** borra su cuenta
- **THEN** Rodrigo ve "ex miembro" donde decía Sofía, y el saldo sigue cerrando

### Requirement: Consentimiento para los estudios
La sección Cuenta SHALL ofrecer, aparte del inicio de sesión, la opción "Sumar mis gastos a los estudios de Changuito":
- apagada por defecto;
- con un texto que explique para qué se usan los datos: informes agregados para empresas, sin datos de ninguna persona y con un mínimo de hogares por cada número;
- con un link a la página de privacidad.

No aceptarlo no SHALL limitar ninguna función. La persona SHALL poder retirarlo cuando quiera.

#### Scenario: Iniciar sesión no implica aceptar
- **WHEN** alguien inicia sesión por primera vez
- **THEN** la opción de los estudios aparece apagada, y Mis gastos funciona completo

#### Scenario: Retirarlo
- **GIVEN** Rodrigo aceptó los estudios
- **WHEN** apaga la opción
- **THEN** desde ese momento sus gastos no entran en ningún estudio nuevo

### Requirement: Registro del consentimiento
Cada vez que la persona acepta o retira el consentimiento, el servidor SHALL registrar la fecha, la versión del texto que vio y la decisión. Si el texto cambia de versión, la app SHALL pedir el consentimiento de nuevo antes de usar sus gastos con el texto nuevo.

#### Scenario: Texto nuevo
- **GIVEN** Rodrigo aceptó la versión 1 del texto
- **WHEN** se publica la versión 2
- **THEN** la app le muestra el texto nuevo, y sus gastos no se usan con la versión 2 hasta que la acepte

### Requirement: Interruptor de cuentas
Las cuentas y todo lo que depende de ellas SHALL funcionar solo con el interruptor del servicio prendido. Apagado, la app SHALL no ofrecer iniciar sesión, y la API SHALL responder que la función no está activa.

#### Scenario: Apagado
- **GIVEN** el interruptor está apagado
- **WHEN** alguien abre Mis gastos
- **THEN** no ve opciones de cuenta ni de hogar, y Mis gastos funciona como antes

### Requirement: La cuenta no consulta BigQuery
Iniciar sesión, sincronizar, borrar la cuenta y registrar el consentimiento SHALL no disparar ninguna consulta a BigQuery ni escribir en BigQuery.

#### Scenario: Sincronizar
- **WHEN** un teléfono con cuenta sube y trae gastos
- **THEN** no se ejecuta ningún trabajo de BigQuery
