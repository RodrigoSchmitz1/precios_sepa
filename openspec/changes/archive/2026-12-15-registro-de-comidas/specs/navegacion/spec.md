## ADDED Requirements

### Requirement: Mis comidas en el menú Más
El menú Más SHALL tener la entrada "Mis comidas", inmediatamente después de "Nutrición", que abre `/comidas`. Como las demás secciones fuera de la barra, SHALL cargarse recién al abrirla y SHALL seguir accesible desde el menú de la computadora y por su dirección. Con ella abierta, "Más" SHALL verse marcado.

#### Scenario: Abrir Mis comidas desde el menú
- **GIVEN** el usuario está en el celular
- **WHEN** toca "Más" y elige "Mis comidas"
- **THEN** ve lo que anotó hoy, y "Más" queda marcado

#### Scenario: Mis comidas no pesa al abrir la app
- **WHEN** el usuario abre la portada
- **THEN** el código de Mis comidas no se descarga hasta que abre la sección
