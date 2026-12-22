## MODIFIED Requirements

### Requirement: El resumen de Hoy
Hoy SHALL abrir con las calorías del día en grande y una barra de pesas con un disco por comida anotada, de tamaño según sus calorías y con el color de esa comida. SHALL decir cuánto queda o cuánto se pasó de la meta. Debajo SHALL mostrar proteínas, hidratos y grasas contra sus metas y lo que costó comer. Sin meta de calorías SHALL ofrecer poner una. Pasarse NO SHALL mostrarse como error.

#### Scenario: Con meta de calorías
- **GIVEN** la meta es 2.200 kcal y el día suma 1.550
- **WHEN** el usuario abre Hoy
- **THEN** ve 1.550, "Te quedan 650 kcal" y un disco por cada comida anotada

#### Scenario: Por encima de la meta
- **GIVEN** la meta es 2.200 kcal y el día suma 2.350
- **WHEN** el usuario abre Hoy
- **THEN** ve "Te pasaste por 150 kcal", sin color de alerta

#### Scenario: Sin meta de calorías
- **GIVEN** el usuario no puso meta de calorías
- **WHEN** abre Hoy con 1.550 kcal anotadas
- **THEN** ve 1.550 y "Poner una meta diaria", sin porcentaje

#### Scenario: Sin animación
- **GIVEN** el teléfono no puede mostrar la animación o la descarga falla
- **WHEN** el usuario abre Hoy
- **THEN** ve el dibujo del ayudante, las calorías y las comidas, y puede anotar igual

### Requirement: Acciones rápidas a la vista
Hoy SHALL mostrar siempre un botón por comida para anotar en ella. Al tocarlo, "Anotar" SHALL ofrecer Buscar, Código y Del súper. "Código" SHALL leer el código de barras de un producto. "Del súper" SHALL verse solo si "Lo que compraste" tiene productos para anotar. "Repetir ayer" SHALL verse en Hoy solo si ayer tiene anotaciones. NO SHALL haber acción de foto del plato.

#### Scenario: Repetir ayer desde el resumen
- **GIVEN** ayer tiene anotaciones
- **WHEN** el usuario toca "Repetir ayer" en Hoy
- **THEN** hoy recibe lo de ayer, con "Deshacer"

#### Scenario: Del súper
- **GIVEN** el usuario guardó un ticket ayer con 6 productos con tabla
- **WHEN** toca Cena en Hoy
- **THEN** se abre "Anotar" con Cena elegida y esos 6 productos a la vista

#### Scenario: Sin tickets
- **GIVEN** el usuario no guardó tickets en los últimos 14 días
- **WHEN** toca Cena en Hoy
- **THEN** no ve "Del súper" y ve Buscar y Código

### Requirement: Los momentos como tarjetas
Hoy SHALL mostrar desayuno, almuerzo, merienda, cena y colación como discos, con sus calorías o un "+" si están vacíos. Lo comido SHALL verse como cartas con la foto del producto, o un icono si no la tiene, el nombre, la porción y las calorías. SHALL poder verse también como lista. Tocar un alimento SHALL mostrar el resto: gramos, proteínas, precio y su origen, fuente, copiar a hoy si es de otro día, y borrar.

#### Scenario: Sumar a la merienda
- **WHEN** el usuario toca Merienda
- **THEN** se abre "Anotar" con Merienda elegida

#### Scenario: Corregir los gramos
- **GIVEN** el desayuno tiene 200 g de leche
- **WHEN** el usuario toca la leche y escribe 250
- **THEN** cambian las calorías de la carta, del disco y del día

#### Scenario: Un alimento sin foto
- **GIVEN** el almuerzo tiene pechuga de pollo
- **WHEN** el usuario mira esa carta
- **THEN** ve un icono en el lugar de la foto, con el mismo tamaño

### Requirement: Progreso
La pestaña Progreso SHALL mostrar las calorías y las proteínas de la semana y del mes contra la meta, con una frase y un gráfico cada una. Al entrar SHALL verse solo las calorías de la semana; las proteínas de la semana y el mes SHALL estar a un toque. También SHALL mostrar cuántos días seguidos lleva anotando el usuario y el costo promedio por día. Los días sin anotaciones NO SHALL contar en los promedios.

#### Scenario: Días seguidos
- **GIVEN** el usuario anotó algo en cada uno de los últimos 12 días
- **WHEN** abre Progreso
- **THEN** ve "12 días seguidos anotando"

#### Scenario: Abrir el mes
- **WHEN** el usuario toca "Todo el mes" en Progreso
- **THEN** ve las calorías y las proteínas del mes, cada una con su frase y su gráfico

## ADDED Requirements

### Requirement: Anotar carga la barra
Al anotar, el disco de esa comida SHALL entrar en la barra; al tocarla SHALL cambiar el color del fondo y subir la cifra. La anotación SHALL quedar guardada antes del movimiento, y el movimiento NO SHALL bloquear la pantalla. Con "Reducir movimiento", el resultado final SHALL verse al instante.

#### Scenario: Anotar un producto
- **GIVEN** el día suma 1.122 kcal
- **WHEN** el usuario anota 150 g de fideos, 386 kcal, en Cena
- **THEN** entra el disco de Cena, la cifra sube a 1.508 y un aviso ofrece "Deshacer"

#### Scenario: Salir en el medio
- **WHEN** el usuario cambia de pestaña mientras el disco entra
- **THEN** la anotación queda guardada y al volver el disco está en la barra

#### Scenario: Reducir movimiento
- **GIVEN** el teléfono tiene "Reducir movimiento"
- **WHEN** el usuario anota un producto
- **THEN** ve la cifra y el disco finales sin que nada se mueva
