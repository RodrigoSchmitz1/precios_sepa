# Spec Delta

## ADDED Requirements

### Requirement: Tachar lo que ya está en el changuito
En `/lista`, cada producto SHALL poder tacharse y destacharse con un toque, con un control de al menos 24 px. Un producto tachado SHALL verse tachado y atenuado, en el mismo lugar, con su nombre todavía legible. Tachar no SHALL sacarlo de la lista ni cambiar los totales de Mi compra. Esto SHALL andar con cuenta o sin ella.

#### Scenario: Tachar la leche
- **GIVEN** la lista tiene Leche y Pan
- **WHEN** el usuario toca el control de Leche
- **THEN** Leche se ve tachada, sigue en la lista y el total de Mi compra no cambia

#### Scenario: Destachar
- **GIVEN** Leche está tachada
- **WHEN** el usuario vuelve a tocar su control
- **THEN** Leche se ve como antes

#### Scenario: Lector de pantalla
- **WHEN** un lector de pantalla llega al control de Leche
- **THEN** anuncia una casilla "Leche, en el changuito" marcada o sin marcar

### Requirement: Terminé la compra
Con al menos un producto tachado, `/lista` SHALL ofrecer "Terminé la compra", que saca de la lista todos los tachados y deja los demás. Durante unos segundos SHALL poder deshacerse.

#### Scenario: Terminar la compra
- **GIVEN** la lista tiene 6 productos y 4 están tachados
- **WHEN** el usuario toca "Terminé la compra"
- **THEN** la lista queda con los 2 que no estaban tachados y se ofrece "Deshacer"

#### Scenario: Sin tachados
- **GIVEN** ningún producto está tachado
- **WHEN** el usuario abre `/lista`
- **THEN** no ve "Terminé la compra"

### Requirement: Vaciar se puede deshacer
Al tocar "vaciar", `/lista` SHALL ofrecer "Deshacer" durante unos segundos, el
mismo que "Terminé la compra". Borrar la compra de ejemplo no SHALL ofrecerlo.

#### Scenario: Vaciar sin querer
- **GIVEN** la lista del hogar tiene Leche tachada y Pan
- **WHEN** el usuario toca "vaciar" y después "Deshacer"
- **THEN** vuelven Leche, tachada, y Pan

### Requirement: Lo tachado se recuerda
Un producto tachado SHALL seguir tachado al recargar la página o volver otro día. Las listas guardadas antes de este cambio SHALL abrirse sin ningún producto tachado. El link para compartir la lista no SHALL llevar lo tachado.

#### Scenario: Recargar
- **GIVEN** Leche está tachada
- **WHEN** el usuario recarga la página
- **THEN** Leche sigue tachada

#### Scenario: Compartir con tachados
- **GIVEN** la lista tiene Leche tachada y Pan sin tachar
- **WHEN** el usuario manda el link de la lista
- **THEN** quien lo abre recibe Leche y Pan, ninguno tachado

## MODIFIED Requirements

### Requirement: Una sola lista en todo el sitio
La lista SHALL ser la misma en el encabezado, en `/lista` y en Mismo producto, y
SHALL seguir guardándose en el navegador con la misma clave que antes. Un cambio
hecho en otra pestaña SHALL verse sin recargar. Con una cuenta activa, esa misma
lista SHALL ser también la del espacio de la cuenta (ver `lista-compartida`): un
cambio que llega de otro teléfono SHALL verse en el encabezado, en `/lista` y en
Mismo producto sin recargar.

#### Scenario: La lista que ya estaba guardada
- **GIVEN** el usuario armó una lista antes de este cambio
- **WHEN** abre el sitio
- **THEN** ve la misma lista, con los mismos productos y cantidades

#### Scenario: Otra pestaña
- **GIVEN** el sitio está abierto en dos pestañas
- **WHEN** el usuario agrega un producto en una
- **THEN** el número del encabezado de la otra también cambia

#### Scenario: Otro teléfono del hogar
- **GIVEN** el usuario tiene cuenta, está en un hogar y su lista tiene 3 productos
- **WHEN** otro miembro suma un producto y el teléfono sincroniza
- **THEN** el número de "Mi compra" pasa a 4 sin recargar
