# Despliegue

Todo el sitio (frontend y API) va en **un solo servicio de Cloud Run**. Se
eligió Cloud Run porque vive en el mismo proyecto de GCP que BigQuery, así que la
service account ya existe y no hace falta que ande dando vueltas una clave
privada; arranca en frío en un par de segundos, y no tiene límite de duración por
request. Las dos últimas cosas importan: la portada depende de la API, y la
canasta con IA llama a Gemini y puede tardar más de diez segundos, que es el
límite de las funciones serverless de los planes gratuitos.

Datos del proyecto:

- Proyecto GCP: `proyecto-precios-504221`
- Service account: `dbt-788@proyecto-precios-504221.iam.gserviceaccount.com`
- BigQuery está en la multirregión `US`, así que conviene desplegar la API en
  `us-central1`: cada request hace varias consultas y la latencia contra
  BigQuery pesa más que los ~150 ms extra hasta Argentina.

---

## 0. Antes que nada: la cuota de BigQuery

**Este paso va primero, no último.** El proyecto tiene facturación habilitada, o
sea que pasarse del tier gratuito cobra dinero real. Una API pública que consulta
BigQuery es un vector de gasto sin techo: alcanza con que un bot recorra el mapa,
donde cada movimiento escanea ~212 MB.

La caché de la API (6 horas) baja muchísimo el consumo, pero **no es una
garantía**. La única garantía es una cuota dura, que es gratis.

No está dentro de BigQuery: vive en *IAM y administración → Cuotas*, que es una
sección aparte. Pero conviene hacerlo por línea de comandos:

```bash
gcloud quotas preferences create --service=bigquery.googleapis.com --project=proyecto-precios-504221 --quota-id=QueryUsagePerDay --preferred-value=102400 --preference-id=limite-diario-consultas --allow-high-percentage-quota-decrease --allow-quota-decrease-below-usage
```

El valor está en **MiB por día**: 102400 son 100 GiB.

Los dos flags del final no son opcionales y cuestan tiempo si no se saben:

- `--allow-high-percentage-quota-decrease`: pasar de "ilimitado" a un número es
  una reducción grande y Google pide confirmarla.
- `--allow-quota-decrease-below-usage`: el guardrail compara contra el **pico de
  consumo reciente**, no contra el de hoy. Si hubo un día de desarrollo pesado,
  rechaza cualquier valor por debajo de ese pico aunque hoy se esté usando mucho
  menos. El mensaje de error dice cuál es ese número.

**Antes de bajar la cuota, mirar el consumo de HOY**, no el del pico: si el techo
queda por debajo de lo ya consumido en el día, BigQuery empieza a rechazar
consultas y el sitio deja de funcionar hasta que el contador se reinicie.

```sql
SELECT ROUND(SUM(total_bytes_billed)/POW(1024,3),1) AS gib_hoy
FROM `region-us`.INFORMATION_SCHEMA.JOBS_BY_PROJECT
WHERE DATE(creation_time) = CURRENT_DATE() AND job_type = "QUERY"
```

Y para ver el mes completo, que es contra lo que corre el tier gratuito de 1 TiB:

```sql
SELECT DATE(creation_time) AS dia,
       ROUND(SUM(total_bytes_billed)/POW(1024,3), 1) AS gib
FROM `region-us`.INFORMATION_SCHEMA.JOBS_BY_PROJECT
WHERE creation_time >= TIMESTAMP(DATE_TRUNC(CURRENT_DATE(), MONTH))
  AND job_type = "QUERY"
GROUP BY dia ORDER BY dia
```

### Qué valor corresponde

| Concepto | Consumo |
|---|---|
| Corrida diaria en GitHub Actions (categorización, dbt, tests) | ~11,3 GiB |
| Carga diaria del crudo (load job directo, sin consultas) | ~0 GiB |
| **Un día tranquilo, sólo pipeline** | **~11 GiB** |
| Un día de desarrollo | 60 a 155 GiB |

La corrida de Actions se midió en `INFORMATION_SCHEMA.JOBS` el 2026-09-10, la
primera con todas las optimizaciones: 11,31 GiB, contra 17,68 el día anterior.

**El valor no se elige mirando un día típico sino el presupuesto que queda: lo
que falta del TiB gratuito dividido por los días que quedan del mes.** Una cuota
de 25 GiB por día parece holgada, pero el 10 de septiembre cerraba con ~641
GiB usados y quedaban 19 GiB por día: con 25, el mes podía terminar pagando aunque
ningún día individual se pasara.

**El valor vigente desde el 2026-10-08 es 32 GiB por día, fijo.** 32 x 31 = 992
GiB: ningún mes puede pasar el TiB gratuito aunque todos los días toquen el
techo, así que no hace falta recalcularlo mes a mes. No se usa 33 (1.023 GiB)
porque la última consulta del día puede pasarse un poco del límite. Un día con
muchas fechas atrasadas se puede subir puntualmente, siempre que lo usado en el
mes más el techo de ese día más 32 por cada día restante no pase el TiB; después
se vuelve a 32. Ese día de octubre se subió a 40 y seis fechas juntas costaron
29,5 GiB. Del lado del pipeline, `maximo_fechas_por_corrida` (dbt_project.yml)
limita cuántas fechas procesa una corrida, para que nunca se corte a mitad.

Con el techo del día el pipeline entra. Y como corre temprano en el día de la
cuota, que se reinicia a la medianoche del Pacífico (las 4 de la mañana en
Argentina), si algo se pasa es el tráfico del sitio el que recibe el rechazo, no
la ingesta.

**Bajarla sólo después de que termine la corrida del día.** Si el consumo de hoy
ya supera el valor nuevo, BigQuery rechaza todo hasta la medianoche del
Pacífico, incluida la corrida de dbt que falte.

```bash
gcloud quotas preferences update limite-diario-consultas --service=bigquery.googleapis.com --project=proyecto-precios-504221 --quota-id=QueryUsagePerDay --preferred-value=19456 --allow-high-percentage-quota-decrease --allow-quota-decrease-below-usage
```

En `update` el ID de la preferencia va como argumento posicional, no con
`--preference-id` (ese flag existe solo en `create`). Con `--validate-only` se
puede probar el comando sin aplicar el cambio.

Si algún día la cuota corta el pipeline se nota enseguida: falla el workflow de
GitHub Actions y llega el mail. Es preferible eso a una factura.

---

## Antes de desplegar: los recorridos en local

```bash
cd frontend && npm run e2e
```

Recorre el ciclo de compra, el ticket por foto y dos teléfonos del mismo hogar
en iPhone (WebKit, 414 px) y Android (Chromium, 375 px), en unos 4 minutos.
Levanta sola la API (puerto 8011, con cuentas en memoria y ticket falso) y el
frontend (5191). Necesita `api/credenciales.json` para leer los marts; las
consultas a BigQuery están bloqueadas, así que no gasta cuota. La primera vez
en una PC: `npm install` y `npx playwright install webkit chromium`.

**Con la suite en rojo no se despliega**, salvo que el motivo quede anotado en
`docs/DECISIONES.md`. El detalle y las capturas de cada pantalla que falló:
`npx playwright show-report`.

---

## 1. Desplegar

Todo va en **un solo servicio de Cloud Run**: la misma imagen compila el
frontend y lo sirve junto con la API, que queda bajo `/api`. Un solo servicio
significa una sola URL y, sobre todo, **ningún CORS que configurar**, que es la
causa más común de que un SPA desplegado no funcione.

Por eso la API vive bajo `/api` y no en la raíz: las rutas se pisaban. `/canasta`,
`/quien-gana` e `/inflacion` eran endpoint *y* pantalla al mismo tiempo.

Requiere el CLI de `gcloud` ([instalador](https://cloud.google.com/sdk/docs/install)).
No hace falta Docker local: `--source` construye la imagen en Cloud Build.

```bash
gcloud auth login
gcloud config set project proyecto-precios-504221

# APIs necesarias (una sola vez)
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
```

La key de Gemini va a Secret Manager, no como variable suelta, para que no quede
en el historial de la terminal ni visible en la consola:

```bash
printf '%s' 'LA_KEY_DE_GEMINI' | gcloud secrets create gemini-api-key --replication-policy=automatic --data-file=-
gcloud secrets add-iam-policy-binding gemini-api-key --member=serviceAccount:dbt-788@proyecto-precios-504221.iam.gserviceaccount.com --role=roles/secretmanager.secretAccessor
```

Desplegar, desde la raíz del repo:

```bash
gcloud run deploy precios-sepa-api --source . --region us-central1 --allow-unauthenticated --service-account dbt-788@proyecto-precios-504221.iam.gserviceaccount.com --set-env-vars USAR_CREDENCIALES_DEL_ENTORNO=1 --set-secrets GEMINI_API_KEY=gemini-api-key:latest --memory 1Gi --max-instances 3
```

Detalles que importan:

- `--memory 1Gi` (desde 2026-11-17). Con 512 MiB la instancia vivía al borde:
  con el índice de Mismo producto, el del mapa de promos y las cachés cargadas,
  Cloud Run cortaba por memoria apenas creció el índice del buscador. Como el
  CPU se asigna solo durante los pedidos y no hay instancias mínimas, la
  memoria se factura solo mientras se atiende un pedido. El nivel gratuito
  (360.000 GiB-segundos por mes) cubre de sobra el tráfico del sitio.

- `USAR_CREDENCIALES_DEL_ENTORNO=1` hace que la API use la identidad del propio
  servicio en vez de una clave. **No se sube ninguna clave privada**, y el
  `.dockerignore` excluye `credenciales.json` y `.env` explícitamente por si acaso.
- `--max-instances 3` acota el gasto: la caché es por proceso, así que más
  instancias significan más consultas repetidas a BigQuery.
- `--allow-unauthenticated` es necesario: es un sitio público.
- `VITE_API_URL` no se configura en ningún lado. El Dockerfile la fija en `/api`
  al compilar, así que la imagen funciona en cualquier URL donde se despliegue.

Para actualizar el sitio después de un cambio alcanza con esto, que conserva las
variables, los secretos y la memoria que el servicio ya tiene:

```bash
gcloud run deploy precios-sepa-api --source . --region us-central1 --no-traffic --tag nueva
curl -f https://nueva---precios-sepa-api-803135877045.us-central1.run.app/api/health
curl -f -o /dev/null "https://nueva---precios-sepa-api-803135877045.us-central1.run.app/api/promos/vidriera?renovar=1"
curl -f https://nueva---precios-sepa-api-803135877045.us-central1.run.app/api/datos/indices
gcloud run services update-traffic precios-sepa-api --region us-central1 --to-latest
```

**El tráfico se pasa recién si `/api/health` responde.** La página sale antes de
que la API termine de importar (`api/entrada.py`), así que una revisión con la
API rota abre el puerto igual y Cloud Run la daría por buena. Si el `curl` falla,
no correr el `update-traffic`: el sitio sigue en la revisión anterior.

El pedido de la vidriera deja guardadas las promos sin zona de la revisión nueva
en `gs://proyecto-precios-504221-portada` (openspec vidriera-guardada). El bucket
es privado, borra a los 7 días y la cuenta del servicio tiene
`roles/storage.objectUser` solo sobre él. La variable se pone una vez, con
`--update-env-vars BUCKET_VIDRIERA=proyecto-precios-504221-portada`; para apagar,
`--remove-env-vars BUCKET_VIDRIERA`.

El pedido de `/api/datos/indices` deja guardados en el mismo bucket los índices
ya armados de la revisión nueva (openspec mismo-producto-rapido-en-frio, unos
13 MB en `indices/<revisión>/`), para que la próxima instancia no tenga que
armarlos.

`--source` sube la carpeta como está, con los cambios sin commitear: mirar `git
status` antes.

El comando largo de arriba es para crear el servicio de cero. **No repetirlo en
un servicio que ya existe:** `--set-env-vars` borra las variables que no estén en
la lista (hoy, `CUENTAS_ACTIVAS` y `CUENTAS_UIDS_PERMITIDOS`).

### Entrar desde el ícono del iPhone

En Google Cloud, Credenciales, cliente OAuth web que creó Firebase, cada dominio del sitio va en
"URI de redireccionamiento autorizados":

- `https://precios-sepa-api-803135877045.us-central1.run.app/__/auth/handler`
- `https://precios-sepa-api-ibeev6okbq-uc.a.run.app/__/auth/handler`

Si el sitio suma otro dominio, agregarlo ahí y en los dominios autorizados de Firebase Authentication.

### Interruptores que se prenden con una variable

Sin la variable, la función queda apagada. Para prender una sin tocar las
demás se usa `--update-env-vars` (`--set-env-vars` **reemplaza todas**).

- `FOTOS_APAGADAS`: al revés que las demás, **apaga** algo. Deja de usar las
  fotos de producto de una cadena, por ejemplo si la cadena lo pide (openspec
  fotos-sin-fallas). Valores: `carrefour`, `cencosud` (Jumbo) y `dia`. No
  cambia el carrito del súper. La copia que ya tiene un teléfono dura hasta 7
  días. Para varias, gcloud necesita otro separador:
  `--update-env-vars "^;^FOTOS_APAGADAS=carrefour,dia"`. Para volver atrás,
  `--remove-env-vars FOTOS_APAGADAS`.
- `FOTOS_DE_TICKETS=1`: Mis gastos lee fotos de tickets con Gemini. Prender
  solo con Gemini pago: con la API gratis Google puede usar las fotos, y el
  aviso de Mis gastos promete que no se guardan.
- `PEDIDOS_ACTIVOS=1`: pedirle un desafío a una marca en Comunidad (openspec
  comunidad-con-marcas-reales). Guarda en Firestore la marca, la fecha y un
  número al azar. Prender junto con la sección (`VITE_COMUNIDAD=1`), después
  de `terminar-la-compra` y con el OK de Rodrigo. Los pedidos se cuentan con
  `cd api && python ../scripts/pedidos_de_marcas.py`.
- `SENALES_ACTIVAS=1`: señales anónimas para Changuito Empresas (openspec
  senales-anonimas). Antes de prenderla, revisar el texto del aviso y de "Más
  info" y confirmar que los datos anónimos no requieren registro ante la AAIP.
  Al prenderla, poner también `senales_activas: true` en `dbt_project.yml`
  para que corran los marts `mart_senales_*`. La API crea sola el dataset
  `sepa_senales` (con expiración de 400 días) la primera vez que sube eventos.

```bash
gcloud run services update precios-sepa-api --region us-central1 --update-env-vars SENALES_ACTIVAS=1
```

---

## 2. Verificar

```bash
curl https://LA-URL/api/health          # {"status":"ok"}
curl "https://LA-URL/api/canasta?limite=3"
```

Y en el navegador: abrir la URL raíz y recorrer las cinco secciones, incluyendo
recargar la página estando en una sección que no sea la portada (eso ejercita el
fallback a `index.html` que necesita el router del frontend).

Después, los recorridos contra producción (solo lee: sin cuentas, sin fotos y
sin escribir en el servidor):

```bash
cd frontend && npm run e2e:prod
```

Y después, medir la portada (tarda un minuto; solo lee):

```bash
cd frontend && node scripts/medir_portada.mjs
```

Falla si con la API caliente las promos del día tardan más de 2,5 s, o si la
portada descarga algo del mapa. La primera vez en una PC: `npm install` y
`npx playwright install chromium`. Anotar los tiempos en `docs/DECISIONES.md`
si cambiaron.

Y la primera visita, **después de 20 minutos sin tráfico** (así levanta una
instancia nueva; recién desplegado ya hay una arrancada):

```bash
cd frontend && node scripts/medir_portada.mjs --frio
```

Falla si el HTML tarda más de 5 s o las promos del día más de 10 s. El detalle
del arranque queda en los logs:

```bash
gcloud logging read 'resource.type="cloud_run_revision" AND textPayload:"arranque etapa="' --freshness=1h --order=asc --format="value(timestamp,textPayload)"
```

---

## La app de Android (openspec app-nativa)

La app lleva adentro el frontend compilado y llama a la API publicada
(`frontend/.env.app`). La API permite su origen, `https://localhost`.

Hace falta Android Studio con el SDK y **Java 21** (Temurin; el que trae Android
Studio es el 25 y Capacitor no compila con ese: elegirlo como JDK de Gradle o
ponerlo en `JAVA_HOME`). Desde `frontend/`:

```bash
npm run build:app      # compila para la app y la copia a android/
npx cap open android   # abre Android Studio; Run la instala en el telefono
```

- La clave de firma (`*.jks`) y `keystore.properties` no van al repo, que es
  publico. Guardar una copia de la clave fuera de la PC.
- Las apps instaladas quedan con su version: no quitar ni cambiar un endpoint sin
  mirar la ultima version publicada.
- No hay cuenta de Play abierta: se abre solo con el OK de Rodrigo (USD 25).

## Desarrollo local

Nada cambió: el frontend con `npm run dev` y la API con uvicorn. La única
diferencia es que la API ahora vive bajo `/api` también en local, y el cliente
del frontend ya apunta ahí por defecto.

```bash
cd api && ./venv/Scripts/uvicorn.exe main:app --port 8000
cd frontend && npm run dev
```

---

## Qué NO se despliega

La **descarga de SEPA** sigue corriendo en la máquina de Rodrigo, y no es un
descuido: el portal `datos.produccion.gob.ar` responde 403 a los rangos de IP de
datacenter, verificado sobre GitHub Actions y Google. Ver
`.github/workflows/diagnostico_sepa.yml`, que existe para volver a probarlo si
algún día se quiere mover a la nube.
