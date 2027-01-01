## ADDED Requirements

### Requirement: Un súper que falta se sigue viendo con sus últimos precios
Cuando una cadena pasa el tope de arrastre, el sitio SHALL seguir mostrando sus productos con los precios del último día que publicó, hasta 60 días después. SHALL verse en Inicio, Ofertas, el buscador, la ficha del producto y Mi compra, solo si tiene sucursal en la zona. Cuando la cadena vuelve a publicar, SHALL usarse lo nuevo sin intervención.

#### Scenario: Parado en un Coto
- **GIVEN** Coto publicó por última vez el 19/12, hoy es 1/1 y hay un Coto en la zona
- **WHEN** el usuario elige Coto en Ofertas o busca "yerba"
- **THEN** ve los productos de Coto con sus precios del 19/12

#### Scenario: Coto vuelve
- **GIVEN** Coto vuelve a venir en SEPA
- **WHEN** termina la corrida de ese día
- **THEN** se ven sus precios nuevos, sin cartel y otra vez en la comparación

#### Scenario: Pasaron 60 días
- **WHEN** el último precio de la cadena tiene más de 60 días
- **THEN** sus precios dejan de mostrarse

### Requirement: El cartel dice de qué día son
Donde se vean precios de una cadena que falta, SHALL leerse de qué día son y que pueden haber cambiado, antes del primer precio. Cada precio suyo que se vea junto a los de otras cadenas SHALL llevar su fecha al lado. La frase SHALL salir de un solo lugar.

#### Scenario: La pestaña de Coto
- **WHEN** el usuario abre Coto en Inicio o en Ofertas
- **THEN** lee "Precios del 19/12. Coto no los actualiza desde ese día y pueden haber cambiado." arriba de los productos

#### Scenario: Al lado de los demás
- **WHEN** el usuario abre la ficha de un producto que también vende Coto
- **THEN** la fila de Coto dice "del 19/12" y las demás no

### Requirement: Un precio viejo no decide
Los precios de una cadena que pasó el tope SHALL quedar fuera de "Te conviene", "el más bajo", el ahorro de un ticket, la referencia de precio, Más barato, Inflación y los históricos. En Mi compra, la cadena SHALL verse con su total y su fecha, después de las que están al día.

#### Scenario: Coto sería el más barato
- **GIVEN** la lista suma $ 40.000 en Coto con precios del 19/12 y $ 42.000 en Día con precios de hoy
- **WHEN** el usuario abre Mi compra
- **THEN** lee que le conviene Día, y más abajo ve Coto con $ 40.000 y "precios del 19/12"

#### Scenario: Solo lo vende Coto
- **GIVEN** un producto que solo tiene precio en Coto
- **WHEN** el usuario lo busca
- **THEN** lo encuentra con el precio del 19/12, sin que se lo llame el más bajo

### Requirement: Solo las ofertas que siguen vigentes
De una cadena que falta SHALL mostrarse como oferta solo la que trae en su leyenda una fecha de fin igual o posterior a hoy. Sin fecha legible o ya vencida, el producto SHALL verse a precio de lista. La oferta SHALL decir hasta cuándo vale.

#### Scenario: Vigente hasta febrero
- **GIVEN** una oferta de Coto con la leyenda "DEL 03/12/2026 AL 28/02/2027"
- **WHEN** el usuario abre Coto el 1/1
- **THEN** la ve como oferta, "hasta el 28/2"

#### Scenario: Venció en diciembre
- **GIVEN** una oferta de Coto con la leyenda "DEL 14/12/2026 AL 27/12/2026"
- **WHEN** el usuario abre Coto el 1/1
- **THEN** ve ese producto a precio de lista, sin descuento

### Requirement: El último archivo de quien falta se guarda solo
Cuando una cadena pasa el tope, la ingesta SHALL tomar su último archivo del respaldo de ZIP y cargarlo una sola vez, sin intervención y sin gastar cuota de consultas. Si el ZIP no está, SHALL decirlo en el registro y el sitio SHALL mostrar el cartel de ahora, sin precios. Una falla en este paso NO SHALL cortar la carga del día.

#### Scenario: Otra cadena falta
- **GIVEN** Comodín pasa el tope de días sin publicar
- **WHEN** corre la ingesta
- **THEN** sus últimos precios quedan cargados y se ven con su fecha

#### Scenario: Se repite la corrida
- **GIVEN** el último archivo de Coto ya está cargado
- **WHEN** la ingesta corre de nuevo
- **THEN** no lo vuelve a subir ni se vuelve a calcular
