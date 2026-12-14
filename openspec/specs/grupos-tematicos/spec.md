# grupos-tematicos Specification

## Purpose

Saber a qué grupo de compra pertenece un producto (Perro, Pañales, Cerveza, Vino), para darle a cada persona una respuesta sobre lo que gasta en lo suyo y, más adelante, para que las marcas de cada grupo sepan a quién orientar un premio.

## Requirements

### Requirement: Grupos definidos en un solo lugar
Los grupos SHALL definirse en un solo archivo de datos. Cada grupo tiene id, nombre, ícono, categorías de SEPA, palabras que excluyen y, opcionalmente, palabras que incluyen. La API y los tests SHALL leer ese archivo. Los grupos de este change SHALL ser:

| Grupo | Categoría de SEPA | Ajuste |
| --- | --- | --- |
| Perro | Alimento para mascotas | excluye lo de gatos (gato, felino, cat y sus marcas), las piedras sanitarias y lo mal categorizado |
| Pañales | Panales (así se llama en la taxonomía) | ninguno |
| Cerveza | Cerveza | ninguno |
| Vino | Vinos y licores | excluye licores, destilados, aperitivos, vermut, sidra y lo que no es bebida |

La lista exacta de palabras de cada grupo es la del archivo de datos; cada falso positivo encontrado queda como caso en los tests.

Todo grupo SHALL partir de al menos una categoría de SEPA. Un grupo armado solo con palabras de la descripción SHALL no existir.

#### Scenario: Agregar un grupo
- **WHEN** se agrega un grupo "Mate" al archivo con la categoría Yerba
- **THEN** los productos de yerba empiezan a informar el grupo Mate sin tocar el código de la API

#### Scenario: Grupo sin categoría
- **GIVEN** un grupo en el archivo sin ninguna categoría
- **WHEN** corren los tests
- **THEN** el test del archivo falla

### Requirement: Productos de cada grupo
Un producto SHALL pertenecer a un grupo si está en una de sus categorías, su descripción o su marca no contiene ninguna palabra que excluye y, si el grupo tiene palabras que incluyen, contiene alguna. La comparación SHALL ignorar mayúsculas y tildes. La pertenencia SHALL calcularse una vez por índice y quedar en memoria.

#### Scenario: Alimento para gatos
- **GIVEN** "ALIMENTO GATO ADULTO 1KG" en la categoría Alimento para mascotas
- **WHEN** se clasifica
- **THEN** no pertenece al grupo Perro

#### Scenario: Fernet
- **GIVEN** "FERNET BRANCA 750ML" en la categoría Vinos y licores
- **WHEN** se clasifica
- **THEN** no pertenece al grupo Vino

### Requirement: Sin grupos de salud ni de dieta
Este change SHALL no definir grupos de salud ni de dieta (Sin TACC, celíacos, vegetariano, vegano, proteico, bajo en calorías). Ninguna pantalla SHALL decir que un producto es apto para celíacos. Sumarlos más adelante requiere un change propio, con una fuente oficial (por ejemplo, el listado de ANMAT de alimentos libres de gluten) y un consentimiento explícito, porque son datos sensibles.

#### Scenario: Buscar Sin TACC en los grupos
- **WHEN** se leen los grupos del archivo
- **THEN** no hay ninguno de salud ni de dieta

### Requirement: La cotización informa el grupo
La respuesta de `POST /mismo-producto/lista` SHALL incluir en cada producto la lista `grupos` con los ids de los grupos a los que pertenece, vacía si no pertenece a ninguno. El pedido SHALL no cambiar, y el servidor SHALL no guardar qué grupos aparecieron en cada pedido.

#### Scenario: Cotizar unos pañales
- **GIVEN** un pañal de la categoría Pañales
- **WHEN** se cotiza una lista que lo incluye
- **THEN** ese producto viene con `grupos: ["panales"]`

#### Scenario: Producto sin grupo
- **WHEN** se cotiza un paquete de fideos
- **THEN** ese producto viene con `grupos: []`

### Requirement: Grupos sin consultas nuevas
La clasificación SHALL salir del índice de Mismo producto que la API ya tiene en memoria, sin consultas a BigQuery.

#### Scenario: Muchas cotizaciones
- **WHEN** se cotizan 1.000 listas en un día
- **THEN** no hay ninguna consulta nueva a BigQuery por los grupos
