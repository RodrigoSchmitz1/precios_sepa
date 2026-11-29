## MODIFIED Requirements

### Requirement: Resumen del mes como app de gastos
Mis gastos SHALL mostrar el mes elegido con:
- los meses en pastillas;
- una tarjeta principal con el total, la variación contra el mes anterior y la cantidad de compras;
- "Lo que ahorraste";
- "En qué gastaste", con el selector Rubros · Productos · Súper;
- "Lo que más compraste";
- "Tu inflación";
- los movimientos.

Semana a semana, el presupuesto y las acciones (Excel, compartir y borrar) SHALL quedar plegados al final.

#### Scenario: Un mes con tickets
- **WHEN** el usuario abre Mis gastos con 3 compras en noviembre por $90.000
- **THEN** ve $90.000, 3 compras, "Lo que ahorraste", "En qué gastaste" con la vista por rubros elegida y los movimientos

#### Scenario: Lo secundario plegado
- **WHEN** el usuario baja hasta el final de Mis gastos
- **THEN** ve "Semana a semana", el presupuesto y las acciones cerrados, y cada uno se abre con un toque

### Requirement: Gastos por rubro
La vista Rubros SHALL agrupar lo gastado por el rubro de cada producto (Almacén, Lácteos, Bebidas, Carnes, Higiene, Limpieza y los demás de la taxonomía del sitio), no por las categorías de SEPA. SHALL mostrar cada rubro como una barra con su ícono y su total, los 7 con más gasto y el resto en "Otros". El rubro de cada categoría SHALL salir de la misma taxonomía que usa el resto del sitio. Una línea sin categoría conocida va a "Otros"; un gasto a mano, a "Sin detalle".

#### Scenario: El mes de ejemplo
- **WHEN** el usuario ve la vista Rubros del mes de ejemplo
- **THEN** ve a lo sumo 8 barras, y "Otros" no es la más larga

#### Scenario: Un gasto a mano
- **GIVEN** el mes tiene un ticket con productos y un monto anotado a mano por $ 20.000
- **WHEN** el usuario ve la vista Rubros
- **THEN** los $ 20.000 aparecen como "Sin detalle", aparte de los rubros

## ADDED Requirements

### Requirement: Lo que ahorraste en el mes
Mis gastos SHALL mostrar cuánto ahorró el usuario en el mes, partido en promos de góndola (los descuentos de los tickets) y promos de su banco o billetera (lo guardado con cada gasto). SHALL decir también cuánto más podía ahorrar: la diferencia entre lo pagado y la cadena más barata de la zona con la mejor promo de ese día que el usuario puede usar, cuando se puede calcular.

#### Scenario: Un mes con promos de los dos tipos
- **GIVEN** en noviembre los tickets traen $ 2.994 de descuentos y dos gastos guardan $ 4.310 de promos bancarias
- **WHEN** el usuario abre noviembre
- **THEN** ve "Lo que ahorraste: $ 7.304", con $ 2.994 de promos de góndola y $ 4.310 de tu banco o billetera

#### Scenario: Sin promos bancarias marcadas
- **GIVEN** ningún gasto del mes dice con qué se pagó
- **WHEN** el usuario abre el mes
- **THEN** ve solo las promos de góndola y una invitación a marcar con qué paga

### Requirement: Con qué pagaste
Al cargar un gasto, el usuario SHALL poder elegir, si quiere, con qué banco o billetera pagó, entre sus tarjetas marcadas. Si ese día había una promo de esa entidad en esa cadena, SHALL calcularse y guardarse con el gasto el ahorro del banco, con el tope aplicado. Los gastos guardados antes de este cambio SHALL seguir valiendo, sin ese dato.

#### Scenario: Pagó con la Cuenta Digital un viernes
- **GIVEN** el usuario carga un gasto de $ 15.902 en Carrefour un viernes y elige Cuenta Digital
- **WHEN** lo guarda
- **THEN** el gasto queda con $ 2.385 de ahorro del banco (15 %) y el movimiento lo muestra

### Requirement: Lo que más compraste
Mis gastos SHALL mostrar los productos del mes con más gasto, con su foto, la cantidad, las cadenas y el total, los primeros 4 a la vista.

#### Scenario: La yerba que se repite
- **GIVEN** la misma yerba aparece en 3 tickets del mes
- **WHEN** el usuario abre Mis gastos
- **THEN** la ve en "Lo que más compraste" con su foto, ×3 y el total
