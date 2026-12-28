# Spec Delta

## MODIFIED Requirements

### Requirement: El detalle del producto se puede compartir
El detalle de un producto SHALL tener un botón "Compartir", que SHALL cumplir lo siguiente:
- Donde haya menú nativo, SHALL abrirlo con una frase que diga el producto, el precio más bajo que muestra la pantalla y dónde está, y el link con la zona si la hay. Si es una oferta, SHALL decirlo.
- Donde no lo haya, SHALL copiar el link y avisar "Link copiado".
- Si el usuario cancela, NO SHALL mostrar ningún error.

#### Scenario: Compartir desde el iPhone con zona
- **GIVEN** la zona es Palermo y la yerba sale $ 4.775 en Día, el más bajo cerca
- **WHEN** el usuario toca "Compartir"
- **THEN** se abre el menú con una frase que nombra la yerba, $ 4.775 y Día, y un link que lleva el producto y la zona Palermo

#### Scenario: Compartir una oferta
- **GIVEN** el precio grande es una oferta de $ 2.715 en Día hasta el 30/12
- **WHEN** el usuario toca "Compartir"
- **THEN** la frase dice que es una oferta, en qué sucursal y hasta cuándo

#### Scenario: Navegador sin menú de compartir
- **GIVEN** el navegador no tiene `navigator.share`
- **WHEN** el usuario toca "Compartir"
- **THEN** el link queda copiado y lee "Link copiado" por unos segundos

#### Scenario: Cancelar
- **GIVEN** el menú de compartir está abierto
- **WHEN** el usuario lo cierra sin elegir nada
- **THEN** la página sigue igual, sin mensajes de error
