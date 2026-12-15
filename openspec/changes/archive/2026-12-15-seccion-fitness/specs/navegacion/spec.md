## ADDED Requirements

### Requirement: Fitness en el menú Más
El menú Más SHALL tener la entrada "Fitness", en el lugar donde estaba "Nutrición", que abre `/fitness`. SHALL cargarse recién al abrirla y SHALL seguir accesible desde el menú de la computadora y por su dirección. Con ella abierta, "Más" SHALL verse marcado. Las direcciones viejas SHALL redirigir: `/comidas` a `/fitness`, `/nutricion` a `/fitness/alimentos` con Proteína barata, y `/frutas-y-verduras` a `/fitness/alimentos` con el filtro Frutas.

#### Scenario: Un link viejo
- **WHEN** alguien abre `/nutricion`
- **THEN** llega a Fitness, pestaña Alimentos, con Proteína barata

## REMOVED Requirements

### Requirement: Nutrición en el menú Más
**Reason**: Nutrición pasa a ser la pestaña Alimentos de Fitness.
**Migration**: `/nutricion` redirige a `/fitness/alimentos`.

### Requirement: Mis comidas en el menú Más
**Reason**: Mis comidas pasa a ser la pestaña Hoy de Fitness.
**Migration**: `/comidas` redirige a `/fitness`.

### Requirement: Frutas y verduras en el menú Más
**Reason**: Frutas y verduras pasan a ser filtros de la pestaña Alimentos.
**Migration**: `/frutas-y-verduras` redirige a `/fitness/alimentos` con el filtro Frutas.
