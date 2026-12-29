# fitness Specification

## Purpose

TBD - created by archiving change seccion-fitness. Update Purpose after archive.

## Requirements

### Requirement: Una sola sección Fitness
La sección `/fitness` SHALL juntar todo lo de comida y nutrición en tres pestañas: Hoy, Progreso y Alimentos. SHALL abrir en Hoy. La pestaña elegida SHALL verse en la dirección (`/fitness`, `/fitness/progreso`, `/fitness/alimentos`) para que se pueda volver y compartir.

#### Scenario: Entrar a Fitness
- **WHEN** el usuario abre Fitness desde el menú
- **THEN** ve la pestaña Hoy

### Requirement: El resumen de Hoy
Arriba de Hoy, la página SHALL mostrar un anillo de calorías con lo consumido y, si hay meta, la meta y lo disponible (Consumido 1.550, Meta 2.200, Disponible 650 kcal). Debajo SHALL mostrar barras de proteínas, hidratos y grasas contra sus metas, y una línea con lo que costó comer en el día. Sin metas, el anillo SHALL mostrar solo lo consumido y ofrecer poner una meta.

#### Scenario: Con meta de calorías
- **GIVEN** la meta es 2.200 kcal y el día suma 1.550
- **WHEN** el usuario abre Hoy
- **THEN** el anillo dice 70% de la meta, con Consumido 1.550, Meta 2.200 y Disponible 650 kcal

### Requirement: Acciones rápidas a la vista
Hoy SHALL mostrar siempre, sin abrir otro menú, cuatro acciones: Del súper, Escanear, Buscar y Repetir ayer. "Del súper" SHALL verse solo si "Lo que compraste" tiene productos para anotar, y SHALL abrir "Anotar" en esa sección. "Repetir ayer" SHALL verse solo si ayer tiene anotaciones. NO SHALL haber acción de foto del plato.

#### Scenario: Repetir ayer desde el resumen
- **GIVEN** ayer tiene anotaciones
- **WHEN** el usuario toca "Repetir ayer" en Hoy
- **THEN** hoy recibe lo de ayer, con "Deshacer"

#### Scenario: Del súper
- **GIVEN** el usuario guardó un ticket ayer con 6 productos con tabla
- **WHEN** toca "Del súper" en Hoy
- **THEN** se abre "Anotar" en "Lo que compraste" con esos 6 productos

#### Scenario: Sin tickets
- **GIVEN** el usuario no guardó tickets en los últimos 14 días
- **WHEN** abre Hoy
- **THEN** no ve "Del súper" y ve Escanear, Buscar y, si corresponde, Repetir ayer

### Requirement: Los momentos como tarjetas
Hoy SHALL mostrar desayuno, almuerzo, merienda, cena y colación como tarjetas con su subtotal de calorías y proteínas y un "+" que abre "Anotar" con ese momento elegido. Un momento vacío SHALL verse compacto, con su "+".

#### Scenario: Sumar a la merienda
- **WHEN** el usuario toca "+" en Merienda
- **THEN** se abre "Anotar" con Merienda elegida

### Requirement: Progreso
La pestaña Progreso SHALL mostrar las calorías y las proteínas de la semana y del mes contra la meta, con una frase y un gráfico cada una. También SHALL mostrar cuántos días seguidos lleva anotando el usuario y el costo promedio por día. Los días sin anotaciones NO SHALL contar en los promedios.

#### Scenario: Días seguidos
- **GIVEN** el usuario anotó algo en cada uno de los últimos 12 días
- **WHEN** abre Progreso
- **THEN** ve "12 días seguidos anotando"

### Requirement: Buscar alimentos
La pestaña Alimentos SHALL tener un buscador único sobre cortes, frutas, verduras, platos, productos del súper con tabla y productos propios, sin distinguir tildes. SHALL ofrecer filtros: Proteína barata, Proteína liviana, Fibra barata, Frutas, Verduras y Platos. Sin texto y sin filtro, SHALL mostrar Proteína barata.

#### Scenario: Buscar pollo
- **WHEN** el usuario escribe "pollo"
- **THEN** ve los cortes de pollo y los platos con pollo, y los productos del súper con tabla que digan pollo

#### Scenario: Ver frutas
- **WHEN** el usuario toca el filtro Frutas
- **THEN** ve las frutas con las calorías de una unidad típica

### Requirement: La ficha de un alimento
Tocar un alimento SHALL abrir su ficha con los valores cada 100 g (con el cocido, si lo hay), las porciones con sus gramos, el desperdicio si lo tiene, el precio si es del súper, la fuente, "Anotar" y, si es del súper, "Sumar a la compra".

#### Scenario: La ficha de la banana
- **WHEN** el usuario abre la banana
- **THEN** ve los valores cada 100 g, "1 mediana = 118 g", "Se tira el 36%: cáscara", la fuente y "Anotar"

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

### Requirement: Anotar caminatas y corridas
Hoy SHALL permitir anotar, en el día que se está mirando, una caminata o una corrida con su duración en minutos (de 1 a 600) y su ritmo en minutos por kilómetro (caminar de 8:00 a 20:00; correr de 3:00 a 10:00). Cada anotación SHALL mostrar tiempo, ritmo y distancia, y se SHALL poder borrar. Un valor fuera de rango SHALL rechazarse diciendo el rango.

#### Scenario: Una corrida
- **WHEN** anota que corrió 30 minutos a 6:00 por km
- **THEN** ve "Corriste 30 min a 6:00 por km" y 5 km

#### Scenario: Ritmo fuera de rango
- **WHEN** anota una caminata a 3:00 por km
- **THEN** no se guarda y ve el rango de ritmo para caminar

### Requirement: Calorías estimadas de la actividad
Con un peso anotado, cada actividad SHALL mostrar una estimación de las calorías gastadas por encima del reposo: kilos × kilómetros × 0,5 al caminar y × 1 al correr, redondeada a la decena y nombrada como estimación en terreno llano. Sin ningún peso anotado, SHALL mostrar tiempo y distancia y ofrecer anotar el peso.

#### Scenario: Con peso
- **GIVEN** el último peso es de 80 kg
- **WHEN** anota 5 km corriendo
- **THEN** ve "unas 400 kcal (estimación)"

#### Scenario: Sin peso
- **GIVEN** no hay ningún peso anotado
- **WHEN** anota una actividad
- **THEN** ve el tiempo y la distancia, sin calorías, y puede anotar su peso

### Requirement: La actividad es un dato aparte
Las calorías de la actividad NO SHALL sumarse ni restarse al total comido, a las metas ni a la estimación de gasto, y ningún texto SHALL decir que habilitan a comer más ni cuántas calorías quedan, faltan o sobran.

#### Scenario: Después de correr
- **GIVEN** una meta de 2.200 kcal
- **WHEN** anota una corrida
- **THEN** la meta y el total del día no cambian

### Requirement: Respaldo de la actividad
Las caminatas y corridas SHALL quedar en el teléfono y, con cuenta, respaldarse solo en el espacio personal, nunca en el de un hogar. "Borrar todo lo de Mis comidas" SHALL borrarlas también.

#### Scenario: Otro teléfono
- **WHEN** entra con la misma cuenta en otro teléfono
- **THEN** ve las actividades anotadas
