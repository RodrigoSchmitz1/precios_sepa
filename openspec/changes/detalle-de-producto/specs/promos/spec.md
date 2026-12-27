# Spec Delta

## MODIFIED Requirements

### Requirement: El titular del producto avisa si una promo cerca gana
En el detalle con zona, si una promo vigente cerca, de un súper y sin compra múltiple, baja del precio más bajo de la zona, el precio grande SHALL ser el de la promo. Al lado SHALL verse el precio de lista tachado, el descuento, la cadena, la sucursal, la distancia y hasta cuándo vale, si se sabe. Su fila en la lista SHALL decir que es con la oferta en esa sucursal.

#### Scenario: Tres Arroyos
- **GIVEN** la zona es Tres Arroyos, la Playadito de 1 kg sale $ 4.890 en Vea, y la Cooperativa Obrera de calle Colón la tiene en promo a $ 4.080 hasta el 30/11
- **WHEN** el usuario abre el detalle
- **THEN** ve en grande $ 4.080, "Oferta en Cooperativa Obrera" con la dirección, la distancia y "hasta el 30/11", y en la lista Vea con "+ $ 810"

#### Scenario: Sin fecha de fin
- **GIVEN** la promo que gana no informa hasta cuándo vale
- **WHEN** el usuario abre el detalle
- **THEN** no ve ninguna fecha, y el resto de la oferta sí

#### Scenario: Sin promo que gane
- **GIVEN** ninguna promo cerca baja del precio más bajo de la zona
- **WHEN** el usuario abre el detalle
- **THEN** el precio grande es el de lista más bajo de la zona, sin tachado

### Requirement: El detalle de un producto muestra sus promos cerca
Con una zona elegida, el detalle SHALL mostrar hasta 3 promos vigentes cerca que dejen el producto más barato que la cadena más barata de la zona. La que gana SHALL ir arriba y las demás plegadas en "Otras ofertas cerca", de la más barata a la más cara. Una de compra múltiple SHALL decirlo y NO SHALL ser el precio grande. Sin promos que cumplan, o sin zona, NO SHALL haber nada.

#### Scenario: Detalle con promos cerca
- **GIVEN** la zona es "Caballito, CABA" y el aceite está en promo en dos sucursales cercanas por debajo del precio de la zona
- **WHEN** el usuario abre el detalle
- **THEN** la más barata es el precio grande, y la otra está en "Otras ofertas cerca"

#### Scenario: Solo una de compra múltiple
- **GIVEN** la única promo cerca es "2do al 70%"
- **WHEN** el usuario abre el detalle
- **THEN** el precio grande es el de lista, y la promo está en "Otras ofertas cerca", que dice que es llevando 2

#### Scenario: Detalle sin zona
- **GIVEN** el usuario no eligió zona
- **WHEN** abre el detalle de un producto
- **THEN** no ve ninguna promo
