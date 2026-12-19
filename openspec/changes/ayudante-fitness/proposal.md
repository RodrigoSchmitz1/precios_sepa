## Why

Fitia, y casi todas las apps de calorías, te piden peso, altura y objetivo una vez, calculan calorías y macros, y después solo muestran el día. Nadie te acompaña a lograr el objetivo: no te dice que a la cena le faltó proteína, que la papa y el zapallo llenan mucho por pocas calorías y poca plata, ni cómo venís en la semana. Changuito tiene lo que hace falta para hacerlo: lo que anotás, tus metas y tu peso (`objetivo-y-progreso`), la nutrición de cada alimento y los precios. Le falta alguien que lo diga a tiempo, con buena onda.

## What Changes

- **Un ayudante con mascota.** El usuario elige un gorila o una coneja (ilustraciones propias, no personajes de otros), siempre sonrientes y con una musculosa que dice "Changuito". La mascota no tiene nombre; se le puede decir al ayudante cómo llamar al usuario, o elegir no tener mascota. Habla informal, en voseo, y siempre con palabras de aliento.
- **Consejos que salen de tus datos.** Un catálogo de reglas en el teléfono, sin IA y sin costo:
  - proteína en cada comida (0,4 g por kilo, unos 30 g);
  - lo que llena con pocas calorías y es barato (papa, zapallo);
  - verduras y fibra;
  - la constancia;
  - el ritmo del peso;
  - lo que costó comer.

  Cada consejo trae un dato y una acción ("Anotar", "Ver alimentos", "Sumar a la compra").
- **Reacción al anotar.** Una frase corta después de cada comida ("¡30 g de proteína en el almuerzo, bien ahí!").
- **Foco de la semana.** Cada lunes, el ayudante repasa la semana y propone un solo hábito ("Esta semana: 30 g de proteína en el desayuno"). Durante la semana muestra cuántos días lo cumpliste. Es lo que hace que la app acompañe el objetivo y no solo lo registre.
- **Preguntale.** Botones con preguntas que responde con tus datos: "¿Qué ceno?", "¿Cómo voy?", "¿Qué me llena con pocas calorías?", "¿Qué proteína barata hay?" y "¿Por qué 30 g?". También acepta texto libre, que se lleva a la pregunta más parecida, como hacía DESO.
- **Menús que rinden.** Una lista cerrada de menús argentinos baratos y completos (milanesa con puré, milanesa con ensalada, pollo con arroz, guiso de lentejas…). Con ellos el ayudante sugiere comidas aunque no haya ningún precio.
- **Precios, cuando los hay.** Para decir "barato" sin los catálogos de las cadenas se usan:
  - los precios promedio del INDEC para el GBA (papa, cebolla, zapallo y otros);
  - el "Tu precio" del usuario;
  - cuando se prendan las señales anónimas, la mediana de los precios que cargaron al menos 5 usuarios de la zona.

  Sin precio, no se dice que es barato.
- **Cuidados.** Nunca reta, nunca opina del cuerpo y nunca manda a un profesional. Si el usuario come muy poco, no lo felicita: lo alienta a comer bien. Con menos de 18 años, o con embarazo o lactancia, no da consejos para bajar de peso.
- Fuera de este change: el chat libre con IA. Queda para cuando se pague Gemini, detrás de un interruptor.

## Capabilities

### New Capabilities
- `ayudante`: la mascota, los consejos, la reacción al anotar, el foco de la semana, las preguntas y los cuidados.

### Modified Capabilities
(ninguna: se apoya en `fitness` y `registro-de-comidas` sin cambiar sus requirements)

## Impact

- Frontend:
  - `utils/ayudante/`: reglas, textos y preguntas, funciones puras con tests;
  - `components/ayudante/`: globo, panel de preguntas y elección de mascota;
  - las ilustraciones en WebP;
  - lugares en Hoy y en Progreso de Fitness.
- API: `orquestacion/scripts/armar_precios_de_referencia.py` y `api/datos/precios_de_referencia.json`, una vez por mes y sin BigQuery; el tipo `ayudante` en el espacio personal.
- Depende de `seccion-fitness`. Con `objetivo-y-progreso`, usa el peso y el objetivo; sin él, usa valores por defecto y lo dice.
- Costo cero.
