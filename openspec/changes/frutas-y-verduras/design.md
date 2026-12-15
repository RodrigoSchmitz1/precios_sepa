# Design

## Context

- SEPA no trae lo suelto. El 15-12, buscar banana, tomate, papa, cebolla o naranja en `/mismo-producto/buscar` devolvió solo envasados (jugos, conservas, bolsas de lechuga): ninguna fruta ni verdura suelta.
- Los catálogos VTEX de las cadenas sí la venden por kilo, pero no se leen (ver "Sin precios" más abajo). Para el contexto, el 15-12 la banana costaba:
  - Carrefour: $ 1.999 la "selección", otra a $ 3.599 (`measurementUnit: kg`, `unitMultiplier: 0.5`);
  - Día: $ 2.790 (`unitMultiplier: 1`);
  - Jumbo: $ 3.599;
  - Vea: $ 3.299;
  - Disco: $ 3.599;
  - ChangoMás (masonline): $ 2.999.

  En la página de Carrefour se ve "$ 1.999 / 1 K.": `Price` es por kilo y `unitMultiplier` es el paso del selector de cantidad, no un divisor. Coto no usa VTEX.
- Jumbo, Vea y Disco comparten SKU (10198 para la banana), pero cada uno tiene su precio.
- `api/fotos.py` ya consulta esos catálogos (`/api/catalog_system/pub/products/search`) con un User-Agent propio, un timeout de 4 s, un semáforo y caché.
- `registro-de-comidas` está implementado y sin commit: `api/nutricion_cortes.py`, `utils/comidas.ts` y `pages/ComidasPage.tsx`. `nutricion-por-peso` define `nutricion.tabla_valida`.
- El Mercado Central publica un zip por mes con los precios mayoristas de frutas y de hortalizas, pero su sitio dice "todos los derechos reservados".

## Goals / Non-Goals

**Goals:**
- Que Mis comidas cubra lo que se come todos los días, con unidades además de gramos.
- Decir cuánto pesa lo que se compra contra lo que se come.
- Costo cero: nada de BigQuery y nada pago.

**Non-Goals:**
- Precios de frescos de cualquier fuente (ver "Sin precios").
- Verdulerías, ferias y precios cargados por usuarios.
- Mercado Central y temporada.

## Decisions

### Base: USDA SR Legacy, hidratos disponibles y unidades del USDA
`api/datos/frutas_y_verduras.json` ya está armado con `orquestacion/scripts/armar_frutas_y_verduras.py`. Son 48 alimentos con el `fdc` de cada valor, y las mismas claves que `nutricion.json` (sodio en mg). Los hidratos son totales menos fibra, como en los rótulos argentinos y en Open Food Facts Argentina. Las unidades son los "portions" del USDA, que miden la porción comestible: la banana mediana pesa 118 g sin cáscara.
- Control contra ARGENFOODS (kcal cada 100 g, USDA contra UNLu):
  - coinciden dentro del 15%: papa hervida (87 / 88), tomate (18 / 20), batata (86 / 84), zapallito (17 / 13), banana (89 / 99);
  - manzana (52 / 64) y pera (57 / 70) dan entre 19% y 23% más en la UNLu, que mide la pulpa sin cáscara;
  - el zapallo común de acá coincide con "pumpkin" (26 / 27) y no con el anco (45), así que van los dos;
  - la palta de la UNLu tiene 26 g de grasa contra 15 g. Depende de la variedad, y se aclara en una nota.
- **Alternativa descartada:** ARGENFOODS, por su licencia no comercial. Es la misma decisión que en `registro-de-comidas`.

### La fibra en la validación
Con hidratos disponibles, `tabla_valida` (4p + 4h + 9g) rechaza alimentos con mucha fibra que están bien: las arvejas dan 60 kcal esperadas contra 81. Se suma 2 kcal por gramo de fibra, el valor que usa el Codex y que se usa para rotular. Es un cambio de una línea en `nutricion.py`, con un test. También cubre las tablas de Open Food Facts con mucha fibra (salvado, avena). Los casos compartidos con el frontend están en `api/fixtures/validacion_tablas.json`.

### `GET /nutricion/frutas-y-verduras` en `api/nutricion_frescos.py`
Tiene la misma forma que `nutricion_cortes.py`: carga al arrancar, valida y devuelve fuente, fecha y umbrales. No se mezcla con `/nutricion/cortes` porque los cortes no tienen unidades, y así la página de Frutas y verduras no baja los cortes.

### Desperdicio
La exportación CSV de SR Legacy de FoodData Central no trae el porcentaje que se tira; solo aparece el del mango. Está en el campo `Refuse` de `FOOD_DES.txt`, en la versión ASCII de SR28 (dominio público), que se bajó el 15-12 con el OK de Rodrigo. Cada alimento de la base lleva `desperdicio: {porcentaje, que}`; por ejemplo, la banana tiene 36% de cáscara. Peso con desperdicio = gramos comestibles ÷ (1 − porcentaje): la banana mediana, 118 g ÷ 0,64, unos 184 g. El choclo pierde 64% en chala y marlo, y las arvejas 62% en vainas. El porcentaje vale para lo que se compra crudo y entero.

### Sin precios
Una versión anterior leía el precio por kilo de las tiendas online de las cadenas. Se sacó el 15-12 después de leer sus términos de uso:
- Jumbo, Vea y Disco (Cencosud): el contenido del sitio se puede usar "exclusivamente con fines privados y no comerciales", y no se puede copiar, reproducir ni explotar para un uso que no sea el estrictamente personal, sin autorización previa y expresa.
- Carrefour: prohíbe el uso indebido y la copia o reproducción del contenido y de las bases de datos salvo autorización escrita, y cualquier software que interfiera con sus bases de datos.
- Día: prohíbe el uso indebido y la reproducción de los contenidos salvo autorización escrita.
- ChangoMás: la página de términos es una imagen y no se pudo leer.
Ninguno nombra el scraping ni los catálogos, y ningún robots.txt bloquea la ruta del catálogo. Aun así, una app pública que redistribuye sus datos no es "uso personal". Sin permiso, no se muestran precios de frescos. Si alguna cadena autoriza por escrito, se retoma como otro change.
- **Alternativa descartada:** prender los precios igual, con poco volumen y un User-Agent que dice quién es. Es un riesgo que eligió no correr.
- **Alternativa descartada:** solo Día y Carrefour. Quedaría una comparación de dos cadenas, que no dice dónde está más barato.

### Página `/frutas-y-verduras`
Una lista con dos pestañas, Frutas y Verduras. Cada fila muestra el nombre y las kcal de una unidad típica. Al tocar una fila se abre el detalle con los valores cada 100 g, las unidades, cuánto pesa con lo que se tira y "Anotar en Mis comidas", que lleva a `/comidas?alimento=<clave>`.

## Risks / Trade-offs

- **Valores del USDA para variedades argentinas** → la diferencia contra la UNLu es chica salvo en el zapallo (resuelto) y la palta (con nota).
- **Sin precios la sección vale menos que la promesa original** → es el costo de no usar datos sin permiso. Sigue sirviendo para anotar lo que se come y saber cuánto comprar.
- **Memoria**: la base pesa unos 40 KB.
