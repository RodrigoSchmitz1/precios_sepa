# Spec Delta

## Purpose

Agrupar productos y personas alrededor de una necesidad de compra (Sin TACC, vegetariano y vegano, proteico, perros, pañales, cerveza y vino), para que cada usuario siga lo suyo con precios y promos de su zona, y para que más adelante las marcas tengan dónde sumar premios.

## ADDED Requirements

### Requirement: Grupos definidos en un solo lugar
Los grupos SHALL definirse en un solo archivo de datos. Cada grupo tiene id, nombre, ícono, categorías de SEPA, palabras que incluyen, palabras que excluyen y el método de selección: "por categoría" o "por descripción". La API, la página y los tests SHALL leer ese archivo. Los grupos iniciales SHALL ser:

| Grupo | Método |
| --- | --- |
| Sin TACC | por descripción |
| Vegetariano y vegano | por descripción |
| Proteico y bajo en calorías | por descripción |
| Perros | Alimento para mascotas, excluyendo gato |
| Pañales | por categoría |
| Cerveza | por categoría |
| Vino | Vinos y licores, solo vinos |

#### Scenario: Agregar un grupo
- **WHEN** se agrega un grupo "Mate" al archivo con la categoría Yerba
- **THEN** aparece en la lista de grupos sin tocar el código de la API ni el de la página

### Requirement: Productos de cada grupo
Un producto SHALL pertenecer a un grupo si está en una de sus categorías (o el grupo no las limita) y su descripción o su marca contiene alguna palabra que incluye (si el grupo las tiene) y ninguna que excluye. La comparación SHALL ignorar mayúsculas y tildes, y reconocer abreviaturas comunes de SEPA ("S/TACC", "SIN T.A.C.C.").

#### Scenario: Alimento para gatos
- **GIVEN** "ALIMENTO GATO ADULTO 1KG" en la categoría Alimento para mascotas
- **WHEN** se arma el grupo Perros
- **THEN** ese producto no está

#### Scenario: Abreviatura Sin TACC
- **GIVEN** "GALLETITAS ARROZ S/TACC 100G"
- **WHEN** se arma el grupo Sin TACC
- **THEN** el producto está

### Requirement: Página del grupo
La página de un grupo SHALL mostrar:
- los productos del grupo ordenados por precio por unidad de medida en las cadenas de la zona (o del país, diciéndolo), con un máximo de 60;
- las promos de hoy de esos productos cerca de la zona;
- un buscador dentro del grupo.

El precio SHALL presentarse como precio por cadena, y las promos como de las sucursales cerca, igual que el resto del sitio.

#### Scenario: Grupo Pañales en Palermo
- **GIVEN** la zona es Palermo
- **WHEN** el usuario abre `/grupos/panales`
- **THEN** ve pañales ordenados por precio por unidad en las cadenas cerca, y las promos de pañales de hoy en sucursales cerca

#### Scenario: Sin zona
- **WHEN** el usuario abre un grupo sin zona elegida
- **THEN** ve precios del país con la aclaración "en todo el país" y la invitación a elegir su zona

### Requirement: Precisión dicha en los grupos por descripción
Los grupos "por descripción" SHALL decir en la página que incluyen los productos cuya descripción lo dice, y que puede haber otros aptos que no lo digan. El grupo Sin TACC SHALL además recomendar verificar el logo oficial en el envase. Ninguna página de grupo SHALL afirmar que un producto es apto para celíacos.

#### Scenario: Leer el grupo Sin TACC
- **WHEN** el usuario abre Sin TACC
- **THEN** lee que los productos se eligieron porque su descripción dice sin TACC y que conviene verificar el logo en el envase

### Requirement: Sumarse a un grupo
El usuario SHALL poder sumarse a uno o más grupos y salir con un toque. Los grupos elegidos SHALL guardarse en el teléfono y, con cuenta, sincronizarse. Al sumarse, la app SHALL ofrecer vigilar hasta 5 productos del grupo con los avisos de oferta existentes. Sumarse SHALL no mandar datos nuevos a la API.

#### Scenario: Sumarse a Cerveza
- **WHEN** el usuario toca "Sumarme" en Cerveza
- **THEN** el botón pasa a "Sos parte", Cerveza aparece primero en Tus grupos y la app ofrece vigilar 5 cervezas

### Requirement: Cartel de premios del grupo
Cada página de grupo SHALL tener un cartel que diga que las marcas del grupo van a poder sumar premios para sus socios fundadores, con enlace a Tu historial, sin nombrar marcas, premios ni fechas.

#### Scenario: Ver el cartel
- **WHEN** el usuario abre cualquier grupo
- **THEN** ve el cartel con el enlace a Tu historial y ningún nombre de marca ni monto

### Requirement: Grupos sin consultas nuevas
La lista de grupos y la página de cada grupo SHALL salir de los índices que la API ya tiene en memoria, sin consultas a BigQuery, y la lista de productos de cada grupo SHALL calcularse una vez por índice.

#### Scenario: Muchas visitas a un grupo
- **WHEN** 1.000 visitantes abren el grupo Vino en un día
- **THEN** no hay ninguna consulta nueva a BigQuery
