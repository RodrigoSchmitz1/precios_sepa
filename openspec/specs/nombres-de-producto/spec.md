# nombres-de-producto Specification

## Purpose

Cómo se muestra el nombre de un producto o de una promo: la descripción de cada cadena en SEPA con las abreviaturas conocidas completas, igual en todas las pantallas y sin inventar.

## Requirements

### Requirement: Un solo diccionario de abreviaturas de SEPA
El sitio SHALL entender las abreviaturas de SEPA con un único diccionario versionado en el repo, que usan por igual la búsqueda y los nombres que se muestran. Cada entrada SHALL tener la abreviatura, una o más palabras completas y si se puede mostrar desplegada. Una entrada SHALL entrar al diccionario solo después de que una persona la revise; los candidatos que propone el script SHALL NOT usarse hasta entonces.

#### Scenario: Candidato sin revisar
- **GIVEN** el script propone "are → aretha" y nadie lo aceptó
- **WHEN** el usuario busca "aretha"
- **THEN** no aparecen productos que solo dicen "ARE"

#### Scenario: El mismo diccionario para buscar y mostrar
- **GIVEN** el diccionario tiene "hamb → hamburguesa" marcada para mostrar
- **WHEN** una promo dice "HAMB CLASICA X12 SWIFT"
- **THEN** buscar "hamburguesa" la encuentra y se muestra como "Hamburguesa clásica x12 Swift"

### Requirement: El nombre se muestra completo sin inventar
El nombre de un producto o de una promo SHALL mostrarse como la descripción de esa cadena con las abreviaturas marcadas para mostrar desplegadas y las tildes conocidas puestas. Una abreviatura con más de una lectura SHALL NOT desplegarse. Una palabra que no está en el diccionario SHALL quedar como está. El nombre SHALL NOT reemplazarse por la descripción de otra cadena.

#### Scenario: Abreviatura segura
- **GIVEN** la descripción "MERM DE DURAZNO 390G" y "merm → mermelada" marcada para mostrar
- **WHEN** se muestra la promo
- **THEN** el nombre es "Mermelada de durazno 390g"

#### Scenario: Abreviatura ambigua
- **GIVEN** "desc" significa descremado o descartable
- **WHEN** se muestra "LECHE DESC 1L"
- **THEN** el nombre dice "desc", sin desplegar

#### Scenario: Significa otra cosa en otro rubro
- **GIVEN** "gall → galletitas" se muestra solo en categorías de galletitas y golosinas
- **WHEN** se muestra "CALDO KNORR GALL X 12", de otra categoría o sin categoría
- **THEN** se lee como lo informó la cadena, y sigue encontrándose al buscar

### Requirement: El original de SEPA sigue a la vista
Cuando el nombre mostrado difiere de la descripción de SEPA, el detalle del producto o de la promo SHALL mostrar la descripción original tal como la informó la cadena.

#### Scenario: Ver cómo figura en SEPA
- **GIVEN** una promo que se muestra como "Hamburguesa clásica x12 Swift"
- **WHEN** el usuario abre su detalle
- **THEN** ve "En SEPA figura como: HAMB CLASICA X12 SWIFT"

### Requirement: El nombre mostrado es siempre el mismo
La misma descripción SHALL dar siempre el mismo nombre mostrado y las mismas palabras de búsqueda, en cualquier pantalla y en dos corridas con los mismos datos y el mismo diccionario.

#### Scenario: Dos pantallas
- **WHEN** la misma promo aparece en la vidriera y en la página de su súper
- **THEN** se llama igual en las dos
