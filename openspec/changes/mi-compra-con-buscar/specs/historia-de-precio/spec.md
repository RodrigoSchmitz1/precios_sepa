# Spec Delta

## MODIFIED Requirements

### Requirement: Tu lista dice si cambió el precio de donde conviene comprar
La ficha de un producto de Tu lista, con zona, SHALL decir si subió o bajó en la cadena de la zona donde sale menos, cuánto, en qué cadena y desde qué fecha. La lista NO SHALL repetirlo en cada renglón. Los totales de la lista NO SHALL cambiar por esto.

#### Scenario: La yerba bajó donde conviene
- **GIVEN** la zona es Palermo, la yerba es más barata en Día y Día la bajó 6% el 25/11
- **WHEN** el usuario abre la ficha de la yerba
- **THEN** ve "Bajó 6% en Día el 25/11"

#### Scenario: Cambió en otra cadena
- **GIVEN** la yerba es más barata en Día y la que cambió el precio es Carrefour
- **WHEN** el usuario abre la ficha de la yerba
- **THEN** no ve ningún cambio

#### Scenario: Sin zona
- **GIVEN** el usuario no eligió zona
- **WHEN** abre la ficha de la yerba
- **THEN** no ve un cambio de precio
