# carrito-del-super Specification

## ADDED Requirements

### Requirement: Códigos con ceros de relleno en el carrito
Al buscar un producto en el catálogo del súper, el carrito SHALL tratar como iguales un código y el mismo código con ceros adelante, y SHALL seguir rechazando cualquier otra diferencia.

#### Scenario: Un alfajor con código de 8 dígitos
- **GIVEN** Mi compra tiene el alfajor de código 0000077903792 y el súper lo publica como 77903792
- **WHEN** la persona arma el carrito
- **THEN** el alfajor está en el carrito

#### Scenario: Un código distinto
- **GIVEN** el catálogo responde con un producto de código 77903785
- **WHEN** se busca el 0000077903792
- **THEN** ese producto no se agrega
