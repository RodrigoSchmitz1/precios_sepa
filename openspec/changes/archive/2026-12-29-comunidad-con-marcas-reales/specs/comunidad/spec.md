# Spec Delta

## MODIFIED Requirements

### Requirement: Oculta mientras sea un ejemplo
La pared de elegidos, "Para vos", los desafíos con premio, los videos y los perfiles son una demostración con datos inventados. SHALL vivir en `/comunidad/demo`, SHALL NOT existir en producción ni en la app de Android, y SHALL NOT enlazarse desde la Comunidad real. SHALL decir "Ejemplo" a la vista en la pantalla principal y en cada desafío. Lo que se toca SHALL durar solo la visita y SHALL NOT mandarse al servidor.

#### Scenario: Producción
- **WHEN** alguien abre `/comunidad/demo` en producción
- **THEN** no ve la demostración ni ningún dato inventado

#### Scenario: Demostración
- **GIVEN** la demostración está prendida para mostrarla
- **WHEN** la persona entra o abre un desafío
- **THEN** lee "Ejemplo" sin tener que desplazarse

#### Scenario: Recargar
- **GIVEN** la persona siguió a una marca y sumó un video
- **WHEN** recarga la página
- **THEN** todo vuelve a los datos de ejemplo

## ADDED Requirements

### Requirement: La Comunidad real
`/comunidad` SHALL tener tres solapas: "Marcas", "Desafíos" y "Siguiendo", cada una con su dirección, a la vista al bajar. SHALL mostrar solo datos reales: los requisitos sobre elegidos, "Para vos", premios, videos y perfiles valen para la demostración. "Atrás" SHALL volver a la misma solapa y altura, con el foco en lo que se había tocado.

#### Scenario: Volver de una marca
- **GIVEN** la persona bajó varias pantallas en Marcas y abrió Skip
- **WHEN** toca "atrás"
- **THEN** ve Marcas a la misma altura

#### Scenario: Enlace directo
- **WHEN** abre el enlace de una marca
- **THEN** la ve completa, y "Volver" la lleva a Marcas

### Requirement: Comunidad se prende aparte
Comunidad SHALL poder prenderse y apagarse en producción sin cambiar código. Apagada, SHALL NOT aparecer en la barra, ni en "Más", ni por enlace directo, y SHALL NOT pesar en la primera descarga. Prendida, Mi compra SHALL seguir en la barra.

#### Scenario: Apagada
- **WHEN** alguien abre `/comunidad` con la sección apagada
- **THEN** ve la página de "no encontrada"

#### Scenario: Prendida
- **WHEN** la sección está prendida y la persona mira la barra
- **THEN** ve Mi compra y Comunidad
