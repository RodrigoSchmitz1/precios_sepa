# Proposal

## Why

Rodrigo eligió el 12-12-2026 los grupos temáticos porque le dicen a una marca a quién orientar un premio o beneficio: quien compra pañales, alimento para perros, cerveza o vino. El 14-12, al debatirlo, se decidió que ese valor no necesita una página propia:
- Para el usuario, "los pañales más baratos en tu zona" repite lo que ya hace el buscador, no lo ayuda a controlar su plata y suma otra entrada al menú.
- Un grupo sin marcas ni gente es una sala vacía, y el cartel de premios prometía algo que todavía no existe.
- "Sin TACC" armado por palabras de la descripción parece una recomendación para celíacos. Además, declararse celíaco es un dato de salud (dato sensible, ley 25.326).

Lo que sí sirve ahora es que el grupo exista como dato y que le dé al usuario una respuesta útil sobre su propia plata: "Pañales este mes: $ 38.000. En Coto te salían $ 31.500". El grupo sale de lo que la persona compró en sus tickets, sin preguntarle nada. Es la misma línea que "Tu mes": herramienta, no juego.

## What Changes

- **Cuatro grupos** definidos en un solo archivo de datos: Perro, Pañales, Cerveza y Vino. Todos salen de categorías de SEPA (con exclusiones como "gato" o "fernet"), no de la descripción libre.
- **Clasificador en la API**: dado un producto, a qué grupos pertenece. Se calcula una vez por índice, en memoria.
- **La cotización dice el grupo**: la respuesta de `POST /mismo-producto/lista` suma `grupos` en cada producto. Tu mes ya cotiza los productos de los tickets con ese endpoint, así que no se manda ningún dato nuevo.
- **Bloque "Lo que comprás seguido" en Tu mes**, con hasta 3 grupos del mes:
  - lo gastado en el grupo y un gráfico chico contra el mes anterior;
  - si en las cadenas de la zona los mismos productos salían menos, cuánto y dónde.
- Fuera de este change, y anotado como siguiente paso: la página de cada grupo, "Sumarme", el cartel de premios y los grupos Sin TACC, vegetariano y proteico.

## Capabilities

### New Capabilities
- `grupos-tematicos`: qué es un grupo, cómo se eligen sus productos, qué grupos hay y por qué no hay grupos de salud ni de dieta, y cómo la cotización informa el grupo.

### Modified Capabilities
- `tu-mes`: suma el bloque "Lo que comprás seguido".

## Impact

- `api/datos/grupos.json` (nuevo), `api/grupos.py` (nuevo) y `api/test_grupos.py` (nuevo).
- `api/mismo_producto.py`: `cotizar_lista` suma `grupos` a cada producto. Es un campo nuevo; quien no lo lee no cambia.
- Frontend:
  - tipo de la respuesta en `api/client.ts`;
  - `utils/tuMes.ts`, una función pura nueva `loQueComprasSeguido`;
  - un bloque nuevo en `TuMesPage.tsx`.
- Sin BigQuery, sin rutas nuevas, sin datos nuevos guardados ni enviados.
