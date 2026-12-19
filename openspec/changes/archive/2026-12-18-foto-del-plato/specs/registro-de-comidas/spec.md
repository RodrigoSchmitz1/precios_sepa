## ADDED Requirements

### Requirement: Anotar desde la foto del plato
"Anotar" SHALL ofrecer sacar o elegir una foto del plato. La API SHALL devolver las partes que reconoce, cada una con el alimento de nuestras bases que más se parece, crudo o cocido, y los gramos estimados. La página SHALL mostrar todas las partes antes de anotar, con sus gramos editables y sus calorías y proteínas, y SHALL dejar cambiar el alimento, sacar una parte y sumar otra con el buscador. Nada SHALL anotarse sin que el usuario toque "Anotar todo". Usar la foto del plato SHALL ser gratis y no SHALL pedir cuenta.

#### Scenario: Milanesa con puré
- **GIVEN** la foto muestra una milanesa con puré de papas
- **WHEN** el usuario la saca desde "Anotar"
- **THEN** ve dos partes, "Milanesa de carne, frita" y "Puré de papas", con gramos estimados, sus calorías y un total, listas para revisar

#### Scenario: Corregir los gramos
- **GIVEN** la foto estimó 150 g de milanesa
- **WHEN** el usuario cambia a 220 g y toca "Anotar todo"
- **THEN** la milanesa queda anotada con 220 g y sus valores calculados sobre 220 g

#### Scenario: Cambiar el alimento
- **GIVEN** la foto reconoció "Arroz blanco, cocido" y era arroz integral
- **WHEN** el usuario toca la parte y elige otro alimento en el buscador
- **THEN** la parte toma los valores del alimento elegido y conserva los gramos

### Requirement: Los valores salen de nuestras bases y, si faltan, se estiman a la vista
Los valores nutricionales de cada parte SHALL salir de las bases de Changuito (cortes, frutas y verduras, platos, productos del súper con tabla o productos propios) cuando la parte coincide con un alimento de ellas. Una parte que no coincide con ninguno SHALL registrarse igual con los valores cada 100 g que estimó la IA, marcada "estimada por la IA", siempre que esos valores pasen la validación de las tablas nutricionales. Una parte cuyos valores estimados no pasan la validación SHALL mostrarse "sin valores", con el nombre que dio el modelo, y SHALL quedar afuera de "Anotar todo" hasta que el usuario elija un alimento o la saque. El usuario SHALL poder editar el nombre, los gramos y los valores de una parte estimada, o cambiarla por un alimento de las bases. Las anotaciones con valores estimados SHALL llevar el origen "estimado" y NO SHALL presentarse como valor de referencia del USDA.

#### Scenario: Una parte que no está en la base se registra igual
- **GIVEN** la foto muestra un locro, que no está en ninguna base
- **WHEN** la página muestra las partes
- **THEN** el locro aparece con "No la teníamos en la base: la IA estimó estos valores", con sus calorías y proteínas, y "Anotar todo" lo suma con el resto

#### Scenario: Editar una parte estimada
- **GIVEN** el locro estimado con 120 kcal cada 100 g
- **WHEN** el usuario cambia el nombre, los gramos o los valores y toca "Anotar todo"
- **THEN** la anotación queda con lo que editó y el origen "estimado"

#### Scenario: Valores estimados que no cierran
- **GIVEN** la IA estimó valores que no pasan la validación
- **WHEN** la página muestra las partes
- **THEN** la parte aparece "sin valores" y "Anotar todo" suma solo las demás hasta que el usuario elija un alimento o la saque

### Requirement: La estimación se dice como estimación
La página SHALL decir que los gramos son una estimación hecha a partir de la foto y que conviene revisarlos. Cada anotación hecha desde una foto SHALL quedar marcada "desde foto", con los gramos que se confirmaron.

#### Scenario: Aviso a la vista
- **WHEN** el usuario ve las partes leídas de la foto
- **THEN** lee "Los gramos son una estimación por la foto. Revisalos antes de anotar"

### Requirement: Base de platos
`GET /api/nutricion/platos` SHALL devolver platos comunes en la Argentina, como milanesa, fideos, arroz, puré, empanada y pizza, con sus valores cada 100 g, las porciones típicas en gramos, la fuente y la licencia. Cada valor SHALL pasar la validación de las tablas nutricionales. Los platos SHALL aparecer también en el buscador de Mis comidas. Servir la base NO SHALL consultar BigQuery.

#### Scenario: Buscar fideos
- **WHEN** el usuario escribe "fideos" en el buscador de Mis comidas
- **THEN** ve "Fideos cocidos" con sus valores cada 100 g y la porción "1 plato" en gramos

### Requirement: La foto del plato no se guarda
La foto SHALL llegar en memoria, mandarse a Gemini y descartarse. La respuesta SHALL armarse solo con las partes, sus alimentos, los gramos y el estado de cocción. La lectura SHALL compartir los topes por IP y por día de la lectura de tickets, y su interruptor. Al llegar a un tope, la página SHALL decirlo y dejar el buscador a mano.

#### Scenario: Foto sin comida
- **GIVEN** la foto no muestra comida
- **WHEN** la API la lee
- **THEN** la página dice "No encontramos comida en la foto" y vuelve al buscador
