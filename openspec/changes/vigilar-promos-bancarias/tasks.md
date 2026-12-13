# Tasks

## 1. Antigüedad de la revisión en la app

- [x] 1.1 Agregar `DIAS_REVISION_VIEJA = 10` y `dias_desde_revision` en `api/promos_bancarias.py` (fecha de la Argentina). Verificar con tests en `api/` con revisiones del 01-12 y del 08-12, consultadas el 13-12.
- [x] 1.2 Sumar al chequeo de salud de la API el dato de revisión vieja. Verificar con un test que el chequeo lo informa con 12 días y no con 5.
- [x] 1.3 En el frontend, la línea de fuente de las promos bancarias dice "revisadas hace N días" cuando la API lo marca viejo. Verificar con tests de componente los dos escenarios de la spec.

## 2. Vigilante

- [x] 2.1 Crear `orquestacion/scripts/vigilar_promos.py` con una tabla de páginas: URL, variantes, selector del contenedor y regex de ruido. Las URLs se toman de `docs/promos-bancarias.md` (Carrefour hyper, market, express y maxi; Jumbo con day de 0 a 6; Coto; Día). Verificar con tests en `test_vigilar_promos.py` que la normalización y la huella ignoran espacios, contadores y orden, y que cambian si cambia un tope.
- [ ] 2.2 Lectura con Playwright: espera al selector, límite de 60 s, lista de `src` de imágenes. Verificar corriéndolo a mano contra las páginas reales y guardando el texto normalizado de cada una en el estado. (13-12: hecho y corrido; 12 de 13 páginas. Falta Coto, que responde error a un navegador automático)
- [x] 2.3 Estado, informe diario en Markdown (sin cambios, cambió con diff de líneas, no se pudo leer, vencimientos) y el comando `--revisado`. Verificar con tests con un estado falso: cambio, fallo de un día (sin aviso), fallo de dos días (con aviso) y promos que vencen en 2 días.
- [x] 2.4 Notificación de Windows y línea en el log. Verificar corriéndolo con un cambio simulado (`--simular-cambio carrefour-hyper`) y viendo la notificación.
- [x] 2.5 `instalar_vigilancia.ps1`, que registra la tarea "Vigilar promos" a las 9:00, y fijar las huellas iniciales con `--revisado todas`. Verificar con `schtasks /query /tn "Vigilar promos"` y con una corrida a mano.

## 3. Documentación

- [x] 3.1 Actualizar `docs/promos-bancarias.md`: la revisión pasa a ser diaria y parte del informe (reemplaza "Cada lunes" y el "se vuelve a mirar el lunes" de `vigente_hasta`), cómo marcar la revisión y qué hacer cuando una página no se puede leer. Verificar que el documento tiene la sección y que los comandos que cita corren.
- [x] 3.2 Anotar en `docs/DECISIONES.md` por qué el vigilante solo avisa y no edita el archivo. Verificar que la entrada existe.

## 4. Sin cartel y con fecha al día (pedido del 13-12)

- [x] 4.1 Sacar el cartel de antigüedad del frontend, con test.
- [x] 4.2 La API usa la confirmación de cada fuente como fecha de revisión, con tests.
- [x] 4.3 El vigilante confirma y publica las fuentes, y `--pendientes`, con tests.
- [x] 4.4 Tarea diaria de Claude "Revisar promos bancarias".
- [ ] 4.5 Desplegar con `PROMOS_CONFIRMADAS=1` (OK de Rodrigo) y verificar que una confirmación cambia la fecha en la app.

## Workflow follow-up

- Revisar los informes de la primera semana y ajustar las regex de ruido.
- Deploy de la parte de la API y del frontend, con OK de Rodrigo.
- Archivar el change.
