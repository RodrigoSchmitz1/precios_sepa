# Spec Delta

## ADDED Requirements

### Requirement: El ejemplo en el celular va arriba
En pantallas de menos de 1024 px, la tarjeta del producto de ejemplo SHALL aparecer en el primer tramo de la portada: después de la tarjeta "¿Dónde te conviene tu compra?" y antes de las promos del día. SHALL llevar una frase que la presente, por ejemplo "Mismo producto, distinto precio". SHALL usar una versión compacta de un solo renglón: la frase, el producto y la cifra, sin la lista de cadenas. La tarjeta SHALL no repetirse al final de la página.

#### Scenario: Abrir la portada en un iPhone
- **GIVEN** un teléfono de 375 px de ancho
- **WHEN** el usuario abre la portada
- **THEN** ve la tarjeta de ejemplo con su frase haciendo como mucho dos desplazamientos de pantalla, y al final de la página no hay otra tarjeta de ejemplo

#### Scenario: Las promos siguen a la vista
- **GIVEN** la zona es Palermo y el teléfono es de 375 × 812
- **WHEN** el usuario abre la portada
- **THEN** ve el título "Las promos del día" sin desplazarse, con la tarjeta de ejemplo arriba

#### Scenario: Escritorio sin cambios
- **GIVEN** una pantalla de 1280 px
- **WHEN** el usuario abre la portada
- **THEN** la tarjeta de ejemplo sigue a la derecha del titular, como hoy

#### Scenario: Sin datos de ejemplo
- **GIVEN** la API no devuelve el producto de ejemplo
- **WHEN** el usuario abre la portada en el celular
- **THEN** no queda un hueco ni un título sin tarjeta
