# Spec Delta

## Purpose

Detectar, sin trabajo manual diario, cuándo las páginas de descuentos de los súper cambian o cuándo las promos cargadas vencen, para que el archivo curado de promos bancarias no quede desactualizado.

## ADDED Requirements

### Requirement: Chequeo diario de las páginas fuente
Una vez por día, el vigilante SHALL abrir con un navegador cada página fuente listada en la curaduría, incluidas sus variantes (formato de Carrefour y día de la semana de Jumbo), y SHALL calcular una huella del contenido de las promos. La huella ignora lo que cambia en cada visita sin cambiar la promo: espacios, contadores y orden de las tarjetas.

#### Scenario: Página sin cambios
- **GIVEN** la huella de la página de Carrefour Hiper es igual a la del último chequeo revisado
- **WHEN** corre el vigilante
- **THEN** el informe la marca "sin cambios" y no hay aviso por esa página

#### Scenario: Cambió un tope
- **GIVEN** Carrefour cambió el tope de una promo de $ 15.000 a $ 10.000
- **WHEN** corre el vigilante
- **THEN** el informe marca la página "cambió", muestra el texto anterior y el nuevo de lo que difiere, y deja un aviso en Windows

### Requirement: Fallas de lectura a la vista
Si una página no carga, no muestra promos o tarda más de 60 segundos, el vigilante SHALL registrarlo como "no se pudo leer", distinto de "sin cambios", y SHALL avisar si pasa dos días seguidos.

#### Scenario: Página caída un día
- **WHEN** la página de Coto no carga en un chequeo
- **THEN** el informe la marca "no se pudo leer" y no avisa hasta que falle también el día siguiente

### Requirement: Vencimientos
El vigilante SHALL avisar cuando hay promos cargadas que vencen en los próximos 3 días o que ya vencieron, y el día 1 de cada mes SHALL recordar la carga mensual.

#### Scenario: Fin de mes
- **GIVEN** 40 promos con vigencia hasta el 31-12
- **WHEN** corre el vigilante el 29-12
- **THEN** el aviso dice que 40 promos vencen en 2 días y que el 01-01 toca la carga del mes

### Requirement: No toca las promos
El vigilante SHALL NOT modificar `api/datos/promos_bancarias.json`, hacer commits ni desplegar. SHALL dejar un informe fechado legible y el estado de las huellas. Lo único que publica SHALL ser la fecha de confirmación de cada fuente.

#### Scenario: Después de una revisión manual
- **GIVEN** Rodrigo actualizó el archivo de promos por un cambio que detectó el vigilante
- **WHEN** marca la revisión como hecha con el comando del vigilante
- **THEN** la huella nueva queda como referencia y el aviso deja de repetirse

### Requirement: Confirmación de fuentes
Una fuente sin cambios SHALL quedar confirmada en la fecha del chequeo solo si una persona ya la marcó revisada alguna vez. Una fuente que cambió o no se pudo leer SHALL avanzar únicamente cuando una persona la marca; las que no se pudieron leer, nombrándolas una por una.

#### Scenario: Primera vez
- **GIVEN** una fuente que ninguna persona marcó
- **WHEN** el chequeo la ve igual que antes
- **THEN** no publica fecha y la lista como pendiente

### Requirement: Pendientes por Claude
Una tarea diaria de Claude SHALL listarle a Rodrigo lo que hay que mirar a mano, esperar su respuesta y registrar "sigue igual" o el cambio. SHALL NOT desplegar ni commitear sin su OK.

#### Scenario: Coto ilegible
- **WHEN** Rodrigo contesta que Coto sigue igual
- **THEN** Coto queda confirmada hoy y la app lo muestra sin deploy
