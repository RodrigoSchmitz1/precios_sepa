# Spec Delta

## MODIFIED Requirements

### Requirement: Crear un gasto especial
Desde Mis gastos, cualquier persona, con o sin cuenta, SHALL poder crear un gasto especial con su nombre (de 1 a 40 caracteres) y el de quien lo crea (de 1 a 30), que queda como la persona de ese teléfono. SHALL admitir de 1 a 30 participantes, sin nombres repetidos. Al crearlo, SHALL ofrecer mandar el link, y SHALL avisar que quien lo tenga puede ver y anotar gastos.

#### Scenario: Crear un viaje
- **WHEN** Caro escribe "Bariloche", deja "Caro" como su nombre y toca "Crear y mandar el link"
- **THEN** ve el viaje sin gastos, puede mandar el link y lee que quien lo tenga puede ver y anotar

#### Scenario: Nombre repetido
- **WHEN** alguien se suma como "juan" y ya hay un "Juan"
- **THEN** la app no lo suma y dice que ya hay alguien con ese nombre

#### Scenario: No se abre el menú de compartir
- **WHEN** el viaje se crea y el teléfono no deja abrir el menú
- **THEN** ve el viaje con "Mandar el link al grupo", sin ningún error

### Requirement: Sumarse con el link sin cuenta
Abrir el link SHALL mostrar el gasto especial sin pedir cuenta. La primera vez en un teléfono, la app SHALL preguntar quién es la persona: alguien de la lista, con un toque, o uno nuevo con su nombre, mientras no se pase el tope. El teléfono SHALL recordar la respuesta y SHALL poder cambiarla.

#### Scenario: Sofía abre el link
- **WHEN** Sofía abre el link de "Bariloche" y toca "Sofía"
- **THEN** ve cómo queda ella, y la próxima vez entra directo

#### Scenario: Alguien que no estaba
- **WHEN** Pedro toca "No estoy en la lista" y escribe su nombre
- **THEN** Pedro queda como participante y aparece en la lista de todos

### Requirement: Anotar un gasto
Cualquiera con el link SHALL poder anotar un gasto con monto en pesos (con los puntos de miles al tipear), descripción (de 1 a 60 caracteres, escrita o elegida de las sugerencias), fecha (hoy por defecto), quién pagó (la persona del teléfono por defecto) y entre quiénes (todos por defecto, en partes iguales). SHALL decir cuánto le toca a cada uno. SHALL poder editarlo, y borrarlo con confirmación.

#### Scenario: La cabaña
- **GIVEN** en el viaje están Rodrigo, Sofía y Juan
- **WHEN** Rodrigo escribe 300.000, toca "Alojamiento" y toca "Anotar"
- **THEN** queda pagado por Rodrigo entre los tres, y a cada uno le tocan $ 100.000

#### Scenario: Solo algunos
- **WHEN** Juan anota "Cena" por $ 60.000, pagó Juan, entre Juan y Sofía
- **THEN** a Juan y a Sofía les tocan $ 30.000 y a Rodrigo nada

### Requirement: Saldo y cómo quedar a mano
El gasto especial SHALL mostrar el total, cuánto puso cada participante, cuánto le tocaba y los pagos que dejan a todos a mano, con la regla del saldo del hogar, en centavos y con su mismo redondeo. Los pagos de la persona del teléfono SHALL ir primero. Cada uno SHALL poder marcarse como hecho, con "Deshacer": anota un pago que no cuenta como gasto. Los pagos hechos SHALL quedar a la vista.

#### Scenario: Después de la cabaña y la cena
- **GIVEN** la cabaña y la cena de los escenarios anteriores
- **WHEN** Sofía mira el saldo
- **THEN** ve "Le pagás a Rodrigo $ 130.000" y después "Juan le paga a Rodrigo $ 70.000"

#### Scenario: Saldar
- **WHEN** Sofía toca "Ya pagué" en su pago a Rodrigo
- **THEN** ese pago sale de la lista y queda anotado "Sofía le pagó $ 130.000 a Rodrigo"

## ADDED Requirements

### Requirement: Cómo quedás vos, arriba de todo
Lo primero SHALL ser el saldo de la persona del teléfono: "Te deben" o "Debés" con el monto, y "Le debés a" con el nombre si es a una sola. Si no debe ni le deben, SHALL decir "Vos ya estás a mano", y sin pagos pendientes, "Están todos a mano". Con un solo participante SHALL invitar a mandar el link y no SHALL decir que están a mano.

#### Scenario: Me deben
- **GIVEN** Caro puso $ 125.900 más de lo que le tocaba
- **WHEN** abre el viaje
- **THEN** lo primero que lee es "Te deben $ 125.900"

#### Scenario: Todavía sola
- **GIVEN** Caro creó el viaje, anotó la cabaña y nadie entró
- **WHEN** mira la pantalla
- **THEN** ve el gasto y el botón para mandar el link, y no lee "Están todos a mano"

### Requirement: Una columna por persona
Con gastos y dos o más participantes, SHALL haber una columna por persona: hacia arriba lo que puso de más, hacia abajo lo que le falta, con su nombre y su monto, en la misma escala. SHALL mostrar hasta cinco, siempre con la propia y las de mayor diferencia, y decir cuántas faltan. Al anotar un pago, las columnas SHALL pasar a su valor nuevo, sin movimiento si se pidió reducirlo.

#### Scenario: Sofía paga
- **GIVEN** a Sofía le faltan $ 77.700 y Caro puso de más
- **WHEN** Sofía toca "Ya pagué"
- **THEN** su columna llega a la línea y la de Caro baja $ 77.700

#### Scenario: Ocho amigos
- **WHEN** en el viaje hay ocho personas
- **THEN** se ven cinco columnas, una es la propia, y dice "Y 3 más"

### Requirement: Entrar en los gastos que ya hay
Si hay gastos repartidos entre todos, al sumar a una persona la app SHALL preguntar si entra en esos gastos o solo en los que vengan, y SHALL decir cuántos son y cuánto le tocaría. Si entra, SHALL sumarla a cada gasto que era entre todos los participantes anteriores, y a ningún otro. Sin esos gastos, o con el gasto especial terminado, no SHALL preguntar ni cambiar gastos.

#### Scenario: La cabaña ya estaba anotada
- **GIVEN** Caro anotó sola la cabaña por $ 300.000
- **WHEN** Juan se suma y elige entrar en los gastos que ya hay
- **THEN** la cabaña queda entre los dos y Juan debe $ 150.000

#### Scenario: Llega el último día
- **GIVEN** hay cuatro gastos entre todos y una cena entre dos
- **WHEN** Pedro se suma y elige solo los que vengan
- **THEN** no debe nada y ningún gasto cambia

### Requirement: Sumar a alguien que no abre el link
Cualquiera con el link SHALL poder sumar a otra persona con su nombre, sin cambiar quién es la persona del teléfono.

#### Scenario: El abuelo
- **WHEN** Caro suma a "Abuelo" desde las opciones
- **THEN** "Abuelo" aparece para todos y el teléfono de Caro sigue siendo de Caro

### Requirement: Dictar un gasto
Donde el navegador reconoce la voz, SHALL poder dictarse el gasto. La app SHALL completar el monto y la descripción que entendió y SHALL esperar a que la persona toque "Anotar". Si no entiende el monto, SHALL dejar el campo como estaba y decirlo.

#### Scenario: La nafta
- **WHEN** Juan dicta "nafta, cuarenta y dos mil"
- **THEN** la hoja muestra $ 42.000 y "Nafta", y nada se guarda hasta que toca "Anotar"

### Requirement: Mandar las cuentas al grupo
Con pagos pendientes, SHALL poder compartirse un texto con el nombre del gasto especial, cada pago y el link. Donde no hay menú para compartir, SHALL copiarse el texto y decirlo.

#### Scenario: Fin del viaje
- **WHEN** Caro toca "Mandar las cuentas al grupo"
- **THEN** el mensaje dice "Bariloche: Sofía le paga $ 77.700 a Caro", los demás pagos y el link
