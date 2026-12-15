# frutas-y-verduras Specification

## Purpose

Que Mis comidas y la página Frutas y verduras cubran lo que se come todos los días: valores nutricionales del USDA, unidades, cuánto se tira y la validación de tablas con fibra. No muestra precios: las cadenas no autorizaron leer sus catálogos.

## Requirements

### Requirement: Base de frutas y verduras
`GET /api/nutricion/frutas-y-verduras` SHALL devolver cada fruta y verdura con su nombre argentino, su grupo y sus valores cada 100 g de porción comestible: crudo y, si los hay, cocido con la forma de cocción. Los hidratos SHALL ser los disponibles (sin la fibra). Cada estado SHALL traer sus unidades con nombre y gramos, si las tiene. La respuesta SHALL incluir la fecha, la fuente y la licencia. Al cargar, la API SHALL descartar los valores que no pasen la validación de las tablas nutricionales. Servir la base NO SHALL consultar BigQuery.

#### Scenario: Pedir la base
- **WHEN** alguien pide `/api/nutricion/frutas-y-verduras`
- **THEN** recibe, entre otras, la "Banana" con 89 kcal y 20,2 g de hidratos cada 100 g y la unidad "1 mediana" de 118 g, más la fuente "USDA FoodData Central"

#### Scenario: Una verdura con cocido
- **WHEN** alguien mira la papa
- **THEN** ve los valores crudos y los de la papa hervida

### Requirement: La fibra cuenta en la validación
La validación de calorías SHALL aceptar que la fibra aporte entre 0 y 2 kcal por gramo. SHALL calcular las kcal esperadas sin fibra (4 × proteínas + 4 × hidratos + 9 × grasas) y con fibra (lo mismo + 2 × fibra). Una tabla SHALL cerrar si sus kcal caen entre esas dos cuentas, o si caen fuera pero dentro de la tolerancia de siempre, medida contra el extremo más cercano. La regla SHALL vivir en un solo lugar y valer igual para Open Food Facts, los cortes, las frutas y verduras y los productos propios.

#### Scenario: Arvejas frescas
- **GIVEN** las arvejas tienen 81 kcal, 5,4 g de proteínas, 8,7 g de hidratos, 0,4 g de grasas y 5,7 g de fibra cada 100 g
- **WHEN** la API carga la base
- **THEN** las arvejas pasan la validación

#### Scenario: Salvado del USDA
- **GIVEN** un salvado con 216 kcal, 15,6 g de proteínas, 21,7 g de hidratos, 4,3 g de grasas y 42,8 g de fibra cada 100 g
- **WHEN** se valida la tabla
- **THEN** pasa, porque sus kcal caen entre la cuenta sin fibra y la cuenta con fibra

#### Scenario: Ninguna tabla que pasaba deja de pasar
- **GIVEN** las tablas de `nutricion.json` que pasaban con la regla sin fibra
- **WHEN** se validan con la regla nueva
- **THEN** todas siguen pasando

### Requirement: Anotar por unidad
En Mis comidas, un alimento con unidades SHALL poder anotarse eligiendo una unidad y una cantidad, de media unidad a 20 en pasos de media, además de por gramos. La página SHALL mostrar los gramos que resultan y SHALL guardar la anotación en gramos, con el nombre de la unidad para mostrarla.

#### Scenario: Dos bananas
- **WHEN** el usuario elige "Banana", "1 mediana" y cantidad 2
- **THEN** ve 236 g y 210 kcal, y la anotación dice "2 bananas medianas"

#### Scenario: Media palta
- **WHEN** elige "Palta", "1 palta" y cantidad 0,5
- **THEN** ve 101 g (la mitad de 201 g, redondeada) y la anotación dice "½ palta"

### Requirement: Frutas y verduras en el buscador de Mis comidas
El buscador de Mis comidas SHALL ofrecer las frutas y verduras junto con los cortes, con crudo o cocido cuando haya cocido, igual que los cortes. Buscar sin tilde SHALL encontrar lo que tiene tilde: "limon" encuentra "Limón".

#### Scenario: Buscar sin tilde
- **WHEN** el usuario escribe "anana"
- **THEN** ve "Ananá"

### Requirement: Cuánto hay que comprar
Cada alimento con porcentaje de desperdicio conocido (cáscara, carozo, tallo, chala) SHALL traerlo en la base, con qué es lo que se tira. La página SHALL decir cuánto pesa una unidad con lo que se tira: gramos comestibles de la unidad ÷ (1 − desperdicio). Sin el porcentaje, NO SHALL mostrar ese dato.

#### Scenario: Una banana
- **GIVEN** el desperdicio de la banana es 36% de cáscara y una banana mediana pesa 118 g comestibles
- **WHEN** el usuario mira la banana
- **THEN** lee que una mediana pesa unos 184 g con cáscara

#### Scenario: Sin desperdicio cargado
- **GIVEN** un alimento sin porcentaje de desperdicio
- **WHEN** el usuario lo mira
- **THEN** no ve ninguna frase de peso con cáscara

### Requirement: Página de frutas y verduras
La página `/frutas-y-verduras` SHALL listar las frutas y las verduras en dos pestañas. Cada fila SHALL mostrar el nombre y las calorías de una unidad típica, o cada 100 g si no tiene unidades. Al tocar una fila SHALL mostrar los valores cada 100 g (con el cocido, si lo hay), las unidades con sus gramos, el desperdicio ("Se tira el 36%: cáscara") y el botón "Anotar en Mis comidas", que abre Mis comidas con ese alimento elegido. La página SHALL nombrar la fuente de los valores y mostrar arriba la fruta o verdura del grupo con más fibra cada 100 g crudos. NO SHALL mostrar precios, y la API NO SHALL leer precios de las cadenas ni tener un endpoint de precios de frescos: `/api/frutas-y-verduras/precios` SHALL dar 404.

#### Scenario: Ver la banana
- **WHEN** el usuario abre Frutas y toca la banana
- **THEN** ve "una mediana: 105 kcal" en la fila, y en el detalle los valores cada 100 g, "1 mediana = 118 g" y "Anotar en Mis comidas"

#### Scenario: Anotar desde la página
- **WHEN** toca "Anotar en Mis comidas"
- **THEN** llega a Mis comidas con la banana elegida y lista para elegir unidad y cantidad
