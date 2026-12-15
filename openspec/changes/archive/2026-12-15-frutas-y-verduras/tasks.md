## 1. Base de frutas y verduras

- [x] 1.1 Armar `api/datos/frutas_y_verduras.json` (48 alimentos, USDA SR Legacy, hidratos disponibles, unidades y desperdicio de SR28) con `orquestacion/scripts/armar_frutas_y_verduras.py`
- [x] 1.2 Contar la fibra en `nutricion.tabla_valida` (2 kcal/g), con test de las arvejas y de un salvado de Open Food Facts
- [x] 1.3 `api/nutricion_frescos.py` y `GET /api/nutricion/frutas-y-verduras`, con tests: la banana, la papa con cocido, un valor inválido descartado y sin BigQuery
- [x] 1.4 Anotar en `docs/DECISIONES.md` la fuente, los hidratos disponibles, el control contra la UNLu, la fibra y por qué no hay precios

## 2. Mis comidas

- [x] 2.1 Sumar las frutas y verduras al buscador de Mis comidas, con búsqueda sin tildes
- [x] 2.2 Elegir unidad y cantidad (de ½ a 20, en pasos de ½), con los gramos a la vista y el nombre de la unidad en la anotación. Tests: dos bananas y media palta

## 3. Cuánto hay que comprar

- [x] 3.1 Cargar `desperdicio` en la base desde `FOOD_DES.Refuse` de SR28 (48 de 48)
- [x] 3.2 Cuenta del peso con desperdicio (`utils/frescos.ts`), con test de la banana mediana (118 g ÷ 0,64, unos 184 g) y del alimento sin desperdicio

## 4. Página Frutas y verduras

- [x] 4.1 `pages/FrutasYVerdurasPage.tsx`, diferida, con la ruta `/frutas-y-verduras`: pestañas, filas con las kcal de una unidad y detalle con valores, unidades, peso con desperdicio y "Anotar en Mis comidas"
- [x] 4.2 Nombrar la fuente en la página y en Cómo se calcula, sin precios
- [x] 4.3 "Frutas y verduras" en el menú Más, después de "Mis comidas", con el test de navegación
- [x] 4.4 Probar a 375 y 414 px, y en WebKit 414x896

## 5. Cierre

- [x] 5.1 `openspec validate frutas-y-verduras`, tests de API y frontend, build
- [x] 5.2 Commit, deploy y archivado solo con el OK de Rodrigo
