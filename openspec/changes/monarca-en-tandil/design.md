# Design

## Context

- La tarea "Ingesta SEPA" corre a las 07:00 en la notebook, con reintentos cada 2 horas hasta las 12:30. Cuando carga algo dispara `pipeline_diario.yml` por `workflow_dispatch`, que siempre corre. El cron de las 08:37 se saltea si no hay fechas pendientes (`hay_que_transformar.py`).
- `fecha_para_tiendas_online(en_crudo, en_crudo_tiendas, cargadas_hoy)` devuelve la última fecha de SEPA solo si esta corrida cargó SEPA o si a esa fecha le falta Monarca. Por eso el 09 y el 11-12, sin SEPA nuevo, dio `sin_cambios`.
- El crudo `sepa.productos_tiendas_online` trae `descargado_en`. La carga es un load job con `WRITE_TRUNCATE` sobre la partición: reemplazar no duplica y no gasta cuota.
- `fechas_a_calcular` siempre incluye la última fecha, así que una corrida de dbt recalcula Monarca en esa fecha aunque ya esté en los históricos.
- Validación existente: menos del 80% de la última descarga buena, o campos faltantes, no se carga. A los 3 días sin descarga buena Monarca sale de los marts.

## Goals / Non-Goals

**Goals:**
- Que Monarca tenga, cada día, el catálogo de ese día.
- Encenderlo y verlo funcionar en Tandil antes de contarle a nadie.

**Non-Goals:**
- Historia de precios de Monarca en días sin SEPA: el precio de esos días reemplaza al de la última fecha de SEPA y no se guarda aparte.
- Otras tiendas online. El código ya es por cadena, pero la única configurada es Monarca.
- Cambios de API o frontend.

## Decisions

### D1. Bajar si la última descarga no es de hoy
`fecha_para_tiendas_online` suma un argumento `ultima_descarga` (fecha argentina de `max(descargado_en)` en la partición de la última fecha de SEPA, leída de la tabla y no de una consulta: `list_rows` con `selected_fields=["descargado_en"]` sobre la partición, o un archivo de estado local). Devuelve la última fecha de SEPA si esta corrida cargó SEPA, si a esa fecha le falta Monarca o si `ultima_descarga < hoy`. Así los reintentos del mismo día no bajan de nuevo.
- Preferido: un archivo de estado local `orquestacion/estado/tiendas_online.json` con fecha y huella de la última carga buena. No toca BigQuery, ya existe la carpeta `estado` en el diseño de vigilar promos, y guarda también la huella de D2. El crudo sigue siendo la verdad sobre qué fechas tienen Monarca (`fechas_con_particion`, metadata).
- Alternativa descartada: una consulta `SELECT MAX(descargado_en)`, porque gasta cuota.

### D2. Huella para no disparar dbt de más
`descargar_monarca.py` calcula el SHA-256 de las filas ya convertidas (EAN, precio, precio de promo, leyendas), ordenadas, sin `descargado_en`, y la escribe junto al CSV de salida. Si es igual a la del estado y la última fecha de SEPA no cambió, no se carga ni se dispara: el log dice "Monarca sin cambios". Si cambió, se carga y se dispara como hoy.

### D3. Aviso de falla seguida
El estado cuenta días seguidos con falla. Con 2 o más, se abre una ventana en la sesión del usuario con `msg.exe`. No se usa `Windows.UI.Notifications`: la tarea "Ingesta SEPA" corre como S4U, sin escritorio, y una notificación de ahí no se ve. El estado y el aviso viven en `orquestacion/scripts/estado_tiendas.py`; si `vigilar-promos-bancarias` necesita avisar, reusa `mostrar_en_windows`. Falta probar `msg.exe` lanzado desde la tarea S4U (a mano desde la sesión funciona).

### D4. Encender después de una semana de descarga diaria
Primero se despliega D1 a D3 (es código de la notebook: entra al día siguiente sin deploy) y se miran 3 a 7 días de logs. Recién después se cambia `tiendas_online_activas: true` en `dbt_project.yml`, con commit y push con el OK de Rodrigo, y se dispara el pipeline a mano.

### D5. Verificación en producción sin contar a nadie
Se verifica con zona Tandil en la app de producción (WebKit 414x896 y Chromium 375): Mismo producto, Tu lista, Tu canasta, Más barato, promos y mapa. Monarca tiene que aparecer con "precio de su tienda online" y no aparecer con una zona fuera de Tandil (por ejemplo, Palermo). El índice de inflación y los marts nacionales no cambian, como ya validó `sumar-monarca` en un dataset aparte.

## Risks / Trade-offs

- [Una corrida de dbt extra los días sin SEPA, hasta ~12 GiB] → solo si Monarca cambió (D2); medir el costo real de la primera (JOBS_BY_PROJECT por `dbt_invocation_id`) y anotarlo. Con 32 GiB de tope y ~12 por día normal entra, pero un día de trabajo manual pesado puede chocar: si pasa, la corrida muere y Monarca queda con el día anterior, sin romper nada.
- [Monarca cambia algo todos los días (promos), así que D2 casi nunca ahorra] → igual evita los reintentos; si el costo molesta, bajar la frecuencia a días alternos es un cambio de un número.
- [La notebook ejecuta el código del árbol de trabajo sin commitear] → probar con `--simular` y tests antes de dejar los cambios en el árbol.
- [Precio online distinto al de góndola] → ya está la aclaración en la app; es la razón para no salir a contarlo hasta verlo bien.

## Migration Plan

1. Implementar D1 a D3 con tests y correr la ingesta a mano un día sin SEPA nuevo.
2. Mirar los logs de 3 a 7 días.
3. Con OK: encender el interruptor (commit + push), disparar el pipeline y verificar los marts y la app.
4. Volver atrás: `tiendas_online_activas: false` y otra corrida. Monarca sale de los marts en la corrida siguiente.
