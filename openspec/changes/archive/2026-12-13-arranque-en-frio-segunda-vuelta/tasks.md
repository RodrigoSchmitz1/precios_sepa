# Tasks

## 1. Medir lo que falta saber

- [x] 1.1 Sumar a `medir_portada.mjs --frio` el desglose del HTML (conexión, espera del primer byte, descarga) a partir de `performance.getEntriesByType("navigation")`. Verificar: la salida muestra las tres partes contra un servidor local.

## 2. La página antes que la API

- [x] 2.1 Sacar a un módulo liviano el HTML, la tarjeta para compartir y los estáticos (hoy en `api/main.py`), sin cambiar su comportamiento. Verificar: `test_servir_frontend.py` y `test_compartir.py` pasan.
- [x] 2.2 Crear `api/entrada.py` (design D1) y usarlo en el `CMD` del `Dockerfile`. Verificar: tests nuevos para los tres escenarios del spec, con un import de `main` demorado y otro que falla.
- [x] 2.3 Verificar en local que `/` responde antes de que termine el import y que `python -X importtime -c "import entrada"` no carga `fastapi` ni `google.cloud`.

## 3. Índice del mapa

- [x] 3.1 Leer las dos tablas del mapa en paralelo (design D3). Verificar: `test_precalentado.py` sigue leyendo cada tabla una vez, y el pico de memoria local queda por debajo de 800 MiB.

## 4. Desplegar y medir

- [x] 4.1 Correr los tests de `api/` y del frontend. Verificar: todo verde.
- [x] 4.2 Con el OK de Rodrigo, desplegar sin tráfico, comprobar `/api/health` en la URL etiquetada y pasar el tráfico (design D2). Verificar: `/api/health` 200 antes de pasar.
- [x] 4.3 Medir en frío después de 20 minutos sin ningún pedido (confirmar en los logs que la instancia la levantó esa visita) y en caliente. Verificar: tabla antes/después en `docs/DECISIONES.md`; caliente < 2,5 s.
- [x] 4.4 Actualizar `DEPLOY.md` con el deploy de D2.
- [x] 4.5 Si las promos siguen sobre 10 s, presentarle a Rodrigo las opciones de D4 con los números. Verificar: decisión anotada en `docs/DECISIONES.md`.
