## ADDED Requirements

### Requirement: Registro de peso
El usuario SHALL poder anotar su peso del día en kilos, con un decimal, entre 30 y 300 kg. Un segundo peso del mismo día SHALL reemplazar al primero. Progreso SHALL mostrar los pesos y la tendencia, que es el promedio de los últimos 7 pesos anotados hasta cada día.

#### Scenario: Un día aislado
- **GIVEN** los últimos 7 pesos son 80,0, 79,8, 79,9, 79,6, 79,7, 79,5 y 81,0
- **WHEN** el usuario mira Progreso
- **THEN** la tendencia dice 79,9 kg, y el 81,0 se ve como un punto suelto

### Requirement: Objetivo
El usuario SHALL poder elegir un objetivo: bajar, mantener o subir de peso, con un peso meta opcional. Con peso meta y al menos 14 días de tendencia, Progreso SHALL decir el ritmo por semana y la fecha en que se llegaría a ese ritmo, en formato es-AR. Si el ritmo va en contra del objetivo, SHALL decirlo sin fecha.

#### Scenario: Bajando
- **GIVEN** el objetivo es bajar a 75 kg, la tendencia es 79,0 kg y baja 0,5 kg por semana
- **WHEN** el usuario mira Progreso
- **THEN** ve "Bajás 0,5 kg por semana. A este ritmo llegás a 75 kg en 8 semanas" y la fecha

### Requirement: Metas sugeridas
Con sexo, edad, altura, peso, actividad y objetivo, la app SHALL sugerir:
- **calorías**: el gasto estimado (Mifflin-St Jeor × factor de actividad), con −20% para bajar, sin cambio para mantener y +10% para subir;
- **proteína**: 1,6 g por kilo de peso;
- **grasas**: 25% de las calorías;
- **hidratos**: el resto.

Las calorías sugeridas NO SHALL bajar de 1.500 en hombres ni de 1.200 en mujeres. La sugerencia SHALL mostrarse con la cuenta y la palabra "estimación", y aplicarse solo si el usuario la acepta. Con menos de 18 años, o con embarazo o lactancia marcados, NO SHALL sugerir metas y SHALL recomendar consultar a un profesional.

#### Scenario: Sugerencia para bajar
- **GIVEN** un hombre de 30 años, 180 cm, 80 kg, actividad moderada (factor 1,55) y objetivo bajar
- **WHEN** pide la sugerencia
- **THEN** ve unas 2.210 kcal (gasto estimado de 2.759 menos 20%) y 128 g de proteína, marcadas como estimación, con "Aceptar" y "Editar"

#### Scenario: Menor de edad
- **GIVEN** el usuario puso 16 años
- **WHEN** pide la sugerencia
- **THEN** no ve metas sugeridas y lee que conviene consultar a un profesional

### Requirement: Ajuste con tus datos
Con al menos 14 días con peso y con comidas anotadas dentro de los últimos 21, la app SHALL estimar el gasto real: calorías promedio comidas − (cambio de la tendencia en kg × 7.700 ÷ días). Si difiere en más de 150 kcal del gasto usado para la meta, SHALL proponer ajustar la meta con la cuenta a la vista. El ajuste NO SHALL bajar las calorías por debajo del mínimo ni proponer bajar más de 1% del peso por semana.

#### Scenario: Gasta más de lo estimado
- **GIVEN** en 21 días el usuario comió en promedio 2.200 kcal y su tendencia bajó 1,2 kg
- **WHEN** la app calcula el ajuste
- **THEN** estima un gasto de 2.640 kcal y, si la meta usaba 2.400, propone subir la meta y muestra la cuenta

### Requirement: Peso y perfil se cuidan como datos de salud
El peso, el perfil (sexo, edad, altura y actividad) y el objetivo SHALL guardarse en el teléfono y, con sesión, solo en el espacio personal de la cuenta, nunca en el de un hogar. "Borrar todo lo de Mis comidas" SHALL borrarlos también. Privacidad SHALL decir qué se guarda y dónde.

#### Scenario: Usuario en un hogar
- **GIVEN** el usuario está en un hogar compartido
- **WHEN** anota su peso
- **THEN** nadie del hogar lo ve
