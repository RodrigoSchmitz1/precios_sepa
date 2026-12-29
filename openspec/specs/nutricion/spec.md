# nutricion Specification

## Purpose

TBD - created by archiving change nutricion-por-peso. Update Purpose after archive.

## Requirements

### Requirement: La tabla nutricional sale de una fuente abierta y se valida
El sistema SHALL tomar la tabla nutricional de Open Food Facts, por código de barras, y SHALL usarla solo para productos que están en SEPA. Por cada producto SHALL guardar, cada 100 g o 100 ml: calorías, proteínas, hidratos de carbono, azúcares, grasas, grasas saturadas, fibra y sodio, cuando la fuente los tenga.
- Un producto SHALL contar como "con tabla" solo si tiene calorías y proteínas.
- Un producto NO SHALL contar como "con tabla" si algún nutriente en gramos es negativo o pasa de 100 g, si proteínas, hidratos y grasas suman más de 105 g, o si las calorías se alejan más de un 20% y más de 15 kcal de 4 × proteínas + 4 × hidratos + 9 × grasas (cuando están las tres).
- Un dato de fibra de más de 50 g, o que junto con proteínas, hidratos y grasas pasa de 105 g, SHALL sacarse sin descartar el resto de la tabla.
- Una tabla verificada como errónea SHALL poder descartarse por su código, en una lista en el repo. NO SHALL corregirse a mano.
- Los datos SHALL actualizarse a mano, no más de una vez por día, y SHALL guardar la fecha en que se bajaron.
- Ninguna parte de esta función SHALL hacer consultas a BigQuery.

#### Scenario: Un producto con tabla completa
- **GIVEN** la leche La Serenísima 1 L figura en Open Food Facts con 62 kcal y 3 g de proteínas cada 100 ml, y está en SEPA
- **WHEN** se cargan los datos
- **THEN** el producto cuenta como "con tabla" con esos valores

#### Scenario: Una tabla que no cierra
- **GIVEN** un producto figura con 20 g de proteínas, 60 g de hidratos, 10 g de grasas y 50 kcal cada 100 g
- **WHEN** se cargan los datos
- **THEN** el producto no cuenta como "con tabla", porque 50 kcal está lejos de las 410 kcal que dan sus macronutrientes

#### Scenario: Un producto que no está en SEPA
- **GIVEN** un producto argentino figura en Open Food Facts pero ninguna cadena lo informa en SEPA
- **WHEN** el usuario busca en Nutrición por peso
- **THEN** ese producto no aparece

### Requirement: El precio de cada nutriente
Para cada producto con tabla, con tamaño en peso o volumen (gramos o centímetros cúbicos) y con al menos un precio creíble, el sistema SHALL calcular cuánto cuestan 10 g de proteína, 100 kcal y 10 g de fibra, a partir del precio más bajo creíble entre las cadenas de súper.
- Con una zona elegida, SHALL usar solo las cadenas con sucursal en la zona. Sin zona, SHALL usar todas y decir que el precio es de todo el país.
- Los mayoristas y las farmacias NO SHALL contar.
- Un producto vendido por unidad, sin peso ni volumen, NO SHALL tener precio por nutriente.
- Un nutriente en cero NO SHALL tener precio.
- Un producto cuyo precio por kilo o litro es menos del 10% de la mediana de su categoría NO SHALL tener precio por nutriente: es un tamaño o un precio mal informado.
- El precio SHALL presentarse como el precio de la cadena, que vale para todas sus sucursales, y no como el de una sucursal.

#### Scenario: Proteína de un atún
- **GIVEN** un atún de 170 g tiene 25 g de proteínas cada 100 g y su precio más bajo creíble en la zona es $ 1.750 en Día
- **WHEN** el sistema calcula el precio de la proteína
- **THEN** 10 g de proteína cuestan $ 412 en Día (170 g traen 42,5 g de proteína)

#### Scenario: Un producto vendido por unidad
- **GIVEN** un producto con tabla tiene tamaño "1 unidad"
- **WHEN** el sistema calcula el precio de los nutrientes
- **THEN** el producto no tiene precio por nutriente, pero su tabla se sigue mostrando

### Requirement: Nutrición por peso
La pestaña Alimentos de Fitness SHALL ofrecer los rankings Proteína barata, Proteína liviana y Fibra barata, con una categoría opcional, y SHALL listar hasta 20 productos.
- Proteína barata y Fibra barata SHALL ordenarse del más barato al más caro por 10 g del nutriente. Proteína liviana SHALL ordenarse por gramos de proteína cada 100 kcal, de mayor a menor, y mostrar el precio sin ordenar por él.
- El primero de la lista SHALL decirse en una frase con el producto, la cadena y el valor que ordena.
- Cada fila SHALL mostrar el nombre, el tamaño, la cadena más barata, su precio, el valor que ordena y cuánto trae cada 100 g o 100 ml, y SHALL poder sumarse a Mi compra.
- Para los rankings de proteína SHALL entrar solo productos con al menos 5 g cada 100 g y en los que la proteína aporte al menos el 20% de las calorías. Para fibra, productos con al menos 3 g cada 100 g.
- NO SHALL haber un ranking de calorías más baratas.
- SHALL decir cuántos productos con tabla se compararon y la fuente con su fecha.

#### Scenario: La proteína más barata de la zona
- **GIVEN** el usuario tiene una zona elegida
- **WHEN** abre Alimentos con "Proteína barata"
- **THEN** ve en una frase el producto con los 10 g de proteína más baratos entre las cadenas de su zona, y debajo hasta 20 productos en orden

#### Scenario: Proteína liviana
- **GIVEN** un atún al natural con 26 g de proteína y 116 kcal cada 100 g, y un queso con 25 g y 360 kcal
- **WHEN** el usuario elige "Proteína liviana"
- **THEN** el atún (22,4 g cada 100 kcal) aparece antes que el queso (6,9 g cada 100 kcal)

#### Scenario: Sin calorías baratas
- **WHEN** alguien pide `/api/nutricion/ranking?nutriente=kcal`
- **THEN** recibe 422

#### Scenario: Una harina no es proteína
- **GIVEN** una harina con 10 g de proteína y 340 kcal cada 100 g, el 12% de sus calorías
- **WHEN** el usuario abre Alimentos con "Proteína barata"
- **THEN** la harina no aparece, aunque sus 10 g de proteína sean baratos

#### Scenario: Lentejas sí
- **GIVEN** unas lentejas con 24 g de proteína y 352 kcal cada 100 g, el 27% de sus calorías
- **WHEN** el usuario abre Alimentos con "Proteína barata"
- **THEN** las lentejas pueden aparecer

#### Scenario: Filtrar por categoría
- **WHEN** el usuario elige "Proteína" y la categoría "Lácteos"
- **THEN** la lista solo muestra productos de esa categoría

#### Scenario: Sumar a la compra
- **WHEN** el usuario toca "Sumar" en una fila
- **THEN** el producto queda en Mi compra y la fila dice "✓ En la lista"

### Requirement: La nutrición en el detalle del producto
El detalle de un producto SHALL mostrar su nutrición.
- Con tabla, SHALL mostrar a la vista calorías, proteína, azúcar y grasas cada 100 g o 100 ml, las que tenga, y plegados los demás valores y el precio de 10 g de proteína.
- Sin tabla, SHALL decir "Todavía no tenemos su tabla nutricional" y NO SHALL mostrar valores estimados.
- SHALL decir que los datos son de Open Food Facts y pueden tener errores.

#### Scenario: Escanear un yogur con tabla
- **WHEN** el usuario escanea un yogur que tiene tabla y abre su detalle
- **THEN** ve los cuatro valores cada 100 g, y en "Ver la tabla completa" el resto y el precio de 10 g de proteína

#### Scenario: Falta un valor
- **GIVEN** la tabla no informa el azúcar
- **WHEN** el usuario abre el detalle
- **THEN** ve los otros tres valores, y no un cero

#### Scenario: Un producto sin tabla
- **WHEN** el usuario abre un producto que no tiene tabla
- **THEN** lee "Todavía no tenemos su tabla nutricional"

### Requirement: Una alternativa de la misma categoría
En el bloque Nutrición, el sistema SHALL ofrecer como mucho una alternativa con más proteína y como mucho una con menos azúcar, de la misma categoría, con tabla y con un precio por kilo o litro igual o menor que el del producto, calculado con las mismas cadenas.
- "Más proteína" SHALL querer decir al menos un 25% y 2 g más cada 100 g. "Menos azúcar" SHALL querer decir al menos un 25% y 3 g menos cada 100 g.
- Entre varias, SHALL elegirse la de mayor diferencia y, a igualdad, la más barata por kilo o litro.
- El texto SHALL comparar números ("el doble de proteína", "la mitad de azúcar") y NO SHALL decir que un producto es "más sano" ni mostrar octógonos.
- Sin una alternativa que cumpla, NO SHALL mostrarse nada en su lugar.

#### Scenario: Un yogur con más proteína al mismo precio
- **GIVEN** el yogur elegido tiene 3 g de proteínas cada 100 g y cuesta $ 5.000 el kilo, y otro yogur de la misma categoría tiene 6 g y cuesta $ 4.800 el kilo en las mismas cadenas
- **WHEN** el usuario mira el bloque Nutrición
- **THEN** ve la alternativa "Por el mismo precio por kilo: el otro yogur, con el doble de proteína", y puede abrirla

#### Scenario: Sin alternativa
- **GIVEN** ningún producto de la categoría cumple las condiciones
- **WHEN** el usuario mira el bloque Nutrición
- **THEN** no ve ninguna alternativa
