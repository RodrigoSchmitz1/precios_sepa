# Spec Delta

## ADDED Requirements

### Requirement: Gastos que no son del súper
Al anotar un gasto a mano, el usuario SHALL poder elegir entre "Súper" y un rubro que no es súper: Alquiler y expensas, Servicios, Delivery y comida, Salidas, Transporte, Salud, Casa y arreglos, Veterinaria y mascotas u Otros gastos (nombres que no chocan con los rubros de los productos del súper). Esa es la lista por defecto y SHALL definirse en un solo lugar; el usuario la puede cambiar. Un gasto que no es del súper SHALL llevar rubro, fecha, monto y una descripción opcional, sin cadena.

#### Scenario: Anotar el alquiler
- **WHEN** el usuario anota $ 450.000 en "Alquiler y expensas" el 01/12/2026
- **THEN** el gasto queda en diciembre con ese rubro y sin cadena

### Requirement: Elegir los rubros
Desde Mis gastos, el usuario SHALL poder renombrar, agregar y sacar rubros que no son del súper, y elegir su ícono. "Otros gastos" SHALL quedar siempre. Un nombre SHALL tener entre 1 y 30 caracteres y no repetir, sin distinguir mayúsculas ni tildes, el de otro rubro, "Súper" ni un rubro de los productos del súper. SHALL haber como máximo 20 rubros. En un hogar, la lista SHALL ser la misma para todos los miembros.

#### Scenario: Agregar un rubro
- **WHEN** el usuario agrega "Gimnasio"
- **THEN** "Gimnasio" aparece al anotar un gasto y en "En qué gastaste"

#### Scenario: Nombre repetido
- **WHEN** el usuario quiere llamar "servicios" a un rubro nuevo
- **THEN** la app no deja guardar y dice que ya hay un rubro con ese nombre

### Requirement: Renombrar y sacar un rubro
Renombrar un rubro SHALL cambiar su nombre en todos sus gastos, también en los anteriores y en el Excel. Sacar un rubro que tiene gastos SHALL pedir confirmación, diciendo cuántos son, y SHALL pasarlos a "Otros gastos". Ningún gasto SHALL perderse ni cambiar de monto.

#### Scenario: Renombrar
- **GIVEN** hay gastos de noviembre en "Delivery y comida"
- **WHEN** el usuario lo renombra "Pedidos"
- **THEN** esos gastos dicen "Pedidos"

#### Scenario: Sacar un rubro con gastos
- **GIVEN** "Salud" tiene 2 gastos
- **WHEN** el usuario saca "Salud" y confirma
- **THEN** los 2 gastos quedan en "Otros gastos" y el total del mes no cambia

### Requirement: Los análisis de súper miran solo el súper
Los gastos que no son del súper SHALL quedar afuera de:
- la cadena más barata de tu zona;
- lo que se ahorraba mezclando dos cadenas;
- el ahorro en promos;
- tu inflación;
- la compra habitual;
- lo que comprás seguido en promo cerca;
- dónde te conviene la próxima compra;
- con qué pagaste;
- lo que más compraste;
- el presupuesto del mes.

SHALL contar en el total del mes, en la comparación con el mes anterior, en "En qué gastaste", en los movimientos, en el saldo del hogar y en el Excel.

#### Scenario: El alquiler no cambia la cadena más barata
- **GIVEN** en diciembre hay $ 90.000 de súper y $ 450.000 de alquiler
- **WHEN** el usuario mira "Tu mes en la cadena más barata de tu zona"
- **THEN** el cálculo usa solo los $ 90.000 del súper, y el total del mes dice $ 540.000

## MODIFIED Requirements

### Requirement: Anotar un monto a mano
El usuario SHALL poder cargar un gasto sin foto, con fecha y monto. Para el súper, el gasto SHALL llevar la cadena y SHALL contar en los totales por mes y por súper, y en la categoría "Sin detalle". Para un gasto que no es del súper, SHALL llevar su rubro en lugar de la cadena y SHALL contar en los totales por mes y en ese rubro.

#### Scenario: Gasto anotado
- **WHEN** el usuario anota $ 25.000 en Carrefour el 20/11/2026
- **THEN** noviembre suma $ 25.000 más, Carrefour también, y la categoría "Sin detalle" muestra ese monto

#### Scenario: Gasto de servicios
- **WHEN** el usuario anota $ 38.000 en "Servicios" el 10/12/2026
- **THEN** diciembre suma $ 38.000 más, y "En qué gastaste" muestra "Servicios" con ese monto

### Requirement: Resumen de gastos
La página SHALL mostrar:
- el gasto del mes elegido, con la comparación contra el mes anterior;
- el gasto por súper y por rubro;
- la lista de tickets del mes.

Si el mes tiene gastos que no son del súper, el total SHALL separar "Súper" y "Otros gastos". El usuario SHALL poder cambiar de mes.

#### Scenario: Mes con tickets
- **GIVEN** en noviembre hay 4 tickets por $ 180.000 ($ 120.000 en Coto y $ 60.000 en Día) y en octubre se gastaron $ 150.000
- **WHEN** el usuario mira noviembre
- **THEN** ve $ 180.000, un 20 % más que octubre, Coto $ 120.000, Día $ 60.000 y los rubros de esos tickets

#### Scenario: Mes con súper y otros gastos
- **GIVEN** en diciembre hay $ 90.000 de súper y $ 488.000 de otros gastos
- **WHEN** el usuario mira diciembre
- **THEN** ve $ 578.000 en total, con "Súper $ 90.000" y "Otros gastos $ 488.000"

### Requirement: Bajar a Excel
La página SHALL ofrecer "Bajar a Excel". Descarga un archivo .xlsx con dos hojas:
- **gastos:** fecha, súper o rubro, total, ahorro en promos y origen (foto o a mano). Con un hogar, suma quién pagó y la parte de cada miembro.
- **líneas:** fecha, súper, descripción, producto vinculado, categoría, cantidad, precio e importe.

Con un hogar, los pagos entre miembros SHALL ir en una tercera hoja.

#### Scenario: Descargar
- **GIVEN** el usuario tiene 10 gastos con 120 líneas
- **WHEN** toca "Bajar a Excel"
- **THEN** descarga un .xlsx con 10 filas en la hoja de gastos y 120 en la de líneas, con los montos como números

#### Scenario: Descargar con un hogar
- **GIVEN** el hogar tiene 8 gastos y 1 pago entre miembros
- **WHEN** Sofía toca "Bajar a Excel"
- **THEN** la hoja de gastos tiene 8 filas con quién pagó y la parte de Rodrigo y de Sofía, y la hoja de pagos tiene 1 fila

### Requirement: Los gastos se guardan en el teléfono
Los gastos SHALL guardarse en el teléfono. Sin una sesión iniciada, no SHALL mandarse al servidor. Con una sesión iniciada, el teléfono SHALL guardar además una copia en la cuenta, como dicen las capacidades `cuenta-de-usuario` y `hogar-compartido`. Si el teléfono no permite guardar, la página SHALL seguir funcionando en esa visita y SHALL decir que los gastos no van a quedar guardados.

#### Scenario: Volver otro día
- **GIVEN** el usuario guardó 3 tickets
- **WHEN** vuelve a abrir `/gastos` al día siguiente en el mismo teléfono
- **THEN** ve sus 3 tickets

#### Scenario: Navegador sin almacenamiento
- **GIVEN** el navegador no deja guardar datos
- **WHEN** el usuario carga un ticket
- **THEN** lo ve en esa visita, y un aviso dice que no va a quedar guardado

#### Scenario: Sin sesión no sale nada
- **GIVEN** el usuario no inició sesión
- **WHEN** carga y borra gastos
- **THEN** ningún pedido a la API lleva sus gastos

### Requirement: Borrar gastos
El usuario SHALL poder borrar un gasto y borrar todos sus gastos. Borrar todos SHALL pedir confirmación. En un hogar:
- borrar un gasto SHALL borrarlo para todos los miembros, después de confirmarlo;
- "Borrar todos mis gastos" SHALL borrar solo los gastos que cargó esa persona, con aviso, y no SHALL borrar los gastos de los demás.

Con una sesión iniciada, borrar SHALL borrar también la copia en la cuenta.

#### Scenario: Borrar todo
- **GIVEN** el usuario no está en un hogar
- **WHEN** toca "Borrar todos mis gastos" y confirma
- **THEN** la página queda como en la primera visita, con el aviso ya aceptado

#### Scenario: Borrar un gasto del hogar
- **WHEN** Rodrigo borra un ticket del hogar
- **THEN** la página le avisa que se borra para todo el hogar y, al confirmar, desaparece de los dos teléfonos
