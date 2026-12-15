## ADDED Requirements

### Requirement: Nutrición en el menú Más
El menú Más SHALL tener la entrada "Nutrición", inmediatamente después de "Buscar", que abre `/nutricion`. Como las demás secciones fuera de la barra, SHALL cargarse recién al abrirla y SHALL seguir accesible desde el menú de la computadora y por su dirección. Con ella abierta, "Más" SHALL verse marcado.

#### Scenario: Abrir Nutrición desde el menú
- **GIVEN** el usuario está en el celular
- **WHEN** toca "Más" y elige "Nutrición"
- **THEN** ve Nutrición por peso, y "Más" queda marcado

#### Scenario: Nutrición no pesa al abrir la app
- **WHEN** el usuario abre la portada
- **THEN** el código de Nutrición no se descarga hasta que abre la sección
