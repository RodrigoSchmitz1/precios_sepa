# Tasks

## 1. Grupos y clasificador

- [x] 1.1 Crear `api/datos/grupos.json` con Perro, Pañales, Cerveza y Vino (categorías y exclusiones del spec). Verificar con un test en `api/test_grupos.py` que el archivo valida: ids únicos, al menos una categoría por grupo, categorías que existen en la taxonomía y ningún grupo de salud ni de dieta.
- [x] 1.2 Crear `api/grupos.py` con `cargar_grupos`, `grupos_por_producto` (guardado por `id(indice)`) y `grupos_de`. Verificar con tests: "Alimento para gatos", "Fernet", un pañal, una cerveza y un producto sin grupo.
- [x] 1.3 Revisar con el índice real en local (lectura con la Storage Read API, sin consultas) cuántos productos tiene cada grupo y una muestra de 30 por grupo. Ajustar exclusiones y sumar los falsos positivos encontrados como casos en `test_grupos.py`. Anotar en `docs/DECISIONES.md` la cantidad por grupo y por qué no hay grupos de salud ni de dieta.

## 2. Cotización

- [x] 2.1 `cotizar_lista` suma `grupos` a cada producto de la respuesta. Verificar con tests de `cotizar_lista` y del endpoint "Cotizar unos pañales" y "Producto sin grupo", y que el resto de la respuesta no cambia.
- [x] 2.2 Verificar con un test que la clasificación no usa el cliente de consultas de BigQuery (mock que falla si se usa).
- [x] 2.3 Sumar `grupos: string[]` al tipo de producto de `ResultadoLista` en `frontend/src/api/client.ts` (opcional, para tolerar la API vieja).

## 3. Tu mes

- [x] 3.1 `loQueComprasSeguido` en `utils/tuMes.ts`, con las constantes de umbral junto a las de las frases. Verificar con tests en `tuMes.test.ts` los tres escenarios del delta de tu-mes, el gasto de ejemplo que no cuenta y el tope de 3 grupos.
- [x] 3.2 En `TuMesPage.tsx`, armar `gruposPorProducto` con la cotización que ya se pide (sumando los productos del mes anterior si hacen falta, dentro de `MAXIMO_PRODUCTOS`) y mostrar el bloque después de las frases del mes, con los componentes de `paneles/`. Verificar con tests de página "Pañales más baratos en otra cadena" y "Sin tickets".

## 4. Revisión y entrega

- [x] 4.1 Recorrer `/mes` en Playwright WebKit a 375 y 414 px, con gastos de prueba con pañales y cerveza, con y sin zona: sin desborde, pesos con formato es-AR. Guardar capturas en el scratchpad para Rodrigo.
- [x] 4.2 Correr los tests de la API y del frontend completos y el build. Listar los archivos de este change para el commit, separados de cualquier otro cambio sin commit en el árbol.

## Workflow follow-up

- Deploy con OK de Rodrigo (API y frontend juntos).
- Archivar el change.
- Más adelante, un change propio para la página de grupo con el beneficio de una marca y su consentimiento.
