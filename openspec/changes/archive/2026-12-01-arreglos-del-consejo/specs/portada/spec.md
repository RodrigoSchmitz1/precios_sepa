## MODIFIED Requirements

### Requirement: La portada arranca por tu lista
Debajo del buscador, la portada SHALL tener una sola tarjeta de tu compra:
- **Con lista y zona:** SHALL decir en qué cadena cerca sale más barata y cuánto, con la misma cifra que Mi compra, y cuánto más sale en la siguiente opción, no en la más cara. La tarjeta SHALL llevar a Mi compra.
- **Con lista y sin zona:** SHALL NOT nombrar una cadena ganadora. SHALL decir cuántos productos tiene la lista e invitar a elegir la zona para saber en qué súper cerca conviene.
- **Sin lista:** SHALL invitar a armar la compra y ofrecer "Ver un ejemplo".

#### Scenario: Con lista y zona
- **GIVEN** la zona es Palermo y la lista tiene 12 productos, que salen $ 54.619 en Día y $ 56.767 en Market, la siguiente
- **WHEN** el usuario abre la portada
- **THEN** ve "Te conviene Día: tus 12 productos salen $ 54.619" y "En Market, la siguiente opción, pagás $ 2.148 más", y tocarla lo lleva a Mi compra

#### Scenario: Con lista y sin zona
- **GIVEN** el usuario no eligió zona y tocó "Ver un ejemplo"
- **WHEN** vuelve a la portada
- **THEN** la tarjeta no nombra ninguna cadena (tampoco Maxi) y lo invita a elegir su zona para ver dónde le conviene

#### Scenario: Sin lista
- **GIVEN** el usuario no tiene productos en su lista
- **WHEN** abre la portada
- **THEN** ve la invitación a armar su compra con el botón "Ver un ejemplo"

## ADDED Requirements

### Requirement: Sin zona, la portada pregunta dónde comprás
Sin zona elegida, arriba de las promos del día la portada SHALL preguntar "¿Dónde comprás?" con dos opciones: usar la ubicación del teléfono y elegir barrio o localidad. Elegir una SHALL guardar la zona como hoy. Sin zona, las promos del día SHALL NOT mostrar el conteo de promos del país, SHALL dejar afuera los rubros "No alimentario" y "Otros", y SHALL preferir promos cuyo nombre tenga marca o tamaño. Con zona, la portada SHALL seguir como hoy.

#### Scenario: Primera visita sin zona
- **GIVEN** el usuario no eligió zona
- **WHEN** abre la portada
- **THEN** ve "¿Dónde comprás?" con "Usar mi ubicación" y "Elegir barrio o localidad", y las promos del día sin un número de promos del país

#### Scenario: Sin productos que no son de la compra
- **GIVEN** sin zona, hay un panel de mica en promo con 59 % en Carrefour
- **WHEN** el usuario mira las promos del día
- **THEN** no ve el panel de mica: solo productos de rubros de la compra semanal

#### Scenario: Elegir la zona desde la pregunta
- **WHEN** el usuario toca "Elegir barrio o localidad" y elige Palermo
- **THEN** la pregunta desaparece y la portada muestra las promos y la cifra de su compra cerca de Palermo
