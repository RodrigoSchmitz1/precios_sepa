# ayudante Specification

## Purpose

TBD - created by archiving change ayudante-fitness. Update Purpose after archive.

## Requirements

### Requirement: Elegir el ayudante
La primera vez que el usuario abre Fitness, la página SHALL ofrecer elegir el ayudante: el gorila, la coneja o "Sin mascota". La página SHALL preguntar, sin obligar, cómo quiere el usuario que le digan, y usar ese apodo al principio del consejo de Hoy y en el saludo del panel. La mascota no SHALL tener nombre propio. El usuario SHALL poder cambiar la elección y el apodo después. Sin mascota, los consejos SHALL verse igual, sin dibujo. Las ilustraciones SHALL ser propias del proyecto, la mascota SHALL sonreír en todas sus expresiones y SHALL llevar una remera que diga "Changuito".

#### Scenario: Elegir la coneja
- **WHEN** el usuario elige la coneja y pide que le digan "Rodri"
- **THEN** los consejos de Fitness aparecen con la coneja sonriente, con su musculosa de Changuito, y el consejo de Hoy empieza con "Rodri,"

#### Scenario: Sin mascota
- **WHEN** el usuario elige "Sin mascota"
- **THEN** ve los mismos consejos en una tarjeta, sin dibujo

### Requirement: Consejos que salen de tus datos
Los consejos SHALL salir de reglas que corren en el teléfono, con lo anotado, las metas, el peso y el objetivo, sin pedidos a una IA. Cada consejo SHALL tener un dato concreto del usuario y, si corresponde, una acción. Hoy SHALL mostrar un solo consejo por vez, el de mayor prioridad. El mismo consejo NO SHALL repetirse antes de 3 días, y "No me interesa" SHALL silenciarlo.

#### Scenario: Silenciar un consejo
- **GIVEN** el usuario tocó "No me interesa" en el consejo de verduras
- **WHEN** vuelve a cumplirse la condición
- **THEN** ese consejo no aparece y se muestra el siguiente

### Requirement: Proteína en cada comida
La meta de proteína por comida SHALL ser 0,4 g por kilo de peso, redondeada a 5 g, o 30 g si no hay peso. Si la cena todavía no está anotada y al día le faltan al menos 25 g para su meta, el consejo SHALL proponer hasta 3 opciones que la cubran, tomadas de los menús que rinden y de los cortes, con su costo solo si hay precio.

#### Scenario: Le falta proteína a la cena
- **GIVEN** el usuario pesa 75 kg, su meta es 140 g y a las 19 lleva 95 g
- **WHEN** abre Hoy
- **THEN** el ayudante dice que le faltan 45 g y propone, por ejemplo, "Pollo con arroz: 200 g de pechuga, 46 g de proteína"

### Requirement: Lo que llena con pocas calorías
Con el objetivo de bajar, o con menos del 25% de las calorías del día por delante, el ayudante SHALL poder sugerir alimentos de menos de 100 kcal cada 100 g, priorizando papa hervida, zapallo, verduras y frutas. SHALL decir "barato" solo si hay un precio (de referencia del INDEC, de los usuarios o el propio) y SHALL nombrar la fuente y el mes del precio. Sin precio, SHALL hablar de calorías y saciedad.

#### Scenario: Papa con precio de referencia
- **GIVEN** el objetivo es bajar y hay precio de referencia del INDEC para la papa
- **WHEN** aparece el consejo
- **THEN** dice que 300 g de papa hervida son unas 230 kcal y llenan mucho, con su costo y "precio promedio GBA, INDEC, noviembre"

#### Scenario: Sin precio
- **GIVEN** no hay ningún precio del zapallo
- **WHEN** el ayudante lo sugiere
- **THEN** habla de calorías y saciedad, sin decir que es barato

### Requirement: Reacción al anotar
Después de anotar una comida, el ayudante SHALL mostrar una frase corta sobre esa comida: festejar si llega a la proteína por comida, o sugerir con qué completarla. SHALL desaparecer sola y no bloquear la pantalla.

#### Scenario: Buen almuerzo
- **GIVEN** la proteína por comida es 30 g
- **WHEN** el usuario anota un almuerzo con 34 g
- **THEN** ve una frase como "¡34 g de proteína, bien ahí!"

### Requirement: Foco de la semana
Cada lunes, o la primera vez que el usuario abre Fitness en la semana, el ayudante SHALL repasar la semana anterior en tres datos (días anotados, proteína promedio contra la meta y, si hay, el cambio de peso) y SHALL proponer un solo hábito para la semana, elegido de lo que más se alejó de la meta. El usuario SHALL poder aceptarlo, cambiarlo por otro de la lista o no tener foco. Progreso SHALL mostrar cuántos días de la semana se cumplió.

#### Scenario: Desayunos flojos
- **GIVEN** la semana pasada el desayuno promedió 8 g de proteína
- **WHEN** el usuario abre Fitness el lunes
- **THEN** el ayudante propone "Esta semana: 25 g de proteína en el desayuno", y Progreso muestra "3 de 7 días" a mitad de semana

### Requirement: Preguntale al ayudante
El panel del ayudante SHALL ofrecer preguntas en botones ("¿Qué ceno?", "¿Cómo voy?", "¿Qué me llena con pocas calorías?", "¿Qué proteína barata hay?", "¿Por qué 30 g de proteína?") y SHALL responderlas con los datos del usuario, sin IA. El texto libre SHALL llevarse a la pregunta más parecida, sin distinguir tildes ni mayúsculas. Si no hay una parecida, SHALL ofrecer los botones.

#### Scenario: Qué ceno
- **GIVEN** al día le quedan 600 kcal y 40 g de proteína
- **WHEN** el usuario toca "¿Qué ceno?"
- **THEN** ve hasta 3 cenas que entran en 600 kcal y suman al menos 35 g de proteína, primero las que el usuario come seguido y después los menús que rinden, con "Anotar"

#### Scenario: Texto libre
- **WHEN** escribe "que como a la noche"
- **THEN** recibe la respuesta de "¿Qué ceno?"

### Requirement: Tono y cuidados
El ayudante SHALL hablar en voseo, informal y siempre con palabras de aliento. NO SHALL retar, culpar, opinar del cuerpo ni mandar al usuario a un profesional. NO SHALL felicitar un día con menos calorías que el mínimo de `objetivo-y-progreso`: en ese caso SHALL alentar a comer bien. Con menos de 18 años, o con embarazo o lactancia marcados, NO SHALL dar consejos para bajar de peso.

#### Scenario: Comer muy poco
- **GIVEN** el usuario anotó menos de 1.200 kcal en 3 días de la semana
- **WHEN** abre Hoy
- **THEN** el ayudante no festeja y lo alienta a comer bien ("Para rendir hay que comer: hoy sumale una buena cena"), sin reto ni derivación

#### Scenario: Se pasó de calorías
- **GIVEN** el día cerró 300 kcal arriba de la meta
- **WHEN** el usuario mira Hoy al día siguiente
- **THEN** el ayudante no reta y, si dice algo, es para seguir ("Un día no cambia nada, hoy arrancamos de nuevo")

### Requirement: Menús que rinden
El ayudante SHALL tener una lista cerrada de menús argentinos baratos y completos (por ejemplo, milanesa con puré, milanesa con ensalada, pollo con arroz, guiso de lentejas, tarta de verdura con huevo, fideos con atún), cada uno con sus partes en gramos de las bases y su nutrición calculada. SHALL usarlos para sugerir comidas aunque no haya precios. Un menú SHALL decir su costo solo si todas sus partes tienen precio.

#### Scenario: Sin ningún precio
- **GIVEN** no hay precios de ninguna parte
- **WHEN** el usuario toca "¿Qué ceno?"
- **THEN** igual ve menús como "Milanesa con ensalada", con calorías y proteína, sin costo

### Requirement: Precios de referencia
La API SHALL servir `GET /api/nutricion/precios-de-referencia` con los precios promedio por kilo de una fuente pública (INDEC, GBA) para las frutas, verduras y carnes de las bases que la fuente tenga, con el mes y la fuente. El costo SHALL contar lo que se compra y no se come (cáscara, hueso y merma de cocción). NO SHALL usar precios de catálogos de cadenas. Si la última serie tiene más de 2 meses, el ayudante NO SHALL usarla.

#### Scenario: Serie vieja
- **GIVEN** el último mes de la serie es agosto y hoy es diciembre
- **WHEN** el ayudante arma un consejo con papa
- **THEN** no muestra precio de la papa

### Requirement: Precios de los usuarios
El ayudante SHALL usar el "Tu precio" que cada usuario carga para sus alimentos. Cuando las señales anónimas estén prendidas, SHALL poder usar también la mediana de los precios que cargaron los usuarios de la zona en los últimos 30 días, solo con al menos 5 usuarios distintos, y diciendo "precio de usuarios de tu zona". Con menos, NO SHALL mostrarlo.

#### Scenario: Pocos usuarios
- **GIVEN** solo 3 usuarios de la zona cargaron el precio del zapallo
- **WHEN** el ayudante sugiere zapallo
- **THEN** no muestra un precio de usuarios

### Requirement: El ayudante al costado del panel
En Hoy, el ayudante SHALL flotar al costado del panel de calorías, sin fondo propio, con el anillo y las barras más grandes. SHALL decir como mucho una frase corta, que se va sola. El consejo completo, las preguntas y el foco SHALL verse solo al desplegarlo tocando al ayudante. Sin mascota el panel SHALL verse como antes, con un botón para preguntar.

#### Scenario: Entrar a Hoy
- **WHEN** el usuario con mascota abre Hoy
- **THEN** ve el ayudante al costado del panel con una frase corta, y ningún párrafo

### Requirement: Hablarle al ayudante
Si el navegador dicta, Hoy SHALL ofrecer "Hablar". Una pregunta conocida SHALL responderse en el teléfono; lo demás SHALL llegar escrito a "Contar con palabras" para que la persona lo revise antes de mandarlo. El ayudante no contesta con voz.

#### Scenario: Anotar hablando
- **WHEN** el usuario dice "anotá dos huevos"
- **THEN** se abre "Contar con palabras" con "dos huevos" escrito, sin haberlo enviado
