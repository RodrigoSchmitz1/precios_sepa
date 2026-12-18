# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
