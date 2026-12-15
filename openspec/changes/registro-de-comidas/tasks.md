## 1. Base de cortes

- [x] 1.1 Armar `api/datos/cortes.json` con 27 cortes de pollo y vaca del USDA SR Legacy, con las claves de `nutricion.json` más `hierro` y el `fdc` de cada valor. Todos pasan `nutricion.tabla_valida`
- [x] 1.2 Dejar `orquestacion/scripts/armar_cortes.py` autocontenido, para regenerar el archivo
- [x] 1.3 Anotar en `docs/DECISIONES.md` la fuente, la licencia, el control contra ARGENFOODS (proteína dentro de 2 g; vacío y bife angosto con más grasa en la UNLu) y por qué no se usa ARGENFOODS
- [x] 1.4 `api/nutricion_cortes.py`: cargar, validar y descartar lo que no cierra; `GET /api/nutricion/cortes` con fuente, fecha y umbrales. Tests: el ejemplo de la suprema, un corte inválido descartado y que no se consulta BigQuery

## 2. Cálculo y almacenamiento en el frontend

- [x] 2.1 `utils/comidas.ts`: `valoresPorGramos`, `aCada100`, `validarTabla` con umbrales recibidos y `totalDelDia`, con tests de tabla de los ejemplos del spec (suprema de 150 g, barra por porción, tabla que no cierra, gramos fuera de rango)
- [x] 2.2 Test que corra los mismos casos de validación en `utils/comidas.ts` y en `api/nutricion.py`, para que no se separen
- [x] 2.3 `utils/comidasGuardadas.ts` con el patrón de `gastos.ts`: anotaciones por fecha local, metas, productos propios y estado por corte, con tests de incógnito y del día local a las 23:30

## 3. Página Mis comidas

- [x] 3.1 `pages/ComidasPage.tsx`, diferida en `diferidas.tsx`, con la ruta `/comidas`: el día con flechas, la franja de cifras, la frase de meta y la lista con gramos editables
- [x] 3.2 Buscador para anotar: cortes con crudo o cocido (recordado y con nota), productos de SEPA con tabla, productos propios y el escáner
- [x] 3.3 Formulario de producto propio: cada 100 g o por porción, campos obligatorios y opcionales, y el motivo si no cierra
- [x] 3.4 Metas opcionales y "Borrar todo lo de Mis comidas"
- [x] 3.5 Fuentes a la vista en la página y en Cómo se calcula
- [x] 3.6 "Mis comidas" en el menú Más después de "Nutrición" (`components/Layout.tsx`), con el test de navegación
- [x] 3.7 Tests de la página: primera visita, anotar una suprema, editar gramos, meta de proteína y escanear un producto sin tabla
- [x] 3.8 Probar a 375 y 414 px, y en WebKit 414x896

## 4. Tablas compartidas (segunda etapa, con interruptor apagado)

- [x] 4.1 `api/tablas_usuarios.py` sobre `almacen.py`: compartir con sesión, validar, tope de 50 por día, una carga por cuenta y código, y rechazo de códigos internos
- [x] 4.2 Consenso: agrupar las cargas que coinciden y devolver el grupo más grande con su tamaño, o "sin confirmar". Si hay tabla de Open Food Facts, gana esa
- [x] 4.3 Borrar las cargas al borrar la cuenta
- [x] 4.4 Interruptor `TABLAS_DE_USUARIOS_ACTIVAS`, que apagado responde 404 y oculta el botón. Tests con `AlmacenMemoria`
- [x] 4.5 Botón "Compartir la tabla" en el producto propio, con el aviso de la primera vez y el pedido de sesión
- [x] 4.6 Mostrar "cargada por usuarios, coinciden N personas" o "sin confirmar" al anotar un producto que solo tiene tabla de usuarios

## 5. Cierre

- [x] 5.1 `openspec validate registro-de-comidas`, tests de API y frontend, build
- [ ] 5.2 Commit, deploy y archivado solo con el OK de Rodrigo
