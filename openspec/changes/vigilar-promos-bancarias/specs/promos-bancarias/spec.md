# Spec Delta

## ADDED Requirements

### Requirement: Revisión vieja a la vista
Cuando la revisión más vieja de las promos vigentes tiene más de 10 días, la línea de fuente de las promos bancarias SHALL decir hace cuántos días se revisaron ("revisadas hace 12 días"), y el chequeo de salud de la API SHALL informarlo. Con 10 días o menos, SHALL seguir diciendo la fecha como hoy.

#### Scenario: Doce días sin revisar
- **GIVEN** la revisión más vieja de las promos vigentes es del 01-12
- **WHEN** un usuario mira las promos bancarias el 13-12
- **THEN** la línea de fuente dice "revisadas hace 12 días"

#### Scenario: Revisión al día
- **GIVEN** la revisión más vieja es del 08-12
- **WHEN** un usuario las mira el 13-12
- **THEN** la línea de fuente dice la fecha de revisión, sin aviso de antigüedad

## MODIFIED Requirements

### Requirement: Cómo se curan las promos
El repositorio SHALL tener un documento con la curaduría diaria:
- qué páginas se revisan y cada cuánto;
- qué campos se anotan;
- qué no se copia;
- cómo se marca la fecha de revisión;
- qué se hace con una promo que ya no aparece.

La revisión SHALL hacerse todos los días a partir del último informe del vigilante: primero las páginas que cambiaron o no se pudieron leer, después las promos que vencen. Al terminar, se marca la revisión con el comando del vigilante. Un día en que el informe no marca nada no requiere abrir ninguna página.

#### Scenario: Una promo que desapareció de la página
- **GIVEN** una promo cargada que ya no figura en la página de la cadena
- **WHEN** se hace la revisión del día
- **THEN** el documento indica sacarla o cerrar su vigencia ese día

#### Scenario: Revisión de un día con cambios
- **GIVEN** el informe de hoy marca que cambió la página de Coto
- **WHEN** Rodrigo hace la revisión del día
- **THEN** el documento le indica abrir solo esa página, corregir el archivo de promos y correr el comando que marca la revisión

#### Scenario: Día sin novedades
- **GIVEN** el informe de hoy dice "sin cambios" en todas las páginas y ninguna promo vence en los próximos 3 días
- **WHEN** llega la hora de la revisión
- **THEN** el documento indica que no hay nada que hacer ese día
