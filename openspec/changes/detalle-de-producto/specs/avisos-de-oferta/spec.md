# Spec Delta

## MODIFIED Requirements

### Requirement: Pedir que te avisen
El detalle de un producto y cada promo de una página de categoría SHALL tener un botón "Avisame". Tocarlo SHALL guardar el producto y cambiar el botón a "Te avisamos", que al tocarlo de nuevo deja de avisar. Donde no entra el texto, SHALL verse solo la campana. Un lector de pantalla SHALL leer "Avisame cuando esté de oferta" y si está activo.

#### Scenario: Pedir aviso desde el detalle
- **GIVEN** el usuario está en el detalle de Cocinero aceite de girasol 1,5 L
- **WHEN** toca "Avisame"
- **THEN** el botón dice "Te avisamos" y el producto queda entre sus avisos

#### Scenario: Dejar de avisar
- **GIVEN** el producto ya está entre sus avisos
- **WHEN** toca "Te avisamos"
- **THEN** el producto sale de sus avisos y el botón vuelve a "Avisame"

#### Scenario: Celular angosto
- **WHEN** el usuario abre el detalle en un celular de 360 px
- **THEN** ve la campana sola, de 44 px o más, y al tocarla lee que le van a avisar
