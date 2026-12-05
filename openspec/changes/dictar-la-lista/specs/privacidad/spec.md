## ADDED Requirements

### Requirement: Lo que la página dice del dictado
La página de privacidad SHALL tener una sección sobre el dictado de la lista. SHALL decir:
- que la voz la pasa a texto el navegador del teléfono: Chrome usa servidores de Google y Safari los de Apple, con sus propias políticas;
- que Changuito no recibe ni guarda audio, solo el texto, que se usa para buscar los productos y no queda registrado;
- que el micrófono escucha solo mientras el botón está activo.

#### Scenario: Leer qué pasa con la voz
- **WHEN** alguien lee la sección de dictado
- **THEN** lee que Changuito recibe solo el texto y que la voz la procesa el navegador, con Google en Chrome y Apple en Safari
