## ADDED Requirements

### Requirement: Frutas y verduras en el menú Más
El menú Más SHALL tener la entrada "Frutas y verduras", inmediatamente después de "Mis comidas", que abre `/frutas-y-verduras`. Como las demás secciones fuera de la barra, SHALL cargarse recién al abrirla y SHALL seguir accesible desde el menú de la computadora y por su dirección. Con ella abierta, "Más" SHALL verse marcado.

#### Scenario: Abrir Frutas y verduras desde el menú
- **GIVEN** el usuario está en el celular
- **WHEN** toca "Más" y elige "Frutas y verduras"
- **THEN** ve la lista de frutas y verduras, y "Más" queda marcado

#### Scenario: Frutas y verduras no pesa al abrir la app
- **WHEN** el usuario abre la portada
- **THEN** el código de Frutas y verduras no se descarga hasta que abre la sección
