# Spec Delta

## ADDED Requirements

### Requirement: Fecha de revisión al día
La app SHALL mostrar como fecha de revisión de cada promo la más nueva entre la del archivo y la última confirmación de su fuente, sin necesidad de desplegar. La app SHALL NOT mostrar al usuario avisos sobre la antigüedad de la revisión. Con más de 10 días, lo SHALL informar el chequeo de salud de la API.

#### Scenario: Fuente sin cambios
- **GIVEN** una promo revisada el 01-12 cuya fuente se confirmó el 13-12
- **WHEN** un usuario la mira el 13-12
- **THEN** la línea de fuente dice "revisada el 13/12"

#### Scenario: Revisión atrasada
- **GIVEN** la revisión más vieja de las promos vigentes es del 01-12
- **WHEN** un usuario las mira el 13-12
- **THEN** ve la fecha de cada una y ningún cartel de antigüedad

#### Scenario: No se pueden leer las confirmaciones
- **WHEN** la API no puede leerlas
- **THEN** muestra las promos con la fecha del archivo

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
