# Design

## Context

- `nutricion-por-peso` (en curso) crea `api/nutricion.py` con `tabla_valida` y los umbrales como constantes, `api/datos/nutricion.json` con las tablas de Open Food Facts (claves `kcal`, `proteinas`, `hidratos`, `azucares`, `grasas`, `saturadas`, `fibra` y `sodio` en mg) y `frontend/src/utils/nutricion.ts`. Este change se implementa después de ese y reusa sus piezas sin reescribirlas.
- Los datos que no salen de SEPA viven como JSON en `api/datos/` y se cargan al arrancar.
- Mis gastos guarda en `localStorage` con lectura y escritura envueltas (`utils/gastos.ts`): en incógnito o con el almacenamiento lleno, la página sigue y avisa.
- Las cuentas (`api/cuenta.py`, `api/almacen.py`) usan Firestore detrás de `CUENTAS_ACTIVAS`, con `AlmacenMemoria` para los tests y `persona_actual` como dependencia de sesión. `borrar_cuenta` borra lo de la cuenta.
- El escáner (`components/Escaner.tsx`) ya lee códigos de barras.

## Goals / Non-Goals

**Goals:**
- Anotar carne y pollo por gramos, crudos o cocidos, con valores de una fuente que se pueda redistribuir.
- Reemplazar el registro a mano y la app paga: alimento, gramos, total del día y meta, gratis y sin cuenta.
- Dejar armada la base para que los usuarios completen las tablas que faltan.

**Non-Goals:**
- Leer la tabla del envase con una foto. Queda para otro change, con el mismo aviso de Gemini que los tickets.
- Recetas, comidas armadas y separar el día en desayuno, almuerzo y cena.
- Recomendar metas o dietas.
- Despensa y reabastecimiento.
- Subir tablas a Open Food Facts.

## Decisions

### Fuente de los cortes: USDA SR Legacy, controlado contra ARGENFOODS
`api/datos/cortes.json` ya está armado: 27 cortes, 11 de pollo y 16 de vaca, todos con crudo y casi todos con cocido. Los valores salen de las páginas públicas de FoodData Central, con el `fdc` de cada uno en el archivo para poder rastrearlo. En la vaca se usó "select, sin grasa de afuera (0")", que es lo más parecido al novillito argentino, más magro que el ganado de corral de EEUU.
- Control contra ARGENFOODS (UNLu), crudo cada 100 g. La proteína coincide dentro de 2 g en todos los cortes. Peceto, bola de lomo, colita y paleta coinciden también en calorías, dentro del 10%. Lomo y nalga del USDA dan 15% a 20% más. El vacío y el bife angosto de la UNLu tienen bastante más grasa, 11 a 12 g contra 6 a 7 g, porque se analizaron con su grasa. Por eso esos dos llevan la nota "sin la grasa de afuera". El asado del USDA (costilla sin hueso) tiene más grasa que el de la UNLu, así que se marca como aproximado.
- **Alternativa descartada:** usar ARGENFOODS directamente. Su licencia autoriza solo usos sin fines comerciales. Se puede pedir permiso a la UNLu más adelante. Si lo dan, se cambia el archivo y nada más.
- **Alternativa descartada:** un corte por cada nombre de carnicería. El usuario elige uno parecido, y los productos propios cubren el resto.
- El script que arma el archivo queda en `orquestacion/scripts/armar_cortes.py`, con los valores leídos y la lista de cortes, para poder rehacerlo o sumar cortes.

### `GET /nutricion/cortes` en `api/nutricion_cortes.py`
Un módulo chico carga `cortes.json` al arrancar, valida cada estado con `nutricion.tabla_valida` y devuelve la lista, la fuente y `nutricion.UMBRALES` (o las constantes, si ese change no las agrupa). No toca `nutricion.py`. Si `nutricion-por-peso` termina con otro nombre de función, solo cambia el import.

### Cálculo en el frontend
`utils/comidas.ts`: `valoresPorGramos(tabla100, gramos)`, `aCada100(tablaPorcion, gramosPorcion)`, `validarTabla(tabla, umbrales)`, que replica la regla con los umbrales que manda la API, y `totalDelDia`. El redondeo y la coma se hacen con los formateadores que ya existen. Cada función tiene un test de tabla con los ejemplos del spec. Que la validación exista en los dos lados es aceptable porque los umbrales vienen de un solo lugar. Un test compara las dos con los mismos casos.

### Almacenamiento local
`utils/comidasGuardadas.ts`, con el mismo patrón que `gastos.ts`. Usa las claves `changuito.comidas.v1` (anotaciones por fecha local `AAAA-MM-DD` armada con `getFullYear`, `getMonth` y `getDate`), `changuito.comidas.metas.v1`, `changuito.comidas.propios.v1` y `changuito.comidas.estado-por-corte.v1`. Cada anotación copia los valores cada 100 g que usó.

### Página `/comidas`
`pages/ComidasPage.tsx`, diferida. Muestra:
- arriba, el día con flechas y una franja de cifras (kcal y proteína grandes, hidratos y grasas chicos) con la frase de meta;
- después, la lista de anotaciones con los gramos editables;
- abajo, el botón "Anotar", que abre el buscador con cortes primero, productos con tabla y propios, y el botón para escanear.

Los productos de SEPA con tabla se buscan con el buscador que ya existe, filtrado por los que tienen tabla en `GET /nutricion/producto/{id}`.

### Tablas compartidas (segunda etapa)
- Interruptor `TABLAS_DE_USUARIOS_ACTIVAS`, separado de `CUENTAS_ACTIVAS`: se pueden tener cuentas sin tablas compartidas.
- `api/tablas_usuarios.py` sobre `almacen.py`, en la colección `tablas_usuarios/{codigo}/cargas/{uid}`, con un documento por cuenta y código. Así el reemplazo es natural y no hay índices compuestos.
- `POST /tablas-de-usuarios` (con sesión) valida con `nutricion.tabla_valida` y lleva el tope de 50 por día en el documento de la cuenta. `GET /tablas-de-usuarios/{codigo}` (sin sesión) devuelve primero la de Open Food Facts si existe. Si no, lee las cargas del código, arma los grupos de coincidencia y devuelve la del grupo más grande, con su tamaño. La lectura se guarda en memoria unos minutos por código.
- `borrar_cuenta` suma el borrado de las cargas de esa cuenta, con un índice `cuentas/{uid}.tablas` con la lista de códigos.

## Risks / Trade-offs

- **Los valores de referencia no son la pieza real**: la grasa varía con el corte y la carnicería. Se dice en la página y en la nota de cada corte. El usuario puede crear un producto propio con su valor.
- **Crudo contra cocido confunde**: la carne cocida pesa un 25% a 30% menos. Se obliga a elegir la primera vez y se recuerda. No se convierte solo, porque depende de la cocción.
- **Vandalismo en las tablas compartidas** → para compartir hace falta cuenta, hay validación de coherencia, un tope diario y consenso, y Open Food Facts gana siempre. Si aun así hay abuso, el interruptor apaga todo sin tocar el resto.
- **Contenido aportado en un repo público** → las tablas compartidas viven en Firestore, no en el repo. Si más adelante se publican o se suben a Open Food Facts, va a hacer falta aviso y licencia explícita al compartir.
- **Dependencia de `nutricion-por-peso`** → si ese change cambia nombres, se adapta el import. Si no se despliega, Mis comidas anda igual con cortes y productos propios.
- **Memoria de la API**: `cortes.json` pesa unos 15 KB.
