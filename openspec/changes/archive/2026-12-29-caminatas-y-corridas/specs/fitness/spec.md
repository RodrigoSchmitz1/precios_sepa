# Spec Delta

## ADDED Requirements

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
