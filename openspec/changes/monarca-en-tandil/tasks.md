# Tasks

## 1. Estado actual

- [ ] 1.1 Confirmar en los logs de `orquestacion/scripts/logs/` y en GitHub Actions que las corridas de dbt desde el 05-12 pasaron con Monarca en el crudo y el interruptor apagado, incluido el test `sin_tiendas_online_con_el_interruptor_apagado`. Verificar: corrida verde citada en `docs/DECISIONES.md`.
- [x] 1.2 Confirmar que producción tiene la aclaración de origen: `/api/cadenas/origen` responde `{"tienda_online": []}` con el interruptor apagado. Verificar: respuesta anotada.

## 2. Descarga diaria

- [x] 2.1 Estado local `orquestacion/estado/tiendas_online.json` (fuera de git): fecha y huella de la última carga buena por cadena, y fallas seguidas. Funciones para leerlo y escribirlo, con tests en `orquestacion/scripts/` (archivo ausente, corrupto, al día).
- [x] 2.2 `descargar_monarca.py` calcula la huella de D2 sobre las filas convertidas y la deja junto a la salida. Verificar: test con dos catálogos iguales salvo `descargado_en` (misma huella) y con un precio distinto (huella distinta).
- [x] 2.3 `fecha_para_tiendas_online` devuelve la última fecha de SEPA también cuando la última descarga buena no es de hoy (fecha argentina). Verificar: tests con el caso 10-12/13-12 de la spec, con el reintento del mismo día (devuelve None) y con los casos que ya existían.
- [x] 2.4 `procesar_tiendas_online` no carga ni dispara si la huella no cambió y la fecha de destino es la misma de la última carga; devuelve `sin_cambios` y lo dice en el log. Verificar: test con `correr` simulado.
- [ ] 2.5 Aviso de Windows con 2 fallas seguidas (D3). Verificar: test de la cuenta de fallas y una corrida a mano con la falla simulada, viendo la notificación.
- [ ] 2.6 Correr `python ingesta_backfill.py` a mano un día sin SEPA nuevo. Verificar: el log muestra Monarca bajado, cargado en la última fecha de SEPA (`WRITE_TRUNCATE`, mismas 4 × ~7.000 filas) y el pipeline disparado; una segunda corrida el mismo día dice "sin cambios" o no baja.
- [ ] 2.7 Medir el costo de esa corrida de dbt con JOBS_BY_PROJECT por `dbt_invocation_id` (la consulta es metadata de jobs). Verificar: GiB anotados en `docs/DECISIONES.md`, sección Monarca, "Cuándo se baja" actualizado.

## 3. Una semana de descarga diaria

- [ ] 3.1 Revisar 3 a 7 días de logs: una carga por día, ninguna con menos del 80% y ningún aviso de falla. Verificar: resumen en `docs/DECISIONES.md`.

## 4. Encender (con OK de Rodrigo)

- [ ] 4.1 Pedir OK a Rodrigo. Cambiar `tiendas_online_activas: true` en `dbt_project.yml`, commit y push a main (`git push` a secas), y disparar `pipeline_diario.yml`. Verificar: corrida verde y tests de dbt pasando.
- [ ] 4.2 Verificar en los marts, con lecturas por Storage Read API o la API de producción (sin consultas nuevas): Monarca con 4 sucursales en Tandil, `/api/cadenas/origen` con Monarca, índice de inflación igual al del día anterior. Verificar: números anotados.

## 5. Verificar en la app

- [ ] 5.1 Recorrido en producción con zona Tandil en WebKit 414x896 y Chromium 375: Mismo producto, Tu lista, Tu canasta, Más barato, promos y mapa. Monarca aparece con "precio de su tienda online", sin desborde horizontal. Verificar: capturas y lista de pantallas revisadas.
- [ ] 5.2 Con una zona fuera de Tandil (Palermo, CABA), Monarca no aparece en ninguna de esas pantallas. Verificar: capturas.
- [ ] 5.3 Comparar 10 productos y 5 promos de la app contra la web de Monarca del mismo día. Verificar: tabla en `docs/DECISIONES.md`.

## Workflow follow-up

- Archivar primero `sumar-monarca` (su spec crea `precios-de-tiendas-online`; sin eso el archivo de este change se rechaza) y después este.
- Actualizar la memoria `monarca`: encendido, fecha y revisión.
- Recién con todo esto verificado, decidir si se le cuenta a Monarca o a usuarios de Tandil.
