# Tasks

## 1. Medir el arranque (línea de base)

- [x] 1.1 Agregar en `api/main.py` el helper `etapa(nombre)` del design (D1) y envolver: el import del módulo, `_ciclo_de_vida`, cada `leer_tabla` (tabla, filas, segundos) y cada `armar_indice`. Verificar: `uvicorn main:app` en local imprime una línea `arranque etapa=...` por etapa.
- [x] 1.2 Correr `python -X importtime -c "import main" 2> importtime.txt` desde `api/` y anotar los 10 imports más caros. Verificar: tabla con módulo y ms en `docs/DECISIONES.md` (sección nueva "Arranque en frío").
- [x] 1.3 Sumar a `frontend/scripts/medir_portada.mjs` un modo `--frio` que haga una sola visita a 375 px, liste cada pedido `/api/*` con inicio y duración, el tiempo del HTML y de las promos del día, y falle si superan 5 s / 10 s. Verificar: correrlo en local contra `uvicorn` recién arrancado.
- [x] 1.4 Anotar qué pedidos de la portada en frío hacen `cliente_bq.query` (consumen cuota) y cuáles solo `leer_tabla`. Verificar: lista en `docs/DECISIONES.md`.
- [x] 1.5 Pedir OK a Rodrigo y desplegar solo la instrumentación (comando de `DEPLOY.md`, `--source`, sin cambiar `--set-env-vars`). Correr `node scripts/medir_portada.mjs --frio` apenas termine y leer las líneas `arranque` con `gcloud logging read`. Verificar: tabla de línea de base (etapas + pedidos) en `docs/DECISIONES.md`, incluyendo si el precalentado avanza lento entre pedidos (hipótesis de CPU recortada).
- [x] 1.6 Si el piso de la plataforma (tiempo hasta la primera línea de log) ya supera los umbrales de 5 s / 10 s, frenar y revisar los umbrales con Rodrigo antes del grupo 2.

## 2. Arranque más liviano

- [x] 2.1 Diferir los imports que la tarea 1.2 marcó como caros (> ~0,2 s) y que la portada no usa (D2: `google.genai` y sus `errors`, `tickets`, `fotos`, etc.). Verificar: `python -X importtime` muestra la baja y `pytest` en `api/` pasa completo.
- [x] 2.2 Revisar que nada del import de `main` toque la red (clientes, credenciales, lecturas). Verificar: importar `main` sin red no espera timeouts.

## 3. Carga ordenada en el arranque

- [x] 3.1 Reemplazar el hilo de `_precalentar_vidriera` del ciclo de vida por un precalentado en un solo hilo que cargue en orden: índice del mapa → zonas armadas → vidriera nacional → los índices que la tarea 1.5 mostró que pide la portada en frío (D3). Reusar los candados existentes para que un pedido que llega antes espere solo su índice. Verificar: test en `api/` que simula pedidos concurrentes y confirma que cada `leer_tabla` corre una sola vez.
- [x] 3.2 Medir el pico de memoria con todo precargado (local, `tracemalloc` o RSS del proceso). Verificar: queda por debajo de ~800 MiB; si no, sacar de la cola el índice más pesado y anotarlo.
- [x] 3.3 Confirmar que el HTML y los estáticos responden mientras carga (spec: < 500 ms en el servidor). Verificar: pedir `/` en local apenas arranca uvicorn y medir.

## 4. Portada sin cascada

- [x] 4.1 En el frontend, pedir la vidriera sin zona en paralelo con `/api/zonas` cuando no hay zona guardada, y con las coordenadas guardadas cuando la hay (D4). Mantener la espera solo para lo que necesita el nombre del lugar. Verificar: test de frontend del orden de pedidos y, en `medir_portada.mjs --frio`, que la vidriera arranca antes de que termine `/api/zonas`.
- [x] 4.2 Probar la portada a 375x812 con y sin zona, en Chromium y WebKit 414x896: sin desplazamiento horizontal y "Las promos del día" visible como pide la spec `portada`.

## 5. Desplegar y medir de nuevo

- [x] 5.1 Correr `pytest` en `api/` y los tests del frontend. Verificar: todo verde.
- [x] 5.2 Pedir OK a Rodrigo y desplegar. Correr `medir_portada.mjs --frio` sobre la revisión nueva sin visitas y después la medición normal en caliente. Verificar: tabla antes/después en `docs/DECISIONES.md`; caliente sigue < 2,5 s.
- [x] 5.3 Revisar el uso de memoria de la revisión con tráfico (Cloud Run → Métricas → Memory utilization). Verificar: anotado en `docs/DECISIONES.md`.

## 6. Impulso de CPU (solo si hace falta y con OK)

- [ ] 6.1 (No aplica: el servicio ya tiene `startup-cpu-boost`, ver docs/DECISIONES.md.) Si después del grupo 5 la primera visita sigue sobre los umbrales: desplegar una revisión sin tráfico con `--cpu-boost` (`--no-traffic --tag frio`), medir `--frio` contra su URL etiquetada y estimar el costo con el tráfico actual. Verificar: números en `docs/DECISIONES.md` y pregunta a Rodrigo con el costo; no pasar tráfico sin su OK.

## Workflow follow-up

- Actualizar `DEPLOY.md`: correr `medir_portada.mjs --frio` después de cada deploy.
- Actualizar la memoria `portada-rapida` y `deploy-pendiente` con la revisión final.
- Archivar el change con `openspec-archive-change`.
