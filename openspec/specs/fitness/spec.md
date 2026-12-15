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
Hoy SHALL mostrar siempre, sin abrir otro menú, cuatro acciones: Foto del plato, Escanear, Buscar y Repetir ayer. "Repetir ayer" SHALL verse solo si ayer tiene anotaciones. Una acción que no está disponible (la foto con el interruptor apagado) NO SHALL verse.

#### Scenario: Repetir ayer desde el resumen
- **GIVEN** ayer tiene anotaciones
- **WHEN** el usuario toca "Repetir ayer" en Hoy
- **THEN** hoy recibe lo de ayer, con "Deshacer"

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
