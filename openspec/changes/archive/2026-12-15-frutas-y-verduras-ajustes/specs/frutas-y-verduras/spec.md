## MODIFIED Requirements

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

#### Scenario: Fibra dentro de los hidratos
- **GIVEN** una tabla de Open Food Facts con 160 kcal, 0 g de proteínas, 40 g de hidratos, 0 g de grasas y 40 g de fibra
- **WHEN** se valida la tabla
- **THEN** pasa, como pasaba antes de contar la fibra

#### Scenario: Ninguna tabla que pasaba deja de pasar
- **GIVEN** las tablas de `nutricion.json` que pasaban con la regla sin fibra
- **WHEN** se validan con la regla nueva
- **THEN** todas siguen pasando

## ADDED Requirements

### Requirement: Sin precios de los catálogos de las cadenas
La página Frutas y verduras NO SHALL mostrar precios. La API NO SHALL leer precios de los catálogos online de las cadenas ni tener un endpoint de precios de frescos. La página SHALL mostrar los valores, las unidades y "Anotar en Mis comidas", y Cómo se calcula SHALL decir por qué no hay precios de frutas y verduras.

#### Scenario: Pedir precios de frescos
- **WHEN** alguien pide `/api/frutas-y-verduras/precios`
- **THEN** recibe 404

#### Scenario: Abrir la página
- **WHEN** el usuario abre Frutas y verduras
- **THEN** ve las frutas y verduras con sus kcal por unidad, sin precios ni frase de la más barata

### Requirement: El desperdicio a la vista
El detalle de un alimento con desperdicio conocido SHALL decir qué parte se tira y cuánto pesa, con el porcentaje redondeado y la descripción de la base.

#### Scenario: Banana
- **GIVEN** la banana tiene 36% de desperdicio, que es la cáscara
- **WHEN** el usuario abre el detalle de la banana
- **THEN** ve "Se tira el 36%: cáscara"

## REMOVED Requirements

### Requirement: Precio por kilo por cadena
**Reason**: Los términos de las cadenas no permiten usar sus catálogos en una app pública, y los catálogos traen precios absurdos.
**Migration**: No hay precio de frescos. Una fuente pública o con permiso irá en otro change.

### Requirement: El precio es el de la tienda online
**Reason**: Ya no se muestran precios de frescos.
**Migration**: Cómo se calcula explica por qué no hay precios.

### Requirement: Precio por unidad solo con desperdicio conocido
**Reason**: Sin precio por kilo no hay precio por unidad ni por nutriente.
**Migration**: El desperdicio queda en la base y a la vista en el detalle.

### Requirement: Interruptor de precios de frescos
**Reason**: El código de precios se borra; no hay nada que apagar.
**Migration**: Se quita `PRECIOS_FRESCOS_ACTIVOS`. Si estaba configurado en Cloud Run, se saca.
