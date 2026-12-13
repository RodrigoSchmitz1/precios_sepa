# Design

## Context

- Las páginas de promos se arman con JavaScript. Sin navegador vienen vacías (comprobado el 27-11). El navegador integrado de Claude las tiene bloqueadas: la carga mensual se hace con Claude en Chrome.
- La notebook de ingesta ya corre la tarea programada "Ingesta SEPA" (`ingesta_local.ps1`, con logs en `orquestacion/scripts/logs/`) todos los días.
- El archivo curado va dentro del contenedor, así que cambiarlo exige un deploy. Por eso el vigilante no puede "renovar" fechas en producción solo, y tampoco debe.

## Goals / Non-Goals

**Goals:**
- Enterarse el mismo día de que una página cambió, falló o una promo vence.
- Que la revisión diaria sea mirar solo lo marcado, y que un día sin novedades no lleve trabajo.

**Non-Goals:**
- Extraer las promos automáticamente al JSON. Quedaría a un paso de copiar contenido, y la spec pide palabras propias y curaduría.
- Correr en la nube: la notebook ya está prendida y tiene la sesión de navegador.

## Decisions

1. **Playwright para Python con Chromium headless**, una página a la vez, con espera a que aparezca el contenedor de promos (un selector por cadena en una tabla de configuración) y como máximo 60 s.
   - Alternativa descartada: pedir el HTML con `requests`. Viene vacío.
2. **La huella sale de texto normalizado más la lista de imágenes.** Para cada página se toma el `innerText` del contenedor de promos: minúsculas, espacios colapsados, sin números de contadores (regex configurable por cadena), y las líneas ordenadas. Se le suma la lista ordenada de `src` de las imágenes de promos, porque Día pone el % en imágenes. SHA-256 del conjunto. Se guarda también el texto normalizado, para mostrar el diff.
3. **El estado en `orquestacion/estado/vigilancia_promos.json`** (fuera de git): por página, la huella de referencia (la de la última revisión marcada), la última vista y los fallos seguidos. Los informes van en `orquestacion/estado/informes_promos/AAAA-MM-DD.md`.
4. **Comando para marcar la revisión:** `python vigilar_promos.py --revisado [pagina|todas]`. Pasa la huella vista a referencia.
5. **Aviso con notificación de Windows** desde PowerShell, con `Windows.UI.Notifications` y sin módulos extra, más una línea en el log de la ingesta. El título dice cuántas páginas cambiaron, fallaron o vencen.
6. **Tarea programada propia, "Vigilar promos"**, a las 9:00, separada de la ingesta: si una página cuelga, no frena el pipeline.
7. **Antigüedad en la API.** `promos_bancarias.vigentes` agrega `dias_desde_revision` calculado con la fecha de la Argentina. Un umbral `DIAS_REVISION_VIEJA = 10` en un solo lugar lo leen la API, el frontend (por la respuesta) y los tests.

8. **Confirmaciones en Firestore** (`estado/promos_confirmadas`, `{fuentes: {url: fecha}}`), que la app ya usa para las cuentas: capa gratis, sin infraestructura nueva. La API las relee cada 15 minutos con 2 s de espera como máximo. Reemplaza el aviso al usuario de la decisión 7 (queda solo en el chequeo de salud).
   - Descartado: desplegar cada día para mover `revisada`.

## Risks / Trade-offs

- [Falsos "cambió" por banners o carruseles] → El selector apunta solo al contenedor de promos, hay regex de ruido por cadena y se ajusta con la primera semana de informes. Un falso positivo cuesta un vistazo.
- [La cadena bloquea navegadores automáticos] → Una visita por página por día, con un user agent común y sin saltear protecciones. Si bloquea, queda "no se pudo leer" y se revisa a mano.
- [Cambios en el diseño de la página rompen el selector] → Se ve como "no se pudo leer" dos días seguidos y se avisa.

## Migration Plan

1. Instalar Playwright y Chromium en la notebook (`pip install playwright` y `playwright install chromium`).
2. Correr una vez con `--revisado todas` para fijar las huellas de referencia del estado actual.
3. Registrar la tarea programada con un script de instalación parecido a `instalar_ingesta.ps1`.

Para volver atrás: borrar la tarea programada. La parte de la API es un campo más en la respuesta.
