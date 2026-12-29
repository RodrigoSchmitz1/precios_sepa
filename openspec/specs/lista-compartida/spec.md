# lista-compartida Specification

## Purpose

Que las personas de un hogar compartan una sola lista del súper que se actualiza sola en todos sus teléfonos, para que nadie compre dos veces lo mismo ni se olvide lo que faltaba.

## Requirements

### Requirement: La lista vive en el espacio de la cuenta
Con una cuenta activa, Tu lista SHALL guardarse en el espacio de la cuenta: el del hogar si la persona está en uno, o el personal si no. Todos los teléfonos de ese espacio SHALL ver la misma lista. Sin cuenta, la lista SHALL seguir solo en el navegador, como hasta ahora.

#### Scenario: Dos teléfonos del mismo hogar
- **GIVEN** Rodrigo y Sofía están en el mismo hogar
- **WHEN** Rodrigo suma Yerba a Tu lista
- **THEN** Sofía ve Yerba en su Tu lista sin tocar nada

#### Scenario: Sin cuenta
- **GIVEN** el usuario no inició sesión
- **WHEN** suma un producto a Tu lista
- **THEN** el producto queda guardado solo en ese navegador y no se manda nada al servidor

### Requirement: Qué cambios de la lista se comparten
SHALL llegar a los otros teléfonos del espacio: sumar un producto, cambiar su cantidad, cambiarlo por otro, tacharlo, destacharlo, sacarlo y "Terminé la compra". La lista de ejemplo no SHALL subirse mientras siga siendo el ejemplo.

#### Scenario: Cambiar la cantidad
- **GIVEN** la lista del hogar tiene Leche × 1
- **WHEN** Sofía la pasa a 3
- **THEN** Rodrigo ve Leche × 3

#### Scenario: Cambiar un producto por otro
- **GIVEN** la lista del hogar tiene Fideos Lucchetti
- **WHEN** Rodrigo lo cambia por Fideos Matarazzo
- **THEN** Sofía ve Fideos Matarazzo en el mismo lugar y ya no ve Lucchetti

#### Scenario: La lista de ejemplo
- **GIVEN** el usuario tiene cuenta y pidió "Ver un ejemplo"
- **WHEN** la lista muestra el ejemplo
- **THEN** el ejemplo no llega al servidor ni a los otros teléfonos

### Requirement: Cuándo se sincroniza la lista
Con una cuenta activa y la app a la vista, el teléfono SHALL sincronizar en estos momentos:
- al abrir la app;
- 2 s después de cada cambio;
- al volver a la app;
- cada 10 s con `/lista` a la vista;
- cada 60 s en cualquier otra página.

Con la app en segundo plano no SHALL sincronizar.

#### Scenario: En el súper con la lista abierta
- **GIVEN** Rodrigo tiene `/lista` abierta
- **WHEN** Sofía tacha Leche
- **THEN** Rodrigo ve Leche tachada a lo sumo 10 s después del próximo envío de Sofía, sin tocar nada

#### Scenario: En otra página
- **GIVEN** Rodrigo está en Buscar
- **WHEN** Sofía suma un producto
- **THEN** el número de "Mi compra" de Rodrigo cambia a lo sumo un minuto después

#### Scenario: App en segundo plano
- **GIVEN** la app está en segundo plano
- **WHEN** pasan 10 minutos
- **THEN** el teléfono no hace ningún pedido de sincronización

### Requirement: Dos cambios al mismo producto
Si dos teléfonos cambian el mismo producto, SHALL quedar el último cambio que llegó al servidor. Los cambios a productos distintos SHALL conservarse todos. Lo que un teléfono cambió y todavía no subió no SHALL pisarse con lo que llega del servidor.

#### Scenario: Cada uno tacha uno distinto
- **GIVEN** la lista del hogar tiene Leche y Pan
- **WHEN** Rodrigo tacha Leche y Sofía tacha Pan al mismo tiempo
- **THEN** los dos teléfonos terminan con Leche y Pan tachados

#### Scenario: Los dos cambian la cantidad del mismo
- **GIVEN** la lista del hogar tiene Leche × 1
- **WHEN** Rodrigo la pasa a 2 y, después, llega al servidor el cambio de Sofía a 4
- **THEN** los dos teléfonos terminan con Leche × 4

### Requirement: Aviso de lo que cambió otro
Cuando llega un cambio hecho por otro miembro del hogar, la app SHALL mostrar un aviso corto en la página en que esté, con el nombre del miembro y lo que hizo (tachó, sumó o sacó). Varios cambios del mismo miembro en una misma sincronización SHALL juntarse en un aviso. El aviso SHALL irse solo, SHALL poder cerrarse y SHALL anunciarse a los lectores de pantalla sin robar el foco.

#### Scenario: Compró la leche
- **GIVEN** Rodrigo está en cualquier página de la app
- **WHEN** llega que Sofía tachó Leche
- **THEN** Rodrigo ve "Sofía tachó Leche"

#### Scenario: Varios a la vez
- **WHEN** llegan juntos que Sofía tachó Leche, Pan y Yerba
- **THEN** Rodrigo ve un solo aviso: "Sofía tachó Leche y 2 más"

#### Scenario: Los cambios propios
- **GIVEN** Rodrigo tiene la misma cuenta en el teléfono y en la computadora
- **WHEN** tacha Leche en la computadora
- **THEN** el teléfono muestra Leche tachada, pero no muestra ningún aviso

### Requirement: Sin avisos al traer la lista entera
Cuando el teléfono trae la lista entera (la primera vez, al entrar a un hogar o después de mucho tiempo sin sincronizar), SHALL actualizar la lista sin mostrar avisos.

#### Scenario: Entrar al hogar
- **GIVEN** la lista del hogar tiene 12 productos
- **WHEN** Sofía se suma al hogar
- **THEN** ve los 12 productos y ningún aviso

### Requirement: Entrar a un hogar suma la lista
Al entrar a un hogar, los productos de la lista del teléfono SHALL sumarse a la del hogar sin borrar nada de ninguna de las dos. En un producto repetido SHALL quedar la cantidad mayor. Si el total pasa de 50 productos, los que no entran SHALL quedar afuera, diciendo cuántos.

#### Scenario: Las dos listas
- **GIVEN** la lista del hogar tiene Leche × 1 y Pan, y la de Sofía tiene Leche × 2 y Yerba
- **WHEN** Sofía se suma al hogar
- **THEN** la lista del hogar queda con Leche × 2, Pan y Yerba

#### Scenario: Pasa del tope
- **GIVEN** la lista del hogar tiene 48 productos y la de Sofía, 5 productos distintos
- **WHEN** Sofía se suma al hogar
- **THEN** la lista queda con 50 productos y Sofía lee que 3 de los suyos no entraron

### Requirement: Salir del hogar deja la lista en el teléfono
Al salir del hogar, al ser sacado de él, al borrarse el hogar o al cerrar sesión, el teléfono SHALL quedarse con la lista como estaba en ese momento. Desde entonces, los cambios no SHALL llegar al hogar ni venir de él.

#### Scenario: Salir del hogar
- **GIVEN** la lista del hogar tiene 8 productos
- **WHEN** Sofía sale del hogar
- **THEN** Sofía sigue viendo esos 8 productos, y lo que Rodrigo sume después no le llega

### Requirement: Sin conexión
Sin conexión, la lista SHALL seguir funcionando en el teléfono. Los cambios SHALL subirse solos cuando vuelva la conexión, sin avisar del corte.

#### Scenario: Tachar sin señal
- **GIVEN** Rodrigo está en el súper sin señal
- **WHEN** tacha 3 productos y después vuelve la señal
- **THEN** los 3 llegan tachados al teléfono de Sofía

### Requirement: Tope de la lista compartida
La lista de un espacio SHALL tener como mucho 50 productos, el mismo tope que la lista del teléfono, y el servidor SHALL hacerlo cumplir. Un producto que el servidor rechaza por el tope SHALL salir de lo que falta subir y la persona SHALL leer por qué.

#### Scenario: Dos suman a la vez
- **GIVEN** la lista del hogar tiene 49 productos
- **WHEN** Rodrigo y Sofía suman un producto distinto cada uno, sin conexión, y después los dos sincronizan
- **THEN** entra el que llegó primero, y quien sumó el otro lee "La lista del hogar llegó a 50 productos" y ve su lista sin ese producto

### Requirement: Solo los miembros ven la lista
Solo los miembros del espacio SHALL poder leer o cambiar su lista. La lista compartida no SHALL consultar BigQuery.

#### Scenario: Alguien que no es miembro
- **WHEN** una cuenta que no está en el hogar pide sus cambios
- **THEN** la API contesta que no es miembro y no devuelve ningún producto

### Requirement: Interruptor
La lista compartida SHALL seguir el mismo interruptor que las cuentas: apagado, nadie la ve; en el modo prueba, solo las cuentas permitidas.

#### Scenario: Visitante común en el modo prueba
- **GIVEN** las cuentas están en el modo prueba
- **WHEN** un visitante sin el link de prueba abre `/lista`
- **THEN** ve su lista del navegador, sin nada de cuentas ni del hogar
