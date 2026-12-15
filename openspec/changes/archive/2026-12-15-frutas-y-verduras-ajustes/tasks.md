## 1. La fibra como rango

- [x] 1.1 `nutricion.tabla_valida`: kcal entre la cuenta sin fibra y con fibra, o dentro de la tolerancia del extremo más cercano
- [x] 1.2 `validarTabla` en `utils/comidas.ts` con la misma regla
- [x] 1.3 `fixtures/validacion_tablas.json`: sumar el salvado del USDA (216 kcal) y la tabla con la fibra dentro de los hidratos (160 kcal, 40 g de hidratos y 40 g de fibra); sacar el salvado inventado de 256 kcal
- [x] 1.4 Test que recorra `nutricion.json` y verifique que ninguna tabla que pasaba sin fibra deja de pasar (se saltea sin el archivo)
- [x] 1.5 Actualizar el párrafo de la fibra en `docs/DECISIONES.md` y en Cómo se calcula

## 2. Quitar los precios de los catálogos

- [x] 2.1 Borrar `api/precios_frescos.py` y `api/test_precios_frescos.py`, y sacar el import y el router de `main.py`. Test de que `/frutas-y-verduras/precios` da 404
- [x] 2.2 Borrar `orquestacion/scripts/buscar_skus_frescos.py` y `api/datos/skus_frescos.json`
- [x] 2.3 Frontend: sacar `PreciosFrescosRespuesta` y los tipos de precio de `types`, la llamada de `client.ts`, y `haceCuanto`, `rango`, `masBarata` y `fraseDeLaMasBarata` de `utils/frescos.ts` con sus tests
- [x] 2.4 `FrutasYVerdurasPage`: sin precios ni avisos de tienda online; frase de arriba con la fruta o verdura con más fibra cada 100 g crudos; tests actualizados
- [x] 2.5 Cómo se calcula: cambiar el párrafo de la tienda online por uno que diga por qué no hay precios de frutas y verduras
- [x] 2.6 `docs/DECISIONES.md`: lo que dicen los términos de las cadenas, la decisión del 15-12 de quitar los precios y que las fotos quedan como están por decisión aparte
- [x] 2.7 `grep` de `precios_frescos`, `PRECIOS_FRESCOS`, `skus_frescos` y `frutas-y-verduras/precios` fuera de `openspec/`: sin resultados

## 3. El desperdicio a la vista

- [x] 3.1 El detalle muestra "Se tira el N%: <qué>", con test de la banana

## 4. Cierre

- [x] 4.1 Tests de API y frontend, eslint, tsc y build; probar la página a 375 y 414 px
- [x] 4.2 `openspec validate frutas-y-verduras-ajustes`
- [ ] 4.3 Con el OK de Rodrigo: commit, deploy (sacando `PRECIOS_FRESCOS_ACTIVOS` del servicio si está) y archivar `frutas-y-verduras` antes que este
