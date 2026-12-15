# Tasks

## 1. Datos

- [x] 1.1 `orquestacion/scripts/bajar_nutricion.py`: bajar la exportación CSV de Open Food Facts, quedarse con Argentina y escribir `api/datos/nutricion.json` con fecha, fuente, licencia y los 8 nutrientes cada 100 g o 100 ml por código sin ceros a la izquierda; con un código repetido gana el de `last_modified_t` más reciente. Test `test_bajar_nutricion.py` con una exportación simulada: armado del archivo, repetidos, descarga cortada y columnas que cambian
- [ ] 1.2 Correr el script y commitear el archivo. Verificar que tenga del orden de 8 mil productos y pese menos de 3 MB, y anotar cantidad y peso en `docs/DECISIONES.md`

## 2. API

- [x] 2.1 `api/nutricion.py`: carga del JSON, validación con las reglas del spec (umbrales como constantes) y cruce con el índice de Mismo producto por código sin ceros. Tests en `api/test_nutricion.py`: leche que pasa, tabla que no cierra (50 kcal contra 410), nutriente de 120 g, código con y sin cero adelante, producto que no está en SEPA
- [x] 2.2 Precio por nutriente: precio base con la regla de la cadena más barata creíble (sin mayoristas ni farmacias, con o sin cadenas de zona), con `g` y `cc`, y sin precio para `unidad` ni nutriente en cero. Tests: atún de 170 g da $ 412 cada 10 g, producto por unidad, zona sin cadenas con precio
- [x] 2.3 Ranking: filtro por nutriente y categoría, mínimos de 5 g de proteína y 3 g de fibra cada 100 g, hasta 20 filas ordenadas por el valor sin redondear, la cantidad comparada, la fecha y los umbrales. Tests de orden, filtro, mínimos y empate
- [x] 2.4 Alternativas: misma categoría y unidad, precio por kilo o litro menor o igual con las mismas cadenas, "más proteína" (≥ 25% y ≥ 2 g) y "menos azúcar" (≥ 25% y ≥ 3 g), la de mayor ganancia y, a igualdad, la más barata. Tests: el yogur de 3 g contra el de 6 g, sin candidatos, empate
- [x] 2.5 `api/main.py`: `GET /nutricion/ranking` y `GET /nutricion/producto/{id_producto}`, con la carga junto al índice de Mismo producto y sin ninguna consulta a BigQuery. Tests de endpoint: nutriente inválido da 422, producto sin tabla da `tabla: null`, cadenas desconocidas dan una lista vacía con su motivo
- [x] 2.6 `docs/DECISIONES.md`: fuente y licencia, validación, cruce por código, precio base y medición de cobertura del 14-12

## 3. Frontend

- [x] 3.1 `types` y `api/client.ts`: las dos llamadas con las cadenas de la zona compartida
- [x] 3.2 `utils/nutricion.ts`: formato es-AR de los valores y de "$ X cada 10 g", y las frases de comparación ("el doble", "la mitad", "un 40% más"). Test de tabla con los casos de borde
- [x] 3.3 `pages/NutricionPage.tsx`, diferida, con ruta `/nutricion`: selector de nutriente, filtro de categoría, titular en una frase, filas con "Sumar" y "✓ En la lista", cuántos productos se compararon y la fuente con su fecha; sin zona dice "en todo el país". Tests con la API simulada
- [x] 3.4 Menú Más en `components/Layout.tsx`: "Nutrición" después de Buscar, con "Más" marcado en `/nutricion`. Actualizar los tests del menú y verificar con el build que la página queda en su propio chunk
- [x] 3.5 `components/NutricionDelProducto.tsx` en el detalle de `MismoProductoPage.tsx`: tabla, precio de 10 g de proteína, hasta dos alternativas que abren el producto, "Todavía no tenemos su tabla nutricional" y la fuente; si la llamada falla, el detalle se ve igual. Tests de los tres estados
- [x] 3.6 Cómo se calcula: un párrafo sobre la fuente, la validación y el precio por nutriente

## 4. Verificación

- [x] 4.1 `npx vitest run`, `npx eslint src`, `npx tsc -b --noEmit` y `npm run build` en `frontend/`, y `venv\Scripts\python.exe -m unittest discover -p "test_*.py"` en `api/`, todo en verde
- [x] 4.2 Probar a 375 y 414 px con el WebKit de Playwright: la sección y el bloque del detalle sin desplazamiento horizontal (midiendo elementos), con controles de al menos 24 px y la llegada desde el escáner
- [x] 4.3 Revisar con datos reales los 20 primeros de proteína, calorías y fibra en una zona de CABA y en Tandil. Si aparece un caso absurdo, ajustar umbrales o validación y anotarlo en `docs/DECISIONES.md`

## Workflow follow-up

- Commit, push, deploy y archivo solo con el OK de Rodrigo. Después del deploy, mirar el Memory limit de Cloud Run con tráfico.
