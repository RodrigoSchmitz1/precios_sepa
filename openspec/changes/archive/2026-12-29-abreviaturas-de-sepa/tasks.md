# Tasks

## 1. Diccionario

- [x] 1.1 `scripts/candidatos_abreviaturas.py`: lee `mart_mismo_producto` por la Storage Read API, junta las palabras de todas las descripciones de cada producto y propone pares (corta → larga) con productos y proporción; no muestra los ya revisados. Verificar: corrido sobre los datos del día da los 363 candidatos medidos el 14-12 (o el número del día, anotado).
- [x] 1.2 Revisar los candidatos con Rodrigo y escribir `api/datos/abreviaturas.json` (abreviaturas, si se muestran, rechazados) y la lista de tildes. Verificar: contiene "hamb → hamburguesa"; no contiene "pan", "gato", "sal", "con", "are".
- [x] 1.3 Función única que carga el diccionario y devuelve las palabras de un texto con sus completas (en `mismo_producto.py`, junto a `normalizar`). Tests: "HAMB CLASICA" tiene "hamburguesa"; "p/hamb.brio" también; "PAN" no tiene "panales".

## 2. Buscar

- [x] 2.1 Mismo producto usa las palabras desplegadas al armar el índice. Tests: escenarios nuevos del spec y los de `test_buscador.py` siguen en verde. Verificar: memoria y tiempo de armado antes y después en `docs/DECISIONES.md`.
- [x] 2.2 dbt: `textos_busqueda` en `mart_mapa_promos` desde `mart_mismo_producto`. Verificar: `dbt build --select mart_mapa_promos` con `--dry-run` y bytes anotados antes de mergear; mismas filas que antes.
- [x] 2.3 `mapa_promos`: vocabulario palabra → posiciones (descripción, textos de otras cadenas, abreviaturas) y `buscar` por palabras con `bisect`. Tests: hamburguesa, lo que dice otra cadena, pan/empanada, tildes; los de `test_mapa_promos.py`, `test_promos_de_un_super.py` y de rubro en verde.
- [x] 2.4 Medir: tiempo de una búsqueda de promos y pico de memoria del índice del mapa, antes y después. Verificar: búsqueda bajo 100 ms en la PC; pico anotado.

## 3. Mostrar

- [x] 3.1 API: `nombre` en promos (vidriera, mapa, categoría, súper, lista, productos) y en Mismo producto, armado con el diccionario. Tests: abreviatura segura, ambigua, sin diccionario, mayúsculas respetadas, mismo nombre dos veces.
- [x] 3.2 Frontend: `nombreLegible` recibe `nombre ?? descripcion` en PromoCard, TarjetaPromoChica, MapaPromos, MismoProductoPage, Tu lista y avisos; el detalle muestra "En SEPA figura como" cuando difieren. Tests de frontend.
- [x] 3.3 Probar en iPhone (WebKit 414x896): nombres más largos sin desborde horizontal en las tarjetas chicas.

## 4. Limpiar

- [x] 4.1 Retirar `/api/promos` de `main.py`, `obtenerPromos` y tipos sin uso de `client.ts`. Test: el endpoint devuelve 404.

## 5. Verificar y desplegar

- [x] 5.1 `/auditar coherencia promos`: el mismo producto se llama igual en todas las pantallas. (29-12: la API sí, 1.976 descripciones y ninguna con dos nombres; "Avisame" y los tickets guardaban la descripción cruda, arreglado)
- [x] 5.2 Anotar en `docs/DECISIONES.md` las mediciones (antes y después de "hamburguesa", "galletitas", "mermelada", "acondicionador", "fideos").
- [x] 5.3 Con OK de Rodrigo: deploy sin tráfico, buscar "hamburguesa" en la revisión nueva, mirar memoria y pasar el tráfico.
