# Spec Delta

## Purpose

Darle al usuario un historial que crece con la constancia de cargar sus compras (nivel, insignias y distintivo de socio fundador), como razón para volver cada semana, sin pagar por acción y sin prometer premios concretos.

## ADDED Requirements

### Requirement: Historial calculado con tus gastos
La app SHALL mostrar el historial del usuario calculado con sus gastos reales del súper:
- semanas con al menos una compra cargada;
- racha actual de semanas seguidas;
- tickets leídos por foto;
- productos reconocidos con SEPA;
- ahorro conseguido en promos y bancos.

Los gastos de ejemplo SHALL no contar. El historial SHALL calcularse en el teléfono, sin mandar datos nuevos a la API.

#### Scenario: Usuario con seis semanas
- **GIVEN** el usuario cargó compras en 6 semanas distintas, 4 de ellas seguidas hasta la actual, con 3 tickets por foto
- **WHEN** abre Tu historial
- **THEN** ve 6 semanas, racha de 4 y 3 tickets leídos por foto

#### Scenario: Solo el ejemplo
- **GIVEN** el usuario solo ve el mes de ejemplo
- **WHEN** abre Tu historial
- **THEN** ve el historial en cero, con la acción para cargar su primer gasto

### Requirement: Nivel por constancia
El nivel SHALL depender solo de las semanas con compras cargadas, en cuatro escalones: "Recién llegado" (1), "Constante" (4), "De la casa" (12) y "Referente" (26). SHALL mostrarse con una barra de progreso al nivel siguiente ("te faltan 3 semanas"). Cargar muchos tickets en una misma semana SHALL no subir el nivel.

#### Scenario: Diez tickets en una semana
- **GIVEN** un usuario nuevo carga 10 tickets en la misma semana
- **WHEN** abre Tu historial
- **THEN** está en "Recién llegado", con 1 semana, y le faltan 3 para "Constante"

#### Scenario: Paso de nivel
- **GIVEN** el usuario tiene 11 semanas con compras
- **WHEN** carga una compra en una semana nueva
- **THEN** pasa a "De la casa" y la app lo celebra una sola vez

### Requirement: Insignias por hitos
La app SHALL otorgar insignias por hitos que se pueden comprobar con los datos del teléfono:
- primer gasto;
- primer ticket por foto;
- 4 semanas seguidas;
- 12 semanas seguidas;
- primer reintegro marcado como cobrado;
- un mes dentro del presupuesto;
- hogar compartido con otra persona;
- 100 productos reconocidos.

Las insignias que faltan SHALL verse apagadas, con lo que hay que hacer para ganarlas.

#### Scenario: Primer ticket por foto
- **GIVEN** un usuario sin tickets por foto
- **WHEN** guarda su primer gasto leído de una foto
- **THEN** gana la insignia "Primer ticket" y la ve en Tu historial con su fecha

### Requirement: Distintivo de socio fundador
Quien carga su primer gasto real antes de la fecha de cierre de fundadores SHALL tener el distintivo "Socio fundador desde <mes y año>". La fecha de cierre SHALL estar en un solo lugar de la configuración y, mientras no esté definida, el distintivo SHALL seguir abierto. Con cuenta, la fecha de alta SHALL guardarse en el espacio sincronizado.

#### Scenario: Alta antes del cierre
- **GIVEN** no hay fecha de cierre definida
- **WHEN** el usuario carga su primer gasto real en diciembre de 2026
- **THEN** ve "Socio fundador desde diciembre 2026"

#### Scenario: Cambio de teléfono con cuenta
- **GIVEN** un socio fundador con cuenta entra desde otro teléfono
- **WHEN** se sincroniza
- **THEN** conserva la fecha de alta original

### Requirement: Lo que se promete y lo que no
El cartel de socios fundadores SHALL decir que el historial cuenta desde hoy y que, cuando lleguen premios de marcas, se ofrecen primero a quienes tienen más historial. SHALL no mencionar puntos canjeables, montos, premios concretos ni fechas. "Más info" SHALL aclarar que el historial no es dinero ni se canjea, y que solo se comparte con marcas con consentimiento aparte.

#### Scenario: Leer el cartel
- **WHEN** el usuario toca "Más info" en el cartel
- **THEN** lee que el historial no se canjea por dinero y que nada se comparte sin su permiso

### Requirement: Compartir una insignia
Cada insignia ganada SHALL poder compartirse como imagen, con el nombre de la insignia, el nivel y el enlace a Changuito, sin montos ni datos de compras.

#### Scenario: Compartir "4 semanas seguidas"
- **WHEN** el usuario toca compartir en esa insignia
- **THEN** se abre el menú de compartir del teléfono con una imagen que no muestra montos ni productos
