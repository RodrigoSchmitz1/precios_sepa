# registro-de-comidas Specification

## Purpose

Anotar lo que se comió con los gramos, con cortes frescos, productos del súper y productos propios, y ver el total del día contra una meta opcional. Todo queda en el teléfono.

## Requirements

### Requirement: Base de cortes frescos
`GET /api/nutricion/cortes` SHALL devolver los cortes de pollo y vaca con su nombre argentino, grupo y valores cada 100 g crudo y, si los hay, cocidos con la forma de cocción. También SHALL devolver la fecha, la fuente, la licencia y los umbrales de validación. Al cargar, la API SHALL descartar los valores que no pasen la misma validación que las tablas de Open Food Facts. Servir los cortes NO SHALL consultar BigQuery.

#### Scenario: Pedir los cortes
- **WHEN** alguien pide `/api/nutricion/cortes`
- **THEN** recibe, entre otros, "Pechuga sin piel (suprema)" con 120 kcal y 22,5 g de proteína cada 100 g crudo y 165 kcal y 31 g cocida al horno, más la fuente "USDA FoodData Central"

#### Scenario: Un valor que no cierra
- **GIVEN** el archivo de cortes trae un corte cuyas calorías no cierran con sus macros
- **WHEN** la API arranca
- **THEN** ese corte no aparece y los demás sí

### Requirement: Calcular por gramos
Al elegir un alimento y escribir los gramos, la página SHALL mostrar calorías, proteínas, hidratos y grasas de esa cantidad: el valor cada 100 g por los gramos dividido 100, con las calorías en enteros y los gramos con un decimal y coma. Los gramos SHALL ser un entero de 1 a 2000. Al cambiar los gramos, los valores SHALL recalcularse al instante, sin pedir nada a la API.

#### Scenario: Una suprema cocida
- **WHEN** el usuario elige "Pechuga sin piel (suprema)", cocida, y escribe 150 g
- **THEN** ve 248 kcal y 46,5 g de proteína

#### Scenario: Gramos fuera de rango
- **WHEN** el usuario escribe 0 o 5000
- **THEN** no puede anotarlo y ve que los gramos van de 1 a 2000

### Requirement: Crudo o cocido
Para un corte con valores crudos y cocidos, la página SHALL pedir que se elija si los gramos son de la carne cruda o ya cocida, y SHALL recordar la elección para ese corte. Un corte sin valores cocidos SHALL decir que solo se puede pesar crudo. Si el corte tiene una nota (por ejemplo, que es sin la grasa de afuera), SHALL mostrarse junto al resultado.

#### Scenario: Primera vez con un corte
- **GIVEN** el usuario nunca anotó vacío
- **WHEN** elige "Vacío"
- **THEN** ve las opciones "Crudo" y "Cocido a la parrilla" sin ninguna marcada, y la nota de que es sin la grasa de afuera

#### Scenario: La segunda vez
- **GIVEN** la última vez anotó vacío cocido
- **WHEN** vuelve a elegir "Vacío"
- **THEN** "Cocido a la parrilla" ya está marcado

### Requirement: Anotar lo que comiste
El usuario SHALL poder anotar un alimento con sus gramos en el día de hoy o en otro día que elija. Cada anotación SHALL guardar el nombre, el estado (crudo o cocido), los gramos y los valores cada 100 g que se usaron, para que el día no cambie si después cambia la base. Una anotación SHALL poder editarse (gramos) y borrarse. El día SHALL ser el del calendario del teléfono, no el de UTC.

#### Scenario: Corregir los gramos
- **GIVEN** el usuario anotó 200 g de nalga cocida
- **WHEN** cambia los gramos a 150
- **THEN** la anotación y el total del día se recalculan

#### Scenario: Anotar tarde a la noche
- **GIVEN** son las 23:30 en la Argentina
- **WHEN** el usuario anota una cena
- **THEN** queda en el día de hoy, no en el de mañana

### Requirement: Totales del día y meta
La página SHALL mostrar el total del día de calorías, proteínas, hidratos y grasas. El usuario SHALL poder poner una meta diaria para cada uno de los cuatro, todas opcionales. Con meta, la página SHALL decir cuánto falta o cuánto se pasó en una frase. La página SHALL poder sugerir metas a partir del objetivo y los datos del usuario, pero una meta sugerida SHALL aplicarse solo cuando el usuario la acepta, y SHALL poder editarse.

#### Scenario: Con meta de proteína
- **GIVEN** la meta de proteína es 140 g y el día suma 100 g
- **WHEN** el usuario mira el día
- **THEN** ve "Te faltan 40 g de proteína"

#### Scenario: Meta de hidratos
- **GIVEN** la meta de hidratos es 250 g y el día suma 270 g
- **WHEN** el usuario mira el día
- **THEN** ve "Te pasaste 20 g de hidratos"

#### Scenario: Sin meta
- **GIVEN** el usuario no puso metas
- **WHEN** mira el día
- **THEN** ve solo los totales, sin frases de meta

#### Scenario: Meta sugerida sin aceptar
- **GIVEN** la app sugirió 2.200 kcal
- **WHEN** el usuario no la acepta
- **THEN** la meta de calorías sigue como estaba

### Requirement: Productos del súper con tabla
El buscador de alimentos SHALL ofrecer, además de los cortes, los productos de SEPA que tienen tabla válida, por nombre o escaneando el código. Un producto de SEPA sin tabla SHALL aparecer con la opción de cargar su tabla como producto propio.

#### Scenario: Escanear un yogur con tabla
- **GIVEN** el yogur escaneado tiene tabla de Open Food Facts
- **WHEN** el usuario lo escanea desde Mis comidas
- **THEN** se elige ese yogur y solo falta poner los gramos

#### Scenario: Escanear un producto sin tabla
- **WHEN** el usuario escanea un producto que no tiene tabla
- **THEN** ve "No tenemos su tabla" y el botón para cargarla desde el envase

### Requirement: Productos propios
El usuario SHALL poder crear un producto con nombre, código de barras opcional y tabla cada 100 g o por porción de los gramos que diga el envase. Calorías, proteínas, hidratos y grasas SHALL ser obligatorios, y azúcares, saturadas, fibra y sodio, opcionales. Antes de guardar, la tabla llevada a 100 g SHALL pasar las mismas reglas que las tablas de Open Food Facts, con los umbrales que da la API. Si no pasa, SHALL decir cuál falla. Crear productos propios SHALL ser gratis y no SHALL pedir cuenta.

#### Scenario: Copiar la tabla por porción
- **WHEN** el usuario carga una barra con 25 g por porción, 100 kcal, 5 g de proteína, 12 g de hidratos y 3,5 g de grasa
- **THEN** se guarda con 400 kcal, 20 g de proteína, 48 g de hidratos y 14 g de grasa cada 100 g

#### Scenario: Una tabla que no cierra
- **WHEN** el usuario carga 50 kcal con 20 g de proteína y 10 g de grasa cada 100 g
- **THEN** no se guarda y ve que las calorías no cierran con las proteínas, los hidratos y las grasas

### Requirement: Todo queda en el teléfono
Sin sesión, las anotaciones, las metas, los productos propios y las comidas guardadas SHALL guardarse solo en el teléfono, sin mandarlos a la API. Con sesión iniciada, SHALL copiarse además al espacio personal de la cuenta y SHALL bajar a cualquier teléfono donde se inicie esa sesión. NO SHALL copiarse nunca al espacio de un hogar. Si el almacenamiento falla (por ejemplo, en modo incógnito), la página SHALL avisarlo y seguir funcionando durante la visita. El usuario SHALL poder borrar todo lo de Mis comidas desde la página. Con sesión, eso SHALL borrar también la copia en la cuenta.

#### Scenario: Modo incógnito
- **GIVEN** el navegador no deja guardar
- **WHEN** el usuario anota una comida
- **THEN** la ve en el día y un aviso dice que se pierde al cerrar

#### Scenario: Teléfono nuevo
- **GIVEN** el usuario anotó 90 días con sesión iniciada en su teléfono viejo
- **WHEN** inicia sesión en un teléfono nuevo y abre Mis comidas
- **THEN** ve sus 90 días, sus metas, sus productos propios y sus comidas guardadas

#### Scenario: Usuario en un hogar
- **GIVEN** el usuario está en un hogar compartido
- **WHEN** anota una comida
- **THEN** la comida se copia a su espacio personal y nadie del hogar la ve

#### Scenario: Borrar todo con sesión
- **WHEN** el usuario toca "Borrar todo lo de Mis comidas" con sesión iniciada
- **THEN** se borra del teléfono y de la cuenta, y otro teléfono con la misma sesión queda vacío al sincronizar

### Requirement: Fuente a la vista
Mis comidas y Cómo se calcula SHALL nombrar las fuentes: USDA FoodData Central (dominio público) para los cortes, Open Food Facts (ODbL) para los productos del súper y "cargado por vos" para los productos propios. SHALL decir que los cortes son valores de referencia y que la grasa real depende de cuánta grasa tenga la pieza.

#### Scenario: Ver de dónde sale un valor
- **WHEN** el usuario mira una anotación de entraña
- **THEN** ve que el valor es de referencia del USDA

### Requirement: Momentos del día
Cada anotación SHALL tener un momento: desayuno, almuerzo, merienda, cena o colación. Al anotar, la página SHALL proponer el momento según la hora local del teléfono (desayuno de 5 a 10:59, almuerzo de 11 a 15:59, merienda de 16 a 19:59, cena de 20 a 4:59) y el usuario SHALL poder cambiarlo. El día SHALL mostrarse agrupado por momento, con el subtotal de calorías y proteínas de cada uno. Una anotación guardada antes de este cambio, sin momento, SHALL mostrarse en "Sin momento".

#### Scenario: Anotar a la mañana
- **GIVEN** son las 8:30 en el teléfono
- **WHEN** el usuario abre "Anotar"
- **THEN** el momento propuesto es "Desayuno"

#### Scenario: Anotación vieja
- **GIVEN** una anotación guardada antes de que existieran los momentos
- **WHEN** el usuario mira ese día
- **THEN** la ve en "Sin momento", con sus valores intactos

### Requirement: Repetir lo de ayer
La página SHALL ofrecer "Repetir lo de ayer" cuando el día que se mira está vacío y el anterior tiene anotaciones. SHALL copiar todas las anotaciones del día anterior con sus gramos, momentos y valores. Cada momento con anotaciones el día anterior SHALL poder repetirse solo ("Repetir el desayuno de ayer"), y cada anotación SHALL poder copiarse al día que se mira. Repetir SHALL ser gratis, no SHALL pedir cuenta y SHALL poder deshacerse con un toque mientras el aviso esté a la vista.

#### Scenario: Repetir el día entero
- **GIVEN** ayer tiene 6 anotaciones y hoy está vacío
- **WHEN** el usuario toca "Repetir lo de ayer"
- **THEN** hoy tiene las mismas 6 anotaciones con sus gramos y momentos, y un aviso ofrece "Deshacer"

#### Scenario: Repetir solo el desayuno
- **GIVEN** ayer el desayuno tuvo café con leche y dos tostadas, y hoy ya hay un almuerzo
- **WHEN** el usuario toca "Repetir el desayuno de ayer"
- **THEN** hoy suma el café con leche y las dos tostadas en Desayuno, y el almuerzo queda como estaba

### Requirement: Recientes y frecuentes
Al abrir "Anotar", antes de escribir, la página SHALL mostrar hasta 8 alimentos recientes y hasta 8 frecuentes de los últimos 30 días, sin repetir entre las dos listas. Cada uno SHALL traer los gramos o la porción de la última vez, y tocarlo SHALL dejarlo listo para confirmar con esos gramos. Un alimento se identifica por su origen y su nombre o código. Los cálculos SHALL hacerse en el teléfono con lo guardado.

#### Scenario: El pollo de todos los días
- **GIVEN** el usuario anotó 200 g de suprema cocida en 12 de los últimos 30 días
- **WHEN** abre "Anotar"
- **THEN** ve "Suprema cocida, 200 g" entre los frecuentes, y con un toque más queda anotada

### Requirement: Comidas guardadas
El usuario SHALL poder guardar las anotaciones de un momento como una comida con nombre, y anotarla después desde "Anotar" con un toque. Antes de confirmar, SHALL poder cambiar los gramos de cada parte o sacar alguna. Una comida guardada SHALL copiar los valores de cada parte: si la base cambia, la comida guardada no cambia. SHALL poder renombrarse y borrarse. "Borrar todo lo de Mis comidas" SHALL borrarlas también.

#### Scenario: Guardar el desayuno
- **GIVEN** hoy el desayuno tiene café con leche y dos tostadas con queso
- **WHEN** el usuario toca "Guardar como comida" y la llama "Mi desayuno"
- **THEN** al día siguiente "Mi desayuno" aparece en "Anotar" y con un toque suma las tres partes en Desayuno

### Requirement: La semana
La página SHALL mostrar los últimos 7 días que terminan en el día que se mira, con un gráfico de barras de calorías o de proteínas (el usuario elige) y una frase con el promedio de los días con anotaciones. Si hay meta del nutriente, la frase SHALL compararla con el promedio y el gráfico SHALL marcar la meta con una línea. Los días sin anotaciones NO SHALL contar en el promedio y SHALL verse vacíos, no en cero.

#### Scenario: Proteína de la semana
- **GIVEN** la meta de proteína es 140 g, y en 5 de los últimos 7 días hay anotaciones que promedian 132 g
- **WHEN** el usuario mira la semana con "Proteínas"
- **THEN** ve "Esta semana promediaste 132 g de proteína, 8 menos que tu meta (5 días anotados)" y dos días vacíos

### Requirement: La API valida las comidas que recibe
La API SHALL aceptar los tipos de comidas solo en el espacio personal de quien los sube, y SHALL rechazarlos en un hogar. SHALL validar cada registro: fecha `AAAA-MM-DD`, una lista de hasta 60 anotaciones con gramos entre 1 y 5.000, momento conocido y tabla que pase `nutricion.tabla_valida`. Lo que no pase SHALL rechazarse con su id, y el teléfono SHALL guardarlo igual en el teléfono. SHALL haber un tope de registros de comidas por espacio, con su mensaje.

#### Scenario: Un día en el hogar
- **WHEN** un teléfono sube un día de comidas al espacio de un hogar
- **THEN** la API lo rechaza y nada se guarda en el hogar

#### Scenario: Gramos imposibles
- **WHEN** un teléfono sube una anotación de 90.000 g
- **THEN** la API la rechaza con el id del día

### Requirement: El costo de cada anotación
Una anotación de un producto del súper SHALL guardar, el día que se anota, el precio por kilo o litro de la cadena más barata y creíble de la zona, con la regla de Nutrición por peso, y el nombre de la cadena. Una anotación de un corte, una fruta, una verdura o un producto propio SHALL usar "Tu precio" de ese alimento si existe. Sin precio, la anotación SHALL quedar sin costo y NO SHALL inventarse uno. El costo guardado NO SHALL cambiar si después cambia el precio.

#### Scenario: Yogur del súper
- **GIVEN** el yogur cuesta $ 4.000 el kilo en la cadena más barata de la zona
- **WHEN** el usuario anota 200 g
- **THEN** la anotación cuesta $ 800

#### Scenario: Producto sin precio
- **GIVEN** un producto propio sin "Tu precio"
- **WHEN** el usuario lo anota
- **THEN** la anotación no muestra costo y el día lo cuenta como "sin precio"

### Requirement: Tu precio
Para un corte, una fruta, una verdura o un producto propio, el usuario SHALL poder cargar el precio por kilo que pagó. SHALL recordarse por alimento, valer para las anotaciones siguientes y poder editarse. Al cargarlo, la página SHALL decir que es el precio que puso el usuario.

#### Scenario: El kilo de nalga
- **GIVEN** el usuario cargó que el kilo de nalga le costó $ 14.000
- **WHEN** al día siguiente anota 200 g de nalga cruda
- **THEN** la anotación cuesta $ 2.800, marcada como "tu precio"

### Requirement: Se paga lo que se compra
El costo SHALL calcularse sobre los gramos comprados, con la misma cuenta en el día y en el ayudante. En una fruta o verdura con desperdicio conocido, los gramos comprados SHALL ser los comidos ÷ (1 − desperdicio). En un corte anotado cocido, SHALL ser los gramos cocidos × proteína cocida ÷ proteína cruda, porque el precio es del kilo crudo. En un corte con dato de hueso, ese peso crudo SHALL dividirse además por (1 − hueso); sin dato, no se supone ninguno. La página SHALL decir en el detalle de la anotación cuántos gramos se pagaron.

#### Scenario: Una banana
- **GIVEN** el usuario pagó la banana $ 2.790 el kilo, la banana tiene 36% de desperdicio y anota una mediana de 118 g
- **WHEN** mira el costo
- **THEN** la anotación cuesta $ 514, sobre 184 g pagados

#### Scenario: Suprema al horno
- **GIVEN** la suprema cuesta $ 10.000 el kilo y tiene 22,5 g de proteína cruda y 31 g cocida, cada 100 g
- **WHEN** el usuario anota 150 g de suprema al horno
- **THEN** la anotación cuesta $ 2.067, sobre 207 g crudos

#### Scenario: Osobuco hervido
- **GIVEN** el osobuco cuesta $ 10.000 el kilo, tiene 34% de hueso y 21,8 g de proteína cruda y 33,7 g cocida
- **WHEN** el usuario anota 150 g de osobuco cocido
- **THEN** la anotación cuesta $ 3.513, sobre 351 g pagados con hueso

#### Scenario: Muslo, sin dato
- **GIVEN** el muslo no tiene dato de hueso
- **WHEN** el usuario anota 150 g de muslo crudo
- **THEN** se cuentan 150 g

### Requirement: Lo que costó comer
El día SHALL decir en una frase cuánto costó lo anotado con precio, y cuántas anotaciones tienen precio sobre el total. Si hay proteína con precio, SHALL decir cuánto costaron 10 g de proteína ese día. SHALL nombrar la anotación que más costó. La semana SHALL mostrar el costo promedio de los días con anotaciones con precio. Con menos de la mitad de las anotaciones con precio, la frase SHALL decir que el total es parcial.

#### Scenario: Un día con casi todo con precio
- **GIVEN** hoy hay 10 anotaciones, 9 con precio, que suman $ 6.300 y 120 g de proteína
- **WHEN** el usuario mira el día
- **THEN** ve "Comer hoy te costó $ 6.300 (9 de 10 con precio). 10 g de proteína: $ 525. Lo que más costó: nalga, $ 2.800"

#### Scenario: Pocos precios
- **GIVEN** hoy hay 6 anotaciones y 2 tienen precio
- **WHEN** el usuario mira el día
- **THEN** la frase dice que es un total parcial, de 2 de 6

### Requirement: Contar el plato con palabras
La página SHALL ofrecer un campo para contar con palabras qué se comió. La API SHALL usar ese texto para reconocer las partes y los gramos de la porción típica. NO SHALL haber foto del plato. El resultado SHALL revisarse parte por parte antes de anotarse.

#### Scenario: Solo texto
- **WHEN** el usuario escribe "dos empanadas de carne y una manzana"
- **THEN** ve tres partes, dos empanadas y una manzana, con los gramos de la porción típica

#### Scenario: Foto con aclaración
- **GIVEN** ya no hay foto: la aclaración va en el mismo texto
- **WHEN** el usuario escribe "milanesa napolitana con la mitad de unas papas fritas"
- **THEN** la milanesa sale como milanesa napolitana y las papas con la mitad de la porción típica

#### Scenario: Sin foto
- **WHEN** el usuario abre "Anotar"
- **THEN** no hay botón para sacar una foto del plato

### Requirement: Preguntas de aclaración
Si la lectura deja dudas que cambian bastante las calorías, la página SHALL hacer como mucho 3 preguntas con respuestas en botones antes de mostrar el resultado: la cocción, el aceite o aderezo agregado, o si se comió todo. Cada respuesta SHALL cambiar la parte que corresponde o sumar una parte (por ejemplo, "Aceite, 1 cucharada, 14 g"). El usuario SHALL poder saltear las preguntas.

#### Scenario: Ensalada
- **GIVEN** el usuario escribió "ensalada de lechuga y tomate" sin decir el aderezo
- **WHEN** la página pregunta "¿Tiene aceite?" y el usuario elige "1 cucharada"
- **THEN** el resultado suma la parte "Aceite, 14 g"

### Requirement: Corregir el resultado con palabras
En el resultado, la página SHALL ofrecer "¿Qué cambio?" para corregir con una frase. La API SHALL recalcular a partir de las partes ya leídas y la frase. Los cambios hechos a mano en los gramos SHALL mantenerse salvo que la frase los cambie.

#### Scenario: Arroz integral
- **GIVEN** el resultado tiene "Arroz blanco, cocido, 180 g"
- **WHEN** el usuario escribe "era integral"
- **THEN** la parte pasa a "Arroz integral, cocido, 180 g"

### Requirement: Tus comidas de siempre
Si las partes leídas coinciden con una comida guardada o con una combinación que el usuario anotó al menos 3 veces en 30 días, la página SHALL ofrecer usarla, con los gramos de siempre. Esa comparación SHALL hacerse en el teléfono.

#### Scenario: Milanesa con puré de siempre
- **GIVEN** el usuario tiene guardada "Milanesa con puré" con 220 g de milanesa y 180 g de puré
- **WHEN** escribe "milanesa con puré" y la lectura reconoce una milanesa y un puré
- **THEN** la página ofrece "¿Es tu Milanesa con puré? 220 g y 180 g"

### Requirement: Tus porciones
La página SHALL recordar, por alimento, cuánto cambia el usuario los gramos estimados (la mediana de las últimas 10 correcciones). Con al menos 3 correcciones, SHALL aplicar ese factor a las estimaciones siguientes de ese alimento y decir "ajustado a tus porciones". El factor SHALL quedar entre 0,5 y 2.

#### Scenario: Siempre más fideos
- **GIVEN** en las últimas 4 lecturas el usuario subió los fideos de la estimación en 30%, 25%, 35% y 30%
- **WHEN** escribe "fideos con tuco" y la estimación da 200 g de fideos
- **THEN** ve 260 g "ajustado a tus porciones"

### Requirement: Lo que compraste
Al abrir "Anotar", la página SHALL mostrar primero "Lo que compraste": los productos de los tickets guardados en los últimos 14 días que están vinculados a un producto de SEPA con tabla válida. Cada uno SHALL decir su nombre, el tamaño del envase, el súper, la fecha y las calorías y proteínas del envase entero. La lista SHALL armarse en el teléfono con los gastos guardados, sin consultar BigQuery. Sin productos así, la sección NO SHALL verse.

#### Scenario: El paquete de fideos del martes
- **GIVEN** el martes el usuario guardó un ticket de Coto con "Fideos Matarazzo 500 g", vinculado a SEPA y con tabla
- **WHEN** el jueves abre "Anotar"
- **THEN** ve en "Lo que compraste" los fideos de 500 g, Coto, el martes, con las calorías y proteínas del paquete

#### Scenario: Un renglón sin vincular
- **GIVEN** el ticket tiene un renglón que no se vinculó a ningún producto de SEPA
- **WHEN** el usuario abre "Anotar"
- **THEN** ese renglón no aparece en "Lo que compraste"

#### Scenario: Un producto sin tabla
- **GIVEN** el ticket tiene un producto vinculado a SEPA que no tiene tabla
- **WHEN** el usuario abre "Anotar"
- **THEN** el producto aparece con "No tenemos su tabla" y el botón para cargarla desde el envase, y no se puede anotar hasta cargarla

#### Scenario: Productos que no se comen
- **GIVEN** el ticket tiene lavandina y papel higiénico
- **WHEN** el usuario abre "Anotar"
- **THEN** no aparecen, porque no tienen tabla nutricional

### Requirement: Porciones del paquete
Tocar un producto de "Lo que compraste" SHALL ofrecer ¼, ½, ¾ y el paquete entero, calculados sobre el tamaño del envase, y también gramos a mano. Elegido uno, la anotación SHALL quedar lista para confirmar con un toque en el momento que corresponde a la hora, como el resto de "Anotar".

#### Scenario: Medio paquete de fideos
- **GIVEN** los fideos son de 500 g
- **WHEN** el usuario elige "½"
- **THEN** queda lista una anotación de 250 g de esos fideos con sus calorías y proteínas

#### Scenario: Un envase en mililitros
- **GIVEN** una leche de 1.000 ml con tabla cada 100 ml
- **WHEN** el usuario elige "¼"
- **THEN** queda lista una anotación de 250 ml

### Requirement: El precio del ticket
Una anotación hecha desde "Lo que compraste" SHALL costar la parte del importe pagado en ese ticket por un envase. El costo de un envase es el importe del renglón dividido la cantidad. En el detalle, la anotación SHALL decir que el precio sale de tu ticket, con el súper y la fecha. No SHALL hacer falta cargar "Tu precio" a mano.

#### Scenario: Un cuarto de paquete
- **GIVEN** el ticket dice 2 paquetes de fideos por $ 3.000 en total
- **WHEN** el usuario anota ¼ de paquete
- **THEN** la anotación cuesta $ 375, "precio de tu ticket, Coto, martes"

### Requirement: Lo que queda del paquete
La página SHALL descontar, por renglón del ticket, lo anotado desde "Lo que compraste". Cuando lo anotado llega al total comprado (la cantidad del renglón por el envase), el producto NO SHALL aparecer más. Mientras tanto, SHALL decir cuánto queda redondeado a cuartos ("te queda la mitad"), como estimación. El usuario SHALL poder sacar un producto de la lista con "Ya no tengo".

#### Scenario: Se terminó el paquete
- **GIVEN** el usuario compró 1 paquete de fideos y ya anotó ½ y después ½
- **WHEN** abre "Anotar"
- **THEN** los fideos ya no aparecen en "Lo que compraste"

#### Scenario: Lo que queda
- **GIVEN** el usuario compró 1 paquete de 500 g y anotó 125 g
- **WHEN** abre "Anotar"
- **THEN** los fideos aparecen con "te quedan ¾"

#### Scenario: Lo regaló
- **WHEN** el usuario toca "Ya no tengo" en un producto
- **THEN** el producto deja de aparecer, y sus anotaciones anteriores quedan como estaban

### Requirement: Anotaciones que vienen del ticket
Una anotación hecha desde "Lo que compraste" SHALL guardarse con su origen "ticket", junto con los valores cada 100 g que tenía el producto en ese momento. Si la base cambia, la anotación no cambia. SHALL viajar con la cuenta como el resto de las anotaciones. Las anotaciones viejas hechas con la foto del plato SHALL seguir siendo válidas.

#### Scenario: Una anotación vieja de foto
- **GIVEN** el usuario tiene anotaciones del 15-12 hechas con la foto del plato
- **WHEN** abre ese día o lo sincroniza con su cuenta
- **THEN** las anotaciones se ven y se guardan igual que antes

#### Scenario: Una anotación del ticket en la cuenta
- **GIVEN** el usuario anotó ½ paquete de fideos desde "Lo que compraste"
- **WHEN** abre la cuenta en otro teléfono
- **THEN** ve la anotación con sus gramos, sus valores y su precio

### Requirement: Las anotaciones de antes no se recalculan solas
Una anotación guardada sin dato de hueso NO SHALL cambiar su costo. Una copia nueva o un precio cargado después SHALL contar el hueso, y el detalle SHALL decirlo.

#### Scenario: Anotación de antes
- **GIVEN** una anotación de alitas guardada sin dato de hueso
- **WHEN** el usuario mira ese día
- **THEN** el costo es el mismo que antes
