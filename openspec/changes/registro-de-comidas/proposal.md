# Proposal

## Why

Los usuarios que cuidan lo que comen anotan cada comida en apps que cobran por agregar o escanear un producto y cargar su tabla. La carne y el pollo, que en la Argentina son la mayor parte de la proteína, no tienen código ni tabla en el súper, y ninguna app de precios los cubre. Changuito puede ofrecer gratis lo que esas apps cobran: elegir el corte, poner los gramos y ver calorías y proteínas. Además, cada tabla que cargue un usuario mejora la base para todos los demás.

## What Changes

- **Base de cortes frescos**: `api/datos/cortes.json` con 27 cortes de pollo y vaca, cada uno crudo y cocido. Usa nombres argentinos y valores cada 100 g del USDA FoodData Central SR Legacy, que es de dominio público. Las claves son las mismas de `nutricion.json` y cada corte pasa la misma validación de la API. Los valores se controlaron contra ARGENFOODS de la UNLu. Esa tabla no se copia porque su licencia no permite uso comercial.
- **Mis comidas**: una sección nueva para anotar lo que comiste. Se elige un corte (crudo o cocido), un producto de SEPA con tabla o un producto propio, se ponen los gramos y se ven los valores. El día suma calorías, proteínas, hidratos y grasas, y se puede comparar con una meta que pone el propio usuario. Todo queda guardado en el teléfono, como Mis gastos.
- **Productos propios**: si un producto no tiene tabla, el usuario la copia del envase, cada 100 g o por porción, con la misma validación de coherencia que las tablas de Open Food Facts. Es gratis.
- **Tablas compartidas** (segunda etapa, con interruptor apagado): con cuenta, el usuario puede compartir la tabla de un producto con código de barras. Los demás la ven marcada como "cargada por usuarios" y con cuántas personas coincidieron. Una tabla de Open Food Facts siempre gana sobre una cargada por usuarios.
- "Mis comidas" en el menú Más, después de "Nutrición".

## Capabilities

### New Capabilities
- `registro-de-comidas`: anotar lo que se comió con gramos, la base de cortes frescos, los productos propios, los totales del día y la meta.
- `tablas-de-usuarios`: compartir tablas nutricionales cargadas por usuarios, cómo se validan, el consenso y la prioridad frente a Open Food Facts.

### Modified Capabilities
- `navegacion`: entrada "Mis comidas" en el menú Más.

## Impact

- Depende de `nutricion-por-peso`, que está en curso en otra sesión. Reusa `api/nutricion.py` (`tabla_valida`, umbrales) y `frontend/src/utils/nutricion.ts`. Este change no edita lo que ese change crea: solo lo importa.
- API: `GET /nutricion/cortes`. En la segunda etapa, `POST /tablas-de-usuarios` y `GET /tablas-de-usuarios/{codigo}` sobre Firestore, detrás de su interruptor. Usa las cuentas de `gastos-compartidos`.
- Frontend: página diferida `/comidas`, almacenamiento local propio y entrada en el menú Más.
- Costo cero en BigQuery: los cortes se cargan en memoria y el registro vive en el teléfono. Las tablas compartidas van a Firestore, no a BigQuery.
- Licencias: el USDA es de dominio público y se cita igual. ARGENFOODS solo se usa para controlar. Las tablas de usuarios son contenido aportado y se avisa al compartirlas.
- Fuera de alcance: leer la tabla del envase por foto, recetas, micronutrientes además del hierro y el sodio, recomendaciones de dieta, reabastecimiento y subir tablas a Open Food Facts.
