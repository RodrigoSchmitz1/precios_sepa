# Spec Delta

## MODIFIED Requirements

### Requirement: Revisar antes de guardar
Antes de guardar un ticket de súper leído, el usuario SHALL ver la cadena, la fecha, el total y los renglones, y SHALL poder confirmar con un solo toque, sin desplazarse hasta el final, o corregir cadena, fecha y total. Si la suma de los renglones y los descuentos no coincide con el total, la página SHALL decirlo. Nada SHALL guardarse sin que el usuario confirme.

#### Scenario: La suma no cierra
- **GIVEN** un ticket leído cuyas líneas menos los descuentos suman $ 41.200 y el total impreso es $ 43.900
- **WHEN** el usuario revisa el ticket
- **THEN** la página dice que faltan $ 2.700 de líneas y permite guardarlo igual o volver a sacar la foto

#### Scenario: Todo está bien
- **GIVEN** un ticket de 20 renglones bien leídos en un celular de 375 px
- **WHEN** aparece la revisión
- **THEN** el botón para guardar está a la vista y un toque lo guarda

#### Scenario: No se leyó la fecha
- **GIVEN** un ticket del que no se pudo leer la fecha
- **WHEN** el usuario lo revisa
- **THEN** ve la fecha de hoy con un aviso de que no se pudo leer

## ADDED Requirements

### Requirement: Comparar la lectura con el papel
La revisión SHALL mostrar cada renglón en el orden del ticket con el texto leído y su importe; el producto reconocido SHALL mostrarse como dato secundario. El usuario SHALL poder ver y ampliar las fotos leídas sin salir de la revisión. Las fotos SHALL NOT guardarse.

#### Scenario: Renglón reconocido
- **GIVEN** un renglón leído "CREM LIVIA P/COCINAR" vinculado a un producto de SEPA
- **WHEN** el usuario lo revisa
- **THEN** ve el texto "CREM LIVIA P/COCINAR", su importe y, debajo, el nombre del producto reconocido

#### Scenario: Mirar la foto
- **GIVEN** un ticket leído de 2 fotos
- **WHEN** el usuario toca "Ver la foto"
- **THEN** ve las 2 fotos, puede ampliarlas y al cerrar vuelve a la revisión con sus correcciones

### Requirement: Corregir solo lo que está mal
El usuario SHALL poder corregir el nombre, la cantidad y el importe de un renglón, sacarlo, pasarlo a descuento o agregar uno que faltó, y corregir o sacar un descuento. Un renglón con el nombre corregido SHALL quedar sin producto reconocido. Cambiar solo cantidad o importe SHALL conservar el producto. No SHALL poder guardarse con un renglón sin nombre.

#### Scenario: Corregir un nombre
- **GIVEN** un renglón vinculado a un producto equivocado
- **WHEN** el usuario le cambia el nombre
- **THEN** queda con el nombre escrito, sin producto reconocido y con el mismo importe

#### Scenario: Descuento leído como producto
- **GIVEN** un renglón "25% CREMA LA SERENIS" de $ 1.505 entre los productos
- **WHEN** el usuario lo pasa a descuento
- **THEN** sale de los renglones, aparece como descuento de $ 1.505 y la diferencia con el total se vuelve a calcular

### Requirement: Correr los nombres sin mover los importes
Desde un renglón, el usuario SHALL poder subir o bajar un lugar los nombres de ese renglón y los que siguen. El producto reconocido y el código SHALL viajar con su nombre; cantidad, precio unitario e importe SHALL quedar en su renglón. El usuario SHALL poder deshacerlo.

#### Scenario: Nombres corridos hacia abajo
- **GIVEN** seis renglones donde del tercero en adelante cada importe tiene el nombre del renglón anterior al correcto
- **WHEN** el usuario elige "subir los nombres" en el tercero
- **THEN** del tercero al quinto quedan con el nombre del renglón siguiente, el sexto queda sin nombre para escribirlo y ningún importe cambia

#### Scenario: Deshacer
- **GIVEN** nombres recién corridos
- **WHEN** el usuario toca "Deshacer"
- **THEN** los renglones vuelven a como estaban
