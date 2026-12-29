# Spec Delta

## ADDED Requirements

### Requirement: Lo que la página dice de la lista compartida
`/privacidad` SHALL decir, en la sección de la cuenta y el hogar, que con una cuenta la lista se guarda en el servidor de Changuito (Firestore de Google, en Estados Unidos), con cada producto, su cantidad, si está tachado y quién lo cambió por última vez; que la ven y la cambian los miembros del hogar; y que sin cuenta la lista queda solo en el navegador.

#### Scenario: Leer la sección
- **WHEN** alguien abre `/privacidad`
- **THEN** lee que, con cuenta, la lista se guarda en el servidor y la ven los miembros del hogar, y que sin cuenta queda solo en el navegador
