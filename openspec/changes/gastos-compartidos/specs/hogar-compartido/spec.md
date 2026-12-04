# Spec Delta

## Purpose
Compartir Mis gastos entre las personas de un hogar, cada una con su cuenta. La app sabe quién pagó cada gasto y cuánto le debe un miembro a otro, sin mantener un Excel a mano.

## ADDED Requirements

### Requirement: Crear un hogar
Una persona con cuenta SHALL poder crear un hogar desde Mis gastos. El nombre de cada miembro SHALL salir de su cuenta y SHALL poder cambiarse. Al crearlo, la persona SHALL elegir si suma al hogar los gastos que ya tiene. Una persona SHALL estar en un solo hogar a la vez.

#### Scenario: Crear con los gastos anteriores
- **GIVEN** Rodrigo tiene 12 gastos en su cuenta
- **WHEN** crea un hogar y elige sumarlos
- **THEN** los 12 gastos quedan en el hogar con "Pagó Rodrigo"

#### Scenario: Crear sin lo anterior
- **WHEN** elige no sumarlos
- **THEN** el hogar empieza vacío, y esos gastos quedan como personales, visibles solo para él

### Requirement: Invitar con un código de un solo uso
Un miembro SHALL poder generar una invitación como link y QR. La invitación SHALL:
- servir para una sola persona;
- vencer a los 7 días;
- poder anularse antes.

Un código vencido, usado o anulado SHALL no dar acceso.

#### Scenario: Invitación usada
- **GIVEN** Sofía ya se sumó con una invitación
- **WHEN** otra persona abre el mismo link
- **THEN** la app dice que la invitación ya se usó y que pida una nueva

### Requirement: Sumarse a un hogar
Abrir una invitación válida SHALL mostrar "¿Te sumás al hogar de Rodrigo?". Si la persona no tiene sesión, SHALL pedirle que inicie sesión con Google o con Apple. Al aceptar, SHALL traer los gastos del hogar y SHALL preguntar si suma sus gastos anteriores. Si ya estaba en otro hogar, SHALL avisarle que va a salir de ese.

#### Scenario: Sofía se suma
- **GIVEN** el hogar de Rodrigo tiene 12 gastos
- **WHEN** Sofía abre la invitación, inicia sesión con Apple y acepta
- **THEN** ve los 12 gastos y a Rodrigo como miembro, y Rodrigo la ve a ella en la sincronización siguiente

### Requirement: Solo los miembros ven el hogar
La API SHALL entregar y aceptar gastos de un hogar solo a cuentas que son miembros de ese hogar. Una cuenta que no es miembro, o que fue sacada, SHALL recibir una respuesta sin acceso y ningún dato.

#### Scenario: Una cuenta ajena
- **WHEN** una cuenta que no es miembro pide los gastos de un hogar
- **THEN** la API responde que no tiene acceso y no devuelve nada

### Requirement: Los teléfonos del hogar ven lo mismo
Cargar, editar o borrar un gasto en un teléfono del hogar SHALL llegar a los demás sin ningún paso manual. Cada teléfono SHALL sincronizar en estos momentos:
- al abrir Mis gastos;
- después de cada cambio;
- al volver a la app;
- cada minuto mientras Mis gastos está a la vista.

Si dos teléfonos editan el mismo gasto, SHALL quedar el último cambio que llegó al servidor.

#### Scenario: Un ticket nuevo llega al otro teléfono
- **WHEN** Sofía guarda un ticket de Día por $ 18.400
- **THEN** Rodrigo lo ve en su Mis gastos, a lo sumo un minuto después, sin tocar nada

#### Scenario: Un borrado llega al otro teléfono
- **WHEN** Rodrigo borra un gasto del hogar
- **THEN** ese gasto desaparece del teléfono de Sofía en la sincronización siguiente

### Requirement: Funciona sin conexión
Cada teléfono SHALL guardar su copia de los gastos. Sin conexión, SHALL mostrarlos y SHALL dejar cargar gastos nuevos, marcados "sin subir". Al volver la conexión, SHALL subirlos sin duplicar. Si la sincronización falla, SHALL decirlo sin perder lo cargado.

#### Scenario: Cargar en el súper sin señal
- **GIVEN** Sofía no tiene conexión
- **WHEN** anota un gasto de $ 9.000
- **THEN** lo ve en su mes marcado "sin subir", y al volver la conexión se sube una sola vez y Rodrigo lo ve

### Requirement: Quién pagó y cómo se reparte
Cada gasto del hogar SHALL decir quién lo pagó y cómo se reparte. Por defecto, SHALL pagarlo quien lo carga y repartirse en partes iguales entre los miembros. Al cargar o editar, la persona SHALL poder elegir quién pagó y el reparto:
- en partes iguales;
- todo para un miembro;
- en porcentajes que sumen 100.

#### Scenario: Gasto por defecto
- **WHEN** Rodrigo carga un ticket de $ 30.000 en un hogar de dos
- **THEN** el gasto dice "Pagó Rodrigo · mitad y mitad"

#### Scenario: Reparto que no suma 100
- **WHEN** Sofía pone 70 % y 20 %
- **THEN** la app no deja guardar y dice que el reparto tiene que sumar 100 %

### Requirement: Saldo entre los miembros
El hogar SHALL mostrar el saldo acumulado entre los miembros:
- quien pagó un gasto suma su total;
- cada miembro resta su parte;
- los pagos entre miembros pasan de uno a otro.

Con dos miembros, SHALL decirlo en una frase: "Sofía le debe $ 12.300 a Rodrigo". Con más, SHALL listar la menor cantidad de pagos que deja a todos en cero. Si las cuentas cierran, SHALL decir "Están a mano".

#### Scenario: Saldo de dos
- **GIVEN** Rodrigo pagó $ 40.000 y Sofía $ 15.400, todo mitad y mitad
- **WHEN** abren Mis gastos
- **THEN** los dos ven "Sofía le debe $ 12.300 a Rodrigo"

#### Scenario: Saldo de tres
- **GIVEN** en un hogar de tres, Ana pagó $ 30.000, y Beto y Caro nada, en partes iguales
- **WHEN** miran el saldo
- **THEN** ven "Beto le paga $ 10.000 a Ana" y "Caro le paga $ 10.000 a Ana"

### Requirement: Saldo del mes
Además del acumulado, el hogar SHALL mostrar el saldo del mes elegido: solo los gastos de ese mes, sin los pagos entre miembros, con cuánto puso cada uno, cuánto le tocaba y la misma frase que el acumulado. El mes SHALL cambiarse como en el resto de Mis gastos. "Saldamos" SHALL saldar el acumulado.

#### Scenario: Diciembre y lo que venía de antes
- **GIVEN** de noviembre Sofía le debía $ 5.000 a Rodrigo, y en diciembre Rodrigo pagó $ 40.000 y Sofía $ 15.400, todo mitad y mitad
- **WHEN** miran diciembre
- **THEN** el mes dice "Rodrigo puso $ 40.000 y Sofía $ 15.400; a cada uno le tocaba $ 27.700" y "Sofía le debe $ 12.300 a Rodrigo", y el acumulado dice "Sofía le debe $ 17.300 a Rodrigo"

#### Scenario: Saldar no cambia el mes
- **WHEN** Sofía salda los $ 17.300
- **THEN** el acumulado dice "Están a mano" y el saldo de diciembre sigue igual

### Requirement: Saldamos
Junto al saldo, SHALL haber un botón "Saldamos" que anota un pago entre miembros por el monto del saldo, que se puede cambiar. El pago SHALL contar en el saldo y SHALL aparecer en los movimientos. No SHALL contar como gasto en ningún total, rubro ni análisis.

#### Scenario: Saldar
- **GIVEN** el saldo dice "Sofía le debe $ 12.300 a Rodrigo"
- **WHEN** Sofía toca "Saldamos" y confirma $ 12.300
- **THEN** los dos ven "Están a mano", el total del mes no cambia y los movimientos dicen "Sofía le pagó $ 12.300 a Rodrigo"

### Requirement: Sacar a un miembro y salir
Cualquier miembro SHALL poder:
- sacar a otro miembro, después de confirmarlo;
- salir del hogar.

Quien sale o es sacado SHALL dejar de ver el hogar desde su sincronización siguiente. Los gastos que cargó SHALL quedarle en su cuenta como personales, y también SHALL seguir en el hogar para que el saldo no cambie.

#### Scenario: Salir
- **WHEN** Sofía toca "Salir del hogar" y confirma
- **THEN** deja de ver los gastos de Rodrigo, conserva los suyos como personales, y Rodrigo sigue viendo el hogar con el saldo intacto

### Requirement: Borrar el hogar
Cualquier miembro SHALL poder borrar el hogar después de confirmarlo. Borrarlo SHALL eliminar del servidor los gastos del hogar y los pagos entre miembros. Cada miembro SHALL conservar en su cuenta, como personales, los gastos que cargó, y SHALL ver un aviso en la sincronización siguiente.

#### Scenario: Borrar
- **WHEN** Rodrigo borra el hogar y confirma
- **THEN** el servidor ya no tiene el hogar, y Sofía ve "El hogar se borró; tus gastos quedaron en tu cuenta"

### Requirement: Topes de la nube
La API SHALL limitar:
- los miembros por hogar;
- los gastos por cuenta y por hogar;
- el tamaño de cada gasto;
- las invitaciones por día;
- los pedidos por cuenta por hora;
- las lecturas y escrituras totales por día, por debajo de la capa gratis del almacenamiento.

Pasado un tope, SHALL responder con un motivo que la app muestre en palabras simples, sin perder lo guardado en el teléfono. Cada tope SHALL definirse en un solo lugar.

#### Scenario: Tope diario del servicio
- **GIVEN** el servicio llegó al tope de escrituras del día
- **WHEN** un teléfono intenta subir un gasto
- **THEN** la app dice que la sincronización se reanuda mañana, el gasto queda "sin subir" y se sube en el primer intento después del tope
