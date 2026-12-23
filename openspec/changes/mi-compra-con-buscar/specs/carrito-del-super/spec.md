# Spec Delta

## MODIFIED Requirements

### Requirement: Llevar la compra al súper desde Mi compra
Con zona y productos, "¿Dónde la comprás?" SHALL tener un bloque "Llevá tu compra a {súper}" solo para los súper con carrito (Carrefour, Día, ChangoMás, Comodín y Toledo), si alguno está en la zona. SHALL arrancar en el súper elegido si es una de esas; si no, en la más barata de ellas y mostrar su total. SHALL dejar elegir otra de la zona. SHALL aclarar que el precio online puede no ser el de la sucursal. Sin zona, o sin ninguno de esos súper en la zona, SHALL NOT aparecer.

#### Scenario: La compra conviene en Día
- **GIVEN** la zona es Palermo y la cifra de Mi compra es "$ 54.984 en Día"
- **WHEN** el usuario abre "¿Dónde la comprás?"
- **THEN** ve "Llevá tu compra a Día" con el botón "Cargar en el carrito de Día" y la aclaración del precio online

#### Scenario: Una cadena sin tienda soportada
- **GIVEN** la cifra es de Coto y en la zona también están Día ($ 56.100) y Market ($ 57.300)
- **WHEN** el usuario abre "¿Dónde la comprás?"
- **THEN** ve "Llevá tu compra a Día" con "Tu compra en Día: $ 56.100", y puede elegir Carrefour

#### Scenario: Una zona sin Carrefour ni Día
- **GIVEN** en la zona solo hay Jumbo y Coto
- **WHEN** el usuario abre "¿Dónde la comprás?"
- **THEN** no ve el bloque

#### Scenario: La compra conviene en ChangoMás
- **GIVEN** la cifra es "$ 52.000 en HiperChangomas"
- **WHEN** el usuario abre "¿Dónde la comprás?"
- **THEN** ve "Llevá tu compra a ChangoMás" con el botón "Cargar en el carrito de ChangoMás"

