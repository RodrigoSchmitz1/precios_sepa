# Tasks

## 1. Armar más rápido

- [x] 1.1 `normalizar` saltea la descomposición en textos ASCII; test que compara la salida vieja y la nueva sobre textos con y sin tildes. Verificar: tests en verde y tiempo de armado antes y después anotado en `docs/DECISIONES.md`.

## 2. Índices guardados

- [x] 2.1 Módulo para guardar y leer un índice (`marshal` + gzip, clave por revisión y `modified` de las tablas); tests sin red de lectura, datos nuevos, objeto dañado, almacenamiento caído y sin bucket.
- [x] 2.2 `main.py` lo usa para Mismo producto y sucursales; test de que el índice cargado responde igual que el armado y de que no hay consultas.
- [x] 2.3 Medir en local tiempo de carga y pico de memoria con y sin índice guardado. Verificar: números en `docs/DECISIONES.md`.
- [x] 2.4 Paso del pipeline que pide los dos índices y comentario en `DEPLOY.md`. Verificar: el pedido responde 200 contra producción.

## 3. Verificar

- [x] 3.1 `medir_portada.mjs --frio` informa y falla por los umbrales de búsqueda (20 s) y canasta por cadena (22 s). Verificar contra producción antes del deploy: falla.
- [x] 3.2 Con OK de Rodrigo, desplegar sin tráfico, comprobar los objetos en el bucket y pasar el tráfico.
- [x] 3.3 Medir en frío tras 20 minutos sin pedidos y anotar en `docs/DECISIONES.md`, con la memoria usada.
