# Spec Delta

## MODIFIED Requirements

### Requirement: Las promos del día se ven al abrir
En el celular, las promos del súper elegido SHALL verse en la primera pantalla de Inicio. En la computadora, "Hoy conviene" SHALL verse en la primera pantalla. En la computadora y en `/ofertas`, tus avisos, el buscador y "Las promos del día" completas SHALL ir a continuación del botón de ticket. Abrir el mapa SHALL mostrarlo donde van las promos. El mapa SHALL seguir oculto hasta que el usuario toque "Ver en el mapa".

#### Scenario: Abrir la app en el celular
- **GIVEN** la zona es Palermo y el teléfono es de 375 × 812
- **WHEN** termina de cargar la portada
- **THEN** ve promos con foto y precio sin desplazarse, debajo del buscador

#### Scenario: Las cifras no empujan las promos
- **GIVEN** la zona tiene una sola cadena y la portada muestra lo que cuesta no tener opciones
- **WHEN** se abre Inicio en el celular
- **THEN** esa información está en `/ofertas` y no baja las promos fuera de la primera pantalla

#### Scenario: Seguir bajando
- **WHEN** la persona pasa el botón de ticket en `/ofertas`
- **THEN** encuentra el buscador y las promos del día

#### Scenario: El mapa no se abre solo
- **WHEN** el usuario abre `/ofertas`
- **THEN** ve las promos en tarjetas y el botón "Ver en el mapa", sin el mapa cargado

### Requirement: El ejemplo en el celular va arriba
En pantallas de menos de 1024 px, la tarjeta del producto de ejemplo SHALL ir en `/ofertas`, debajo del botón de ticket, en su versión compacta y con su frase. NO SHALL aparecer en Inicio del celular ni repetirse al final.

#### Scenario: Abrir la portada en un iPhone
- **GIVEN** un teléfono de 375 px de ancho
- **WHEN** el usuario abre la portada
- **THEN** no ve el ejemplo, y lo encuentra una sola vez en `/ofertas`

#### Scenario: Las promos siguen a la vista
- **GIVEN** la zona es Palermo y el teléfono es de 375 × 812
- **WHEN** el usuario abre la portada
- **THEN** ve las promos del súper elegido sin desplazarse, sin la tarjeta de ejemplo arriba

#### Scenario: Escritorio sin cambios
- **GIVEN** una pantalla de 1280 px
- **WHEN** el usuario abre la portada
- **THEN** la tarjeta de ejemplo muestra la lista de cadenas, debajo de la cifra, las ofertas y el botón

#### Scenario: Sin datos de ejemplo
- **GIVEN** la API no devuelve el producto de ejemplo
- **WHEN** el usuario abre `/ofertas` en el celular
- **THEN** no queda un hueco ni un título sin tarjeta

### Requirement: El ticket a un toque desde la portada
La primera pantalla de la computadora y de `/ofertas` SHALL tener un botón para cargar el ticket con la frase "Sacale foto al ticket: te decimos cuánto podías ahorrar y sumás puntos". Con la lectura de fotos prendida SHALL abrir la carga del ticket, y con la lectura apagada, la carga a mano, y decirlo. En Inicio del celular, ese lugar lo cumple el botón central de la barra. La portada NO SHALL tener rachas, niveles ni insignias.

#### Scenario: Con la lectura apagada
- **GIVEN** la lectura de fotos está apagada
- **WHEN** toca el botón en `/ofertas`
- **THEN** llega a la carga a mano de Mis gastos

### Requirement: La primera pantalla es la del ahorro
En un teléfono de 375 × 812, la primera pantalla de Inicio SHALL mostrar, en este orden, la frase del ahorro con su cifra, el buscador, los súper de la zona en fila y las promos del elegido con foto, nombre y precio. La portada NO SHALL pedir consultas nuevas a BigQuery.

#### Scenario: Abrir en el celular
- **WHEN** la persona abre la portada con zona en 375 × 812
- **THEN** ve la cifra, el buscador, los súper y dos promos con su precio, sin mapas ni índices

## ADDED Requirements

### Requirement: Inicio y Ofertas en el celular
En el celular, la portada SHALL ser Inicio, una sola pantalla corta, y lo demás que esta capability pide de la portada SHALL estar en `/ofertas`, a un toque desde Inicio. Los avisos de la persona SHALL verse en Inicio solo cuando hay alguno. En la computadora, la portada SHALL mostrar todo junto.

#### Scenario: Llegar a las demás ofertas
- **WHEN** la persona toca "Todas las ofertas" en Inicio
- **THEN** ve `/ofertas` con "Hoy conviene", las promos del día y el acceso al mapa

#### Scenario: Sin avisos
- **GIVEN** la persona no tiene avisos
- **WHEN** abre Inicio
- **THEN** no ve un hueco ni un título de avisos

### Requirement: La frase del ahorro en Inicio
En el celular, con ahorro anotado en el mes, Inicio SHALL decir "En diciembre ahorraste", con el mes en curso, la cifra grande y de cuántos tickets sale. Con zona y sin ahorro, SHALL preguntar cuánto puede ahorrar esta semana y llevar a `/ofertas`. Sin zona ni ahorro, SHALL invitar a decir el barrio, con un botón para usar la ubicación, y el encabezado SHALL permitir elegirlo a mano. Los puntos SHALL nombrarse solo si están prendidos y la persona tiene cuenta.

#### Scenario: Con ahorro
- **GIVEN** en diciembre hay $ 23.400 de ahorro en 4 tickets
- **WHEN** la persona abre Inicio
- **THEN** lee "En diciembre ahorraste", "$ 23.400" y "en 4 tickets"

#### Scenario: Con zona y sin tickets
- **GIVEN** la zona es Colegiales y no hay ahorro en el mes
- **WHEN** abre Inicio
- **THEN** lee "¿Cuánto podés ahorrar esta semana?", sin una cifra, y al tocarla llega a `/ofertas`

#### Scenario: Primera visita
- **GIVEN** no hay zona ni gastos
- **WHEN** abre Inicio
- **THEN** lee "Decinos tu barrio y te mostramos dónde sale menos" y ve "Usar mi ubicación"

#### Scenario: Puntos apagados
- **GIVEN** los puntos están apagados
- **WHEN** abre Inicio
- **THEN** no lee la palabra "puntos"

### Requirement: Las promos de Inicio con foto
Inicio SHALL mostrar hasta 6 promos del súper elegido en una fila que se desliza, cada una con foto, descuento, nombre, precio de promo y precio de lista. Primero SHALL ir lo que se compra todas las semanas, con respaldo, de a una unidad y sin horario, de mayor a menor descuento, con una por categoría y hasta dos por rubro mientras alcance; lo no alimentario SHALL ir solo para completar. SHALL decir en la tarjeta lo que cambia la compra: mayorista, tienda online, solo por la tarde o llevando varios. Sin foto SHALL verse un icono en el mismo recuadro. Al final SHALL haber un enlace a todas las promos de ese súper.

#### Scenario: Cambiar de súper
- **WHEN** la persona toca otro súper
- **THEN** la fila muestra las promos de ese súper desde la primera

#### Scenario: Volver a Inicio
- **GIVEN** la persona eligió Market y entró a "Ver todo lo de Market"
- **WHEN** vuelve a Inicio
- **THEN** Market sigue elegido

#### Scenario: Facturas al 25% en más sucursales
- **GIVEN** Día tiene facturas al 25% solo por la tarde en 74 sucursales y zanahoria al 54% en 69
- **WHEN** la persona abre Inicio
- **THEN** la zanahoria va antes, y si las facturas aparecen dicen "solo por la tarde"

#### Scenario: Llevando varios
- **GIVEN** una promo que pide comprar varias unidades
- **WHEN** la persona mira la tarjeta
- **THEN** lee "llevando varios" sin abrirla

#### Scenario: Sin foto
- **GIVEN** un producto sin foto
- **WHEN** aparece en la fila
- **THEN** la tarjeta mide lo mismo que las demás y muestra un icono

### Requirement: La ficha de la promo
Al tocar una promo de Inicio con código de producto, la foto SHALL crecer hasta formar una ficha a pantalla completa con el nombre, el precio de promo, el de lista, el súper, las aclaraciones, "Agregar a mi compra" y un enlace al producto completo. SHALL mostrar el precio en otras cadenas cuando lo hay, y decir que es precio de lista, por cadena para todo el país. SHALL cerrarse con la flecha, con Escape y con "atrás", y volver al mismo lugar de Inicio. Con el enlace directo a una promo SHALL NOT mostrarse la bienvenida, que queda para la próxima visita.

#### Scenario: Comparar
- **GIVEN** una leche en promo a $ 1.970 en Market, que Coto y Vea también venden cerca de la zona
- **WHEN** la persona toca la promo
- **THEN** ve la promo de Market y, aparte, el precio de lista en Coto y en Vea, de menor a mayor

#### Scenario: Volver
- **GIVEN** la ficha abierta desde la cuarta promo de Día
- **WHEN** la persona toca "atrás" en el teléfono
- **THEN** vuelve a Inicio con Día elegido y la cuarta promo a la vista

#### Scenario: Sin otras cadenas
- **GIVEN** un producto que solo vende ese súper, o la comparación falló
- **WHEN** la persona abre la ficha
- **THEN** ve la promo y puede agregarla, sin una comparación vacía ni un error

#### Scenario: Agregar
- **WHEN** toca "Agregar a mi compra"
- **THEN** el botón dice "En tu compra" y el contador de Mi compra sube

#### Scenario: Sin código
- **GIVEN** una promo sin código de producto
- **WHEN** aparece en la fila
- **THEN** muestra sus datos y no se presenta como algo que se puede abrir
