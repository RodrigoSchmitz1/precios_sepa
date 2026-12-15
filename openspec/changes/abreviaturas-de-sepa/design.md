# Design

## Context

Hay dos buscadores de productos y no buscan igual:

- **Promos** (`mapa_promos.buscar`, usado por `/promos/mapa`, la página de una categoría y `/promos/super/{cadena}`): pasa la búsqueda a minúsculas y pregunta si es un pedazo de la descripción (`palabra in texto`). No saca tildes, no busca por palabras ("pan" trae empanadas), no tolera "yerva" y no ve lo que dicen otras cadenas.
- **Mismo producto** (`mismo_producto.buscar`, openspec buscador-que-encuentra): cada palabra buscada tiene que ser el comienzo de una palabra del producto, con plural y fonética, y el producto se busca también por `textos_busqueda` (cómo lo describen todas las cadenas, armado en `mart_mismo_producto`).

Ninguno entiende abreviaturas. Que "gall" encuentre "galletitas" anda (el usuario abrevia); lo que falla es lo contrario: el usuario escribe la palabra entera y la cadena la abrevió.

### Lo medido el 14-12 (Storage Read API, sin cuota)

- `mart_mapa_promos`: 79.379 filas, 20.708 pares (producto, descripción) distintos; 14.201 (69 %) tienen su producto en `mart_mismo_producto`.
- Promos con "hamb" como palabra y sin "hamburguesa": 36. Con los textos de otras cadenas, 18 la ganan ("HAMB PARRI 2UD" es "HAMBURGUESA PARRILLERAS UNION GANADERA X 2 UNI" en otra). Las otras 18 dicen "hamb" en todas las cadenas: solo las salva un diccionario.
- Diccionario aprendido: en cada producto de Mismo producto se juntan las palabras de todas sus descripciones; un par (corta, larga) cuenta cuando la larga empieza con la corta. Con al menos 8 productos y en al menos 35 % de los productos que usan la corta salen 363 candidatos. Los primeros: `gall → galletitas` (280), `liq → liquido` (269), `sh → shampoo` (269), `jab → jabon` (255), `yog → yogur` (243), `choc → chocolate` (240), `alim → alimento` (223), `aco → acondicionador` (164), `fid → fideos` (108), `alf → alfajor` (97), `merm → mermelada` (61). Hay ruido que la revisión saca: `are → aretha`, `cel → celular`, `sp → sport`, `ele → elemento`.

## Goals / Non-Goals

**Goals:** que la palabra entera encuentre la abreviada en los dos buscadores; que Promos busque igual que Mismo producto; que los nombres se lean completos sin inventar nada; costo cero por visitante.

**Non-Goals:** corregir errores de carga que no son abreviaturas; sinónimos sin letras en común; nombres reescritos por un modelo.

## Decisions

### D1. Un diccionario revisado, no "cualquier prefijo"
La alternativa obvia es la inversa del prefijo: que "hamburguesa" encuentre toda palabra del producto con la que empieza. Medido sobre las promos, trae basura: "panales" encontraría "pan", "gatorade" a "gato", "salsa" a "sal", "concentrado" a "con", "manija" a "mani". El diccionario explícito sabe que "hamb" es hamburguesa y "pan" no es panales.

Vive en `api/datos/abreviaturas.json`, versionado. Cada entrada: la abreviatura (normalizada), una o más palabras completas, y si se puede **mostrar**. Una abreviatura con dos lecturas ("desc" → descremado / descartable, "cr" → crema / crocante) sirve para buscar por las dos pero no se despliega al mostrar.

Se arma con `scripts/candidatos_abreviaturas.py`, que lee `mart_mismo_producto` por la Storage Read API y escribe los candidatos con sus números; una persona decide cuáles entran. El script no escribe el diccionario: proponer es automático, aceptar no. Correrlo de nuevo muestra solo los candidatos que todavía no se revisaron (los rechazados quedan anotados para no volver a preguntar).

Alternativa descartada: un seed de dbt. El diccionario lo usa la API al buscar y al mostrar; en dbt habría que llevarlo hasta la API por otro mart, y la regla quedaría en dos lugares.

### D2. Las abreviaturas se despliegan del lado del producto
Al armar el índice, cada palabra del producto que está en el diccionario suma sus palabras completas ("hamb" → también "hamburguesa"). La búsqueda no cambia: sigue siendo "cada palabra buscada es el comienzo de una palabra del producto". Así "hambur" también encuentra "HAMB", y el plural y la fonética se aplican sobre la palabra completa sin código nuevo.

Se hace en `mismo_producto.palabras` (o una función nueva al lado que use `normalizar`), que es lo que ya usan las dos búsquedas para partir en palabras.

### D3. Promos usa el mismo buscador por palabras
`mapa_promos.buscar` deja de buscar pedazos de texto y usa las mismas reglas de Mismo producto: palabras, plural, fonética y abreviaturas. Lo que se reutiliza son las funciones de palabras y de coincidencia; el orden de Promos sigue siendo el suyo (descuento), no el de Mismo producto.

Con 79 mil filas no alcanza con recorrer todas comparando palabras en cada pedido. El índice de promos suma un vocabulario: palabra → posiciones de las promos que la tienen. Una palabra buscada se resuelve buscando en el vocabulario ordenado las palabras que empiezan con ella (`bisect`) y uniendo sus posiciones; varias palabras se intersecan. Las posiciones ya están ordenadas por descuento, así que el resto de `buscar` (zona, vigencia, rubro, límite) no cambia.

Memoria: el vocabulario se arma sobre las ~20 mil descripciones distintas, no sobre las 79 mil filas, con palabras internadas y posiciones en `array("I")`, como el índice de Mismo producto (que pasó de 101 a 215 MiB la primera vez que guardó un `set` por producto). Se mide el pico antes y después.

### D4. Los textos de otras cadenas llegan a Promos por dbt
`mart_mapa_promos` suma `textos_busqueda`, tomado de `mart_mismo_producto` por `id_producto`. Hacer el cruce en la API obligaría a cargar Mismo producto antes que el mapa, y el mapa es lo primero que se carga en frío. El costo es una corrida diaria más pesada en unos MB; se mide con `--dry-run` antes de mergear (regla de costo cero).

Las promos sin producto en Mismo producto (31 %) se buscan por su descripción y el diccionario.

### D5. El nombre para mostrar lo arma la API
Cada producto y cada promo que la API devuelve suma `nombre`: su propia descripción con las abreviaturas marcadas **mostrar** desplegadas y las tildes de palabras conocidas puestas, respetando mayúsculas ("HAMB CLASICA X12 SWIFT" → "HAMBURGUESA CLÁSICA X12 SWIFT"). El frontend sigue pasando eso por `nombreLegible` (minúsculas, marca), así que queda "Hamburguesa clásica x12 Swift".

- Es la descripción de **esa** cadena, desplegada; no se reemplaza por el nombre que usa otra cadena. Así lo que se ve en Changuito se puede reconocer en la góndola de ese súper.
- `descripcion` sigue viniendo tal cual y se muestra en el detalle ("En SEPA figura como: HAMB CLASICA X12 SWIFT").
- Determinista: la misma descripción da siempre el mismo nombre (spec "El nombre de un producto no cambia solo").
- Una palabra cortada que no está en el diccionario queda como está. No se adivina.

Las tildes van en el mismo archivo, aparte de las abreviaturas: una lista de palabras sin tilde → con tilde ("clasica" → "clásica", "jabon" → "jabón"), solo las que no tienen otra lectura ("te" y "mas" no entran).

### D6. Se retira `/api/promos`
Es el primer buscador de Promos: hace un `SELECT ... WHERE LOWER(descripcion) LIKE` en BigQuery en cada pedido (con caché). Ninguna pantalla lo usa (`obtenerPromos` en `client.ts` no tiene llamadas), pero cualquiera puede pegarle y consumir cuota. Se borra el endpoint, la función del cliente y sus tipos sin uso.

## Risks / Trade-offs

- **Una abreviatura mal aceptada trae resultados raros** (si "pan" → "panales" entrara, "pañales" traería pan). Mitigación: revisión humana, tests con los casos que ya protege el spec de Mismo producto ("pan" no trae empanadas ni pañales primero), y la abreviatura ambigua no se muestra.
- **Más resultados, algunos menos exactos**: "hamburguesa" también trae "BIMBO artesano p/hamb" (pan para hamburguesa). Se acepta: es pan *para* hamburguesa y está en otra categoría; en Mismo producto el orden por categoría lo pone después.
- **El nombre desplegado puede diferir de la etiqueta del súper**. Por eso es la misma descripción desplegada, no otra, y el original queda en el detalle.
- **Memoria del índice de promos**: medir antes del deploy; si el pico pasa los 400 MiB, el vocabulario se arma solo sobre las palabras de 2 letras o más y sin números.
- **El diccionario envejece**: las cadenas inventan abreviaturas nuevas. El script se corre cuando haga falta y muestra solo lo nuevo; no hay tarea programada.

## Migration Plan

1. Diccionario y buscador de Mismo producto (sin deploy de datos: se prueba con la búsqueda).
2. dbt: `textos_busqueda` en `mart_mapa_promos`, con dry-run medido; corre en el pipeline siguiente.
3. Buscador de Promos y `nombre` en la API; el frontend usa `nombre` si viene, `descripcion` si no (así el orden de deploy no rompe nada).
4. Retirar `/api/promos`.
5. Deploy con OK de Rodrigo, sin tráfico primero, mirando memoria.

## Open Questions

- ¿El detalle muestra siempre "En SEPA figura como…" o solo cuando el nombre cambió? Propuesta: solo cuando cambió.
- ¿Desplegar abreviaturas en los tickets de Mis gastos? Los tickets vienen leídos de una foto, no de SEPA; queda afuera salvo que se pida.
