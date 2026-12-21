# Traspaso: lista de prioridades de la app Changuito (08-12-2026)

Este documento es para seguir en un chat nuevo. Se entiende solo: no hace falta abrir el informe de investigaciones, la memoria ni otras sesiones.

## 1. El proyecto en dos párrafos

Changuito es una app gratis de precios de supermercados de la Argentina, con datos oficiales de SEPA (todas las cadenas, todo el país). Tiene buscador de productos, Mi compra (una lista que dice en qué súper de tu zona sale menos), Mis gastos (tickets por foto o a mano, rubros que no son del súper, hogar compartido con cuentas), Tarjeta de crédito y promos bancarias. El pipeline es dbt sobre BigQuery, la API es FastAPI y el frontend React (Vite y Tailwind). Las dos partes se sirven juntas en Cloud Run.

- Repo: `C:\Users\rschmitz\Desktop\precios_sepa`, rama `main`. Es público y forma parte del portfolio.
- Frontend: `frontend/`. API: `api/`.
- El 06-12 Rodrigo decidió poner todo en la app. Lo crítico es sumar usuarios sin presupuesto. No va cashback propio ni "misiones" de góndola. Según la investigación de usuarios, retiene lo que se hace con otra persona, gratis, sin límites y con datos completos.

## 2. Reglas que no se negocian (`openspec/config.yaml`)

- **Costo cero en BigQuery.** Nada que haga un visitante puede disparar una consulta. La API lee los marts con la Storage Read API y busca en memoria.
- **Celular primero.** Cada pantalla se piensa a 375-414 px, sin desplazamiento horizontal, con campos de 16 px y botones de al menos 24 px.
- **Formato es-AR**: `$ 1.234` y coma decimal. Nunca `new Date("AAAA-MM-DD")`: las fechas se manejan como texto o con `Date.UTC` a partir de los números.
- **Honestidad del dato.** El precio de un producto es por cadena para todo el país, no por sucursal; las promos sí son por sucursal. Ninguna pantalla sugiere una precisión que el dato no tiene.
- **Cada regla de negocio vive en un solo lugar.** Si el frontend y la API repiten un número, un test los compara.
- **Las decisiones van a `docs/DECISIONES.md`**, una sección por change, antes de `## Tests`.
- El texto para el usuario va en español rioplatense y simple. Rodrigo prefiere frase más dato, sin párrafos largos.

## 3. Cómo se trabaja

- **OpenSpec a mano** (no hay CLI). Cada cambio vive en `openspec/changes/<nombre>/` con `.openspec.yaml` (`schema: spec-driven`, `created:`), `proposal.md`, `design.md`, `tasks.md` y `specs/<capacidad>/spec.md`. El spec es un delta: `## ADDED Requirements` / `## MODIFIED Requirements`, con `### Requirement:`, SHALL y `#### Scenario:`. Las specs principales están en `openspec/specs/`.
- **Ciclo:** proponer, mostrarle el resumen a Rodrigo, esperar su OK, implementar con tests, lint y build en verde, y probar a 414 px.
- **Commitear, pushear, desplegar y archivar, solo cuando Rodrigo lo pida.** Push con `git push` a secas (nunca un token en la URL).
- **Tests del frontend**, en `frontend/`: `npx vitest run`, `npx eslint src`, `npx tsc -b --noEmit` y `npm run build`.
- **Tests de la API**, en `api/`: `venv\Scripts\python.exe -m unittest discover -p "test_*.py"`. El venv ya existe en `api/venv`.
- **Deploy** (solo con OK): `gcloud run deploy precios-sepa-api --source . --region us-central1`, **sin `--set-env-vars`**, para no pisar `CUENTAS_*`. El último deploy fue el 07-12, revisión 00077, commit 8426740.
- **Probar como iPhone:** Playwright WebKit a 414x896 (`is_mobile`, `has_touch`). Hay un venv con Playwright en `C:\Users\rschmitz\AppData\Local\Temp\claude\s\586143652065\scratchpad\venv`. Como `html` y `body` tienen `overflow-x: clip`, `scrollWidth` no delata un desborde: hay que medir los elementos.
  - El dev server (`npm run dev`, puerto 5173) llama a la API que diga `VITE_API_URL` en los `.env` de `frontend/`, que puede ser la de producción. Para simular la API, interceptá con un predicado (`"/api/" in url and "localhost:5173" not in url`). `**/api/**` también agarra `src/api/client.ts` y rompe la página.
  - Los datos de prueba van con `page.add_init_script(...)` antes de cargar: la página guarda su lista al salir y pisa lo que se escriba después.
- **Detalle de tests:** `frontend/src/pages/GastosPage.test.tsx` reemplaza `HTMLInputElement.prototype.click` y nunca lo restaura. En los tests nuevos, las casillas se tocan con `dispatchEvent(new MouseEvent("click", { bubbles: true }))`.
- **Hay otras sesiones** que también trabajan en este checkout. Commiteá solo tus archivos. `.claude/launch.json`, `docs/consejo-de-negocio/`, `docs/maquetas/` y `openspec/changes/ejemplo-a-la-vista/` no son de esta tarea.

## 4. Estado al 08-12

### Hecho y en producción
- `tope-restante-y-reintegro-esperado` (tope que queda en cada promo y reintegros esperados): archivado y desplegado (revisión 00077).

### Hecho, commiteado y pusheado en `main` (commit 2058b4f, sin deploy, sin archivar)
Los dos están implementados y verificados: vitest 741/741, API 505 OK, eslint, tsc y build limpios, WebKit 414 sin desbordes. Falta el OK de Rodrigo para desplegar y archivar.

**1. `carga-rapida-en-gastos`** (`openspec/changes/carga-rapida-en-gastos/`, 15/15 tareas)
- "Anotar un gasto" empieza por "¿Dónde o en qué?". La memoria del rubro sale de los gastos guardados (`utils/memoriaDeGastos.ts`): "edenor" pone Servicios y muestra el último monto como guía.
- Repetir: hasta 3 botones con lo último anotado a mano, y "Repetir hoy" en cada gasto a mano. Completa el formulario, no guarda.
- Gastos fijos (`utils/gastosFijos.ts`, `components/gastos/TusGastosFijos.tsx`):
  - plantilla en `changuito.gastos.fijos.v1`, con un tope de 30;
  - el gasto de cada mes tiene id determinista `fijo-<id>-AAAA-MM`, así dos teléfonos no duplican;
  - `saltear[]` guarda los meses borrados para que no vuelvan;
  - al volver se anotan como mucho los últimos 12 meses;
  - "Usar este monto de acá en adelante" al editar un gasto fijo;
  - solo para rubros que no son del súper.
- Hogar: registro `fijos` sincronizado como `rubros`. En la API, `api/espacio.py` (`_fijos_validos`) y sus tests en `api/test_cuentas.py`; en el teléfono, `utils/sincronizar.ts`.
- "Borrar todos" sin hogar borra también los fijos. En un hogar solo saltea los meses borrados.

**2. `resultado-para-compartir`** (`openspec/changes/resultado-para-compartir/`, 8/8 tareas)
- `textoDelResultado` (`utils/compartir.ts`) reemplaza a `textoDeLista`. Con zona y cadenas de la zona con la lista completa, arma un mensaje como este:
  ```
  🛒 Mi compra de 12 productos en Palermo, CABA:
  • Carrefour $ 45.300 (la más barata)
  • Día $ 47.900 (+$ 2.600)
  • Coto $ 49.100 (+$ 3.800)
  Precios oficiales (SEPA) del domingo 6 de diciembre.
  ```
  Después van hasta 10 productos, "y N más" si hay más, y el link que rearma la lista.
- Totales de góndola, sin promos: la promo bancaria depende de las tarjetas de quien comparte.
- Sin zona no nombra cadenas ni precios.
- Botón "📲 Mandar el resultado" en la tarjeta de la cifra de `components/TuLista.tsx`. `BotonCompartir` acepta `clase` y `claseAviso`.

**Para una rama nueva:** `origin/main` ya tiene 2058b4f.

### Pendiente, en este orden (un change OpenSpec por vez)

**3. Lista compartida en vivo, con aviso al otro** ("compró la leche").
- Hoy la lista solo se comparte por link y se suma (`components/ListaRecibida.tsx`, `utils/lista.ts`, clave `changuito.lista.v1`).
- Puede apoyarse en las cuentas y el hogar de los gastos compartidos:
  - Firebase Auth (Google/Apple) y Firestore, `api/espacio.py`;
  - cada espacio tiene registros con versión, y el teléfono sube pendientes y trae cambios (`utils/sincronizar.ts`, `contexto/useSincronizar.ts`);
  - hoy los tipos son `gasto`, `pago_entre_miembros`, `rubros` y `fijos`.
- Las cuentas están en "modo prueba": solo los uids de `CUENTAS_UIDS_PERMITIDOS`.
- El aviso "en vivo" sin costo es lo difícil. Firestore tiene escuchas en tiempo real, pero hoy el teléfono habla con Firestore a través de la API, así que hay que evaluar el costo y los topes. Las notificaciones push se tratan en el punto 5.
- Hay que respetar los topes de escrituras y lecturas por día de `api/cuenta.py` (`TOPES`).

**4. Pulido del comparador.** Mostrar la fecha del dato, qué cadenas de tu ciudad están, y un botón "este precio está mal".
- La API ya devuelve `fecha_datos` en la cotización.
- La zona tiene `cadenas`: las que tienen sucursal a menos de 3 km del centro.
- "Este precio está mal" no puede consultar BigQuery. Podría guardarse como señal: existe `api/senales.py`, desplegado APAGADO (`SENALES_ACTIVAS`), a la espera del texto de privacidad y la AAIP.

**5. Alerta "bajó lo que comprás".** Solo si se puede sin costo, con notificaciones push. Si no se puede, decir por qué y dejarla.
- Web Push necesita un service worker, claves VAPID y un servidor que mande. En iPhone solo funciona con la app instalada en la pantalla de inicio (iOS 16.4 o más).
- Hay que ver si se puede sin un proceso pago que corra todos los días. La corrida del pipeline (GitHub Actions) ya existe.

## 5. Recordatorios para Rodrigo

- El gasto especial (`ESPECIALES_ACTIVOS`) sigue APAGADO hasta que Rodrigo lo sume al registro de la AAIP. No hay que prenderlo.
- Las señales anónimas (`SENALES_ACTIVAS`) están igual: apagadas hasta revisar el texto y la AAIP.
- De `dictar-la-lista` (revisión 00076) falta probar la voz en un teléfono real y archivar.
