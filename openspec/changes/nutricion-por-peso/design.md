# Design

## Context

- El índice de Mismo producto (`api/mismo_producto.py`, `armar_indice`) ya está en memoria: por producto trae `categoria`, `cantidad_normalizada`, `unidad_normalizada` (`g`, `cc` o `unidad`) y `precios` por cadena con `precio_mediano` y `precio_creible`. Los mayoristas van aparte (`mayoristas`) y las farmacias llevan `farmacia: True`.
- La zona llega como lista de cadenas, igual que en `GET /quien-gana/zona`, que también recalcula desde el índice sin tocar BigQuery.
- Los datos que no salen de SEPA viven como JSON en `api/datos/` (`abreviaturas.json`, `grupos.json`, `promos_bancarias.json`) y se cargan al arrancar.
- El escáner (`components/Escaner.tsx`) lleva al detalle de Mismo producto con `?p=<código>`.
- Medición del 14-12 (236 alimentos del buscador, la mayoría en 12 cadenas o más): 61% con tabla completa, 28% en Open Food Facts con tabla incompleta, 11% ausentes. La búsqueda de Open Food Facts con `countries_tags_en=argentina&states_tags=en:nutrition-facts-completed` devuelve 8.291 productos y responde sin cuenta. La búsqueda sin el filtro de estado pide cuenta.

## Goals / Non-Goals

**Goals:**
- Tener la tabla nutricional de los productos de SEPA sin gastar y sin consultas a BigQuery.
- Precio por nutriente con las mismas reglas de precio que Mismo producto (creíble, por cadena, zona por cadenas).
- Una sección y un bloque en el detalle que se entiendan en el celular en una frase.

**Non-Goals:**
- Frescos sin código de barras, lectura de etiquetas por foto, octógonos, sin TACC, despensa, dieta y registro de comidas.
- Cargar tablas a mano o corregir los datos de Open Food Facts desde Changuito.

## Decisions

### Fuente: la exportación CSV de Open Food Facts, no la búsqueda
Un script `orquestacion/scripts/bajar_nutricion.py` baja la exportación completa que publica Open Food Facts (CSV comprimido, 1,57 GB el 15-12), la deja en `orquestacion/scripts/openfoodfacts/` (fuera de git), se queda con los renglones de Argentina y escribe `api/datos/nutricion.json`: `{ "fecha": "AAAA-MM-DD", "fuente": "Open Food Facts", "licencia": "ODbL", "productos": { "<código sin ceros a la izquierda>": { "kcal", "proteinas", "hidratos", "azucares", "grasas", "saturadas", "fibra", "sodio" } } }`, con valores cada 100 g o 100 ml redondeados a 1 decimal y el sodio en miligramos.
- **Alternativa descartada el 15-12, después de probarla:** la búsqueda de la API filtrada por Argentina. Sin cuenta entrega 10 páginas (1.000 de 8.291 productos) y en la 11 responde 401, además de muchos 503.
- **Alternativa descartada:** consultar producto por producto los ~75 mil códigos de SEPA. Son horas al ritmo permitido y la mayoría no está.
- El archivo guarda todos los productos argentinos con calorías y proteínas, no solo los de SEPA. El script no necesita la lista de SEPA (sacarla pediría leer BigQuery), y el cruce se hace en la API.
- Se corre a mano, como la carga de promos bancarias. Una vez por mes alcanza.

### Validación en la API, no en el script
`api/nutricion.py` valida cada producto al cargar, con las reglas del spec: gramos entre 0 y 100, proteínas + hidratos + grasas ≤ 105 g y calorías a menos de un 20% o de 15 kcal de 4p + 4h + 9g. Los umbrales viven como constantes en ese módulo y la API los devuelve en la respuesta para que el texto de la página no los repita. El script solo baja: si cambian las reglas, no hay que volver a bajar.

Ajustes del 15-12, después de mirar los primeros 20 en Palermo y Tandil: la fibra imposible (82 g en un poroto) se saca sola; el arroz con 37 g de proteína y el azúcar con 43 g van a una lista de tablas descartadas, porque una regla de "proteína rara para su categoría" se llevaba atunes, maní, quesos rallados y suplementos; y no cotiza un precio por kilo menor al 10% de la mediana de su categoría (10 productos, todos errores de tamaño o precio).

### Cruce por código de barras sin ceros a la izquierda
SEPA y Open Food Facts pueden escribir el mismo EAN con o sin ceros adelante. Las dos claves se normalizan quitándolos. Si dos productos de Open Food Facts caen en la misma clave, gana el de `last_modified_t` más reciente.

### Precio por nutriente
Precio base = el `precio_mediano` más bajo entre las cadenas de súper con `precio_creible`, sin mayoristas ni farmacias y, con zona, solo entre las cadenas de la zona. Es la misma regla con la que Mismo producto elige la cadena más barata.
- Gramos del envase: `cantidad_normalizada` si la unidad es `g` o `cc`. Con `cc` se usa el valor de Open Food Facts cada 100 ml, sin pasar a gramos.
- Precio de 10 g de proteína = precio base / (cantidad / 100 × proteínas) × 10. Lo mismo con 100 kcal y 10 g de fibra.
- Se redondea a pesos enteros para mostrarlo y se ordena con el valor sin redondear.

### Endpoints separados del detalle de Mismo producto
- `GET /nutricion/ranking?nutriente=proteina|kcal|fibra&categoria=&cadenas=` devuelve hasta 20 filas, más la cantidad de productos comparados, la fecha de los datos y los umbrales.
- `GET /nutricion/producto/{id_producto}?cadenas=` devuelve la tabla (o `null`), el precio por nutriente y hasta dos alternativas.
- El detalle de Mismo producto (`GET /mismo-producto/{id_producto}`) no cambia: el bloque Nutrición pide lo suyo aparte y, si falla, el detalle se sigue viendo.
- Una cadena desconocida no es error. Si ninguna de las cadenas pedidas tiene precio, el ranking devuelve una lista vacía y dice por qué, como hace la zona en Mismo producto.

### Alternativa
Candidatos: misma `categoria`, con tabla, con la misma unidad (`g` con `g`, `cc` con `cc`) y precio por kilo o litro ≤ el del producto, calculado con las mismas cadenas. Se elige el de mayor ganancia relativa y, a igualdad, el más barato por kilo o litro. Las frases ("el doble", "la mitad", "un 40% más") las arma una función del frontend a partir de los dos valores, con un test de tabla.

### Frontend
- `pages/NutricionPage.tsx`, diferida en `pages/diferidas.tsx` y con ruta `/nutricion`. Entrada "Nutrición" en el menú Más (`components/Layout.tsx`), después de Buscar. Usa la zona compartida y el botón de sumar a Mi compra que ya existen.
- `components/NutricionDelProducto.tsx` en el detalle de `MismoProductoPage.tsx`, debajo de la lista de precios.
- La atribución ("Datos nutricionales: Open Food Facts, ODbL, al DD/MM") va en los dos lugares y en Cómo se calcula.

## Risks / Trade-offs

- **Datos con errores de la fuente** → la validación descarta lo que no cierra, y cada bloque lo dice. Un error que cierra (por ejemplo, la tabla de otro sabor) se puede colar. Se acepta y se cita la fuente.
- **Cobertura parcial**: 61% en productos populares, menos en los raros → el ranking dice cuántos productos se compararon. Completar tablas por foto queda para un change siguiente.
- **Proteína por peso premia productos raros o mal informados** → el ranking pide 5 g de proteína cada 100 g y precio creíble. Si aparece un caso absurdo, se revisan los umbrales, que están en un solo lugar.
- **Calorías baratas pueden empujar a aceite o azúcar** → es un dato útil para un presupuesto ajustado. No se presenta como recomendación: la página compara números.
- **Licencia ODbL** → se cita la fuente en la página y en Cómo se calcula, y `api/datos/nutricion.json` queda en el repo público, abierto como exige la licencia. Se documenta en `docs/DECISIONES.md`.
- **Memoria de la API** → unos 8 mil productos con 8 números cada uno son menos de 2 MB. Se mide la memoria de Cloud Run después del deploy, como siempre.
- **Open Food Facts cambia la exportación** → el script falla sin escribir nada y el archivo del repo sigue sirviendo. Solo se pierde la actualización hasta adaptarlo.
