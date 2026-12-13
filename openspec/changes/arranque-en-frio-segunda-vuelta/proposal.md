# Proposal

## Why

Después de `arranque-en-frio-rapido`, la primera visita a una instancia nueva
sigue sobre los umbrales: medido en producción el 13-12 (revisión 00084), el
HTML tardó 8,3 s (umbral 5 s) y las promos del día 14,8 s (umbral 10 s). De esos
tiempos, importar el código fue 4,2 s (varía entre 1,5 y 6 s según el arranque)
y la página no sale hasta que termina.

## What Changes

- **La página sale antes de importar las bibliotecas pesadas**: el proceso abre
  el puerto y sirve el HTML y los archivos con lo mínimo, mientras carga la API
  en segundo plano. Los pedidos a `/api` que lleguen antes esperan y responden
  como siempre.
- **Las dos tablas del mapa se leen a la vez** (son espera de red, no CPU).
- **La medición en frío desglosa el HTML** (conexión, espera, descarga): hoy
  quedan ~2,8 s entre lo que ve el navegador y lo que tardó el servidor sin
  explicar.
- **Desplegar sin tráfico, comprobar `/api/health` y recién pasar tráfico**,
  porque el puerto abierto deja de demostrar que la API importa bien.
- **Solo si las promos siguen sobre 10 s**: proponer guardar ya armado el índice
  del mapa en Cloud Storage. Es infraestructura nueva y necesita el OK de
  Rodrigo; no se implementa dentro de este change sin eso.

Qué esperar: el primer punto ataca el HTML. Para las promos, leer las tablas a
la vez ahorra como mucho ~2 s de los ~5 que faltan, así que es probable que
haga falta el último punto o revisar el umbral.

## Capabilities

### New Capabilities
<!-- ninguna -->

### Modified Capabilities
- `rendimiento-de-la-portada`: la página no espera a que la API termine de
  cargar, y los pedidos que llegan antes no fallan.

## Impact

- `api/`: punto de entrada nuevo y liviano, `main.py` (HTML y estáticos pasan a
  un módulo compartido), carga del índice del mapa.
- `Dockerfile` (comando de arranque), `DEPLOY.md`,
  `frontend/scripts/medir_portada.mjs`, `docs/DECISIONES.md`.
- Costo: cero en BigQuery y sin cambios de facturación en Cloud Run.
- Depende de `arranque-en-frio-rapido`, desplegado pero sin commit ni archivo:
  conviene cerrarlo antes de implementar este.
