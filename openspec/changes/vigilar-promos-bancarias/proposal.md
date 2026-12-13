# Proposal

## Why

Las promos bancarias se cargan a mano desde la página de cada súper: la última carga fue el 01-12-2026 (44 promos) y hay 8 de Carrefour revisadas el 27-11. El documento de curaduría pide un repaso cada lunes y avisar cuando la revisión más vieja pasa de 10 días, pero nada lo hace solo: hoy, 12-12, ya pasaron 11 días y nadie se enteró. Si una cadena cambia un tope o saca una promo a mitad de mes, la app sigue mostrando la vieja, y el cálculo de "con qué pagar" y de reintegros se apoya en eso.

## What Changes

- Un vigilante que corre una vez por día en la notebook de ingesta: abre con un navegador sin ventana cada página fuente (Carrefour por formato, Jumbo/Disco/Vea por día de la semana, Coto y Día) y guarda una huella del contenido de las promos.
- Si la huella de una página cambió desde la última revisión, la página no carga o una promo cargada está por vencer o venció, deja un aviso en Windows y un informe con lo que cambió.
- El vigilante publica en Firestore la fecha de cada fuente confirmada y la app la muestra sin deploy. Sin carteles de antigüedad para el usuario; con más de 10 días lo informa el chequeo de salud (decisión de Rodrigo, 13-12).
- Lo que cambió o no se pudo leer lo pregunta una tarea diaria de Claude, y Rodrigo contesta "sigue igual" o qué cambió.
- El vigilante no edita el archivo de promos ni despliega: la corrección sigue siendo curada a mano.
- **La revisión pasa de semanal a diaria** (decisión de Rodrigo, 13-12): cada día se mira el informe y se corrige lo que marca. Si no marca nada, ese día no hay que hacer nada. Reemplaza el repaso de los lunes.

## Capabilities

### New Capabilities
- `vigilancia-de-promos-bancarias`: el chequeo diario de las páginas fuente, qué cuenta como cambio, cómo avisa y qué deja escrito.

### Modified Capabilities
- `promos-bancarias`: la app toma la fecha de la última confirmación de cada fuente, y la curaduría pasa de semanal a diaria, a partir del informe del vigilante.

## Impact

- `orquestacion/scripts/vigilar_promos.py` (nuevo) y una tarea programada de Windows, como "Ingesta SEPA".
- Dependencia de desarrollo: Playwright para Python con Chromium, solo en la notebook de ingesta.
- `api/promos_bancarias.py` (lee las confirmaciones de Firestore) y la variable `PROMOS_CONFIRMADAS=1` en Cloud Run.
- `docs/promos-bancarias.md`: el repaso de los lunes pasa a ser una revisión diaria que empieza por el informe.
- Sin BigQuery ni costos: una visita por página por día.
