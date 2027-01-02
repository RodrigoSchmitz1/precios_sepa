# Cómo se curan las promos bancarias

Las promos de bancos y billeteras que muestra Changuito están en
`api/datos/promos_bancarias.json`, cargadas a mano (openspec `promos-bancarias`).
SEPA no las trae, y no hay un dataset oficial. Este documento dice cómo se
mantiene ese archivo.

## Fuentes

La fuente es la página de descuentos de cada súper. MODO sirve como control, para
encontrar lo que falta. **Nunca se usan los datos de Convi ni de otros
agregadores**: sus términos lo prohíben y además no hace falta.

| Cadena | Página | Notas |
|---|---|---|
| Carrefour (Hiper, Market, Express, Maxi) | https://www.carrefour.com.ar/descuentos-bancarios | Se arma con JavaScript. Arriba se elige el formato (`?formato=hyper`, `market`, `express`; por defecto muestra la compra online). Vistas por día y por banco, con vigencia, % y tope |
| Coto | https://www.coto.com.ar/descuentos | Se arma con JavaScript |
| Día | https://diaonline.supermercadosdia.com.ar/medios-de-pago-y-promociones | El % y el banco están en imágenes: hay que leerlas a ojo |
| Jumbo, Disco y Vea | https://www.jumbo.com.ar/descuentos-del-dia | El día va en la URL (`?type=por-dia&day=5` es el viernes). Filtros por día y por banco (vale para las tres) |
| ChangoMás | página de promos bancarias de ChangoMás / MasOnline | A relevar |
| La Anónima | página de promociones de La Anónima | A relevar |
| Cooperativa Obrera | página de beneficios de la Cooperativa | A relevar |
| MODO (control) | https://www.modo.com.ar/promos | Feed estructurado: sirve para cruzar, no como fuente única |

Todas estas páginas necesitan un navegador: leídas sin JavaScript vienen vacías
(comprobado el 27-11-2026).

## Cada cuánto

- **Principio de mes:** carga completa. La mayoría de las promos cambian con el mes.
- **Todos los días:** la revisión parte del informe del vigilante (abajo).
- La app muestra "revisada el …" en cada promo. Que una revisión se atrase es asunto nuestro, no del usuario: no hay cartel en la app. Si la más vieja pasa de 10 días, lo informa `/api/health`.

## La revisión de cada día

A las 9:00 la tarea de Windows "Vigilar promos" abre cada página, la compara con
lo último revisado, deja un informe en
`orquestacion/estado/informes_promos/AAAA-MM-DD.md` y sube a Firestore
(`estado/promos_confirmadas`) la fecha de cada fuente que sigue igual. La API la
usa como fecha de revisión, **sin deploy**.

Cerca de las 9:30 la tarea de Claude "Revisar promos bancarias" te lista lo que
necesita que alguien lo mire: lo que cambió, lo que no se pudo leer y lo que
nunca confirmaste. **Coto no se escanea** (no deja entrar a un navegador
automático y no se esquiva): se mira a mano, y aparece en los pendientes solo si
en el mes nadie la marcó. Contestás "sigue igual" o qué cambió. Si no hay nada, no hay
nada que hacer.

A mano, desde `orquestacion/scripts`:

```powershell
.\venv\Scripts\python.exe vigilar_promos.py --pendientes
```

```powershell
.\venv\Scripts\python.exe vigilar_promos.py --revisado coto
```

- `--revisado` es "lo miré y lo cargado está bien". Vale una página, un grupo
  (`carrefour`, `jumbo`) o `todas`; una que no se pudo leer hay que nombrarla.
- Una fuente empieza a confirmarse sola recién después de que la marcaste una vez.
- **Si cambió:** corregir `api/datos/promos_bancarias.json`, desplegar y
  **después** marcar. Al revés, la app diría "revisada hoy" sobre datos viejos.
- Vencimientos: renovar o cerrar las que vencen.
- Probar el aviso de Windows: `--simular-cambio carrefour-hyper`. Instalar:
  `instalar_vigilancia.ps1` (y `PROMOS_CONFIRMADAS=1` en Cloud Run).

**Qué entra y qué no.** Entran los descuentos y reintegros de bancos y billeteras. No entran las cuotas sin interés (no son un ahorro), los clubes de diarios ni los programas propios de cada cadena (Mi Carrefour, ANSES y similares): pueden sumarse más adelante.

## Qué se anota

Una entrada por promo, con el esquema que valida `api/promos_bancarias.py`:

- `id`: único, por ejemplo `dia-modo-miercoles-2026-12`.
- `cadenas`: los nombres de SEPA, como `"Dia"`, `"Market (Carrefour)"` o `"Jumbo"`. Si la página dice "Carrefour" y vale en todas sus banderas, se listan todas.
- `entidad`: el banco o la billetera, como lo nombra la gente (`"MODO"`, `"Banco Nación"`, `"Mercado Pago"`).
- `medio`: `credito`, `debito`, `qr`, `billetera` o `prepaga`.
- `segmento`: solo si la promo es para un grupo, por ejemplo `"jubilados"` o `"Plan Sueldo"`. Si no, `null`.
- `dias`: en minúscula y sin tilde, como `["miercoles"]`.
- `porcentaje`, `tipo` (`descuento` en caja o `reintegro`) y `canal` (`sucursal`, `online` o `ambos`).
- `tope` en pesos y `tope_periodo` (`compra`, `dia`, `semana` o `mes`). Sin tope, los dos en `null`.
- `compra_minima` en pesos, o `null`.
- `rubros`: solo si la promo vale para algunos rubros, por ejemplo `["Galletitas", "Gaseosas"]`. Si no, `null`.
- `acumula`: `si`, `no` o `no_se_sabe`, según si se suma a las promos de góndola. Ante la duda, `no_se_sabe`.
- `vigente_desde` y `vigente_hasta` (AAAA-MM-DD). Si la página no dice hasta cuándo, el último día del mes, y el informe del vigilante la avisa 3 días antes.
- `fuente`: la URL exacta de la página de donde salió.
- `revisada`: el día en que se miró la página.
- `nota`: opcional, con palabras propias y pocas.
- `acreditacion_dias`: opcional, solo en reintegros, `[minimo, maximo]` en días corridos según las bases ("se acredita dentro de los 7 días hábiles" se carga como `[7, 10]`, para cubrir los fines de semana). Sin dato, la app dice "10 a 30 días".

### Topes que la app descuenta sola

Con los gastos que el usuario anotó diciendo con qué pagó, la app calcula cuánto le queda del tope de cada promo con `tope_periodo` `dia`, `semana` (de lunes a domingo) o `mes` (openspec tope-restante-y-reintegro-esperado). Cada gasto guarda el `id` de la promo que usó, así que dos límites conocidos:

- **Topes compartidos entre promos.** Si una entidad tiene un solo tope que abarca varias entradas del archivo (por ejemplo, súper y comercios de cercanía), la app los cuenta por separado y el tope que queda sale alto.
- **El `id` cambia con el mes.** Una semana que cruza el cambio de mes cuenta aparte los gastos con el `id` de cada mes.

## Qué no se copia

- **Ningún texto legal**, ni entero ni en partes. Solo los hechos: %, días, topes, fechas.
- **Ninguna imagen** de las cadenas o de los bancos.
- **Nada de otros agregadores** (Convi, notas de medios). Los medios sirven solo para enterarse de que algo cambió; el dato se toma de la página de la cadena.

## Cuando una promo ya no aparece

Si en la revisión del día una promo cargada ya no figura en la página de la cadena, se
cierra: `vigente_hasta` pasa a ser ese día. No se borra enseguida, así queda en
el historial de git. Las vencidas de más de un mes se pueden borrar en la carga
de principio de mes.

## Antes de commitear

```
cd api
SIN_BIGQUERY=1 venv/Scripts/python.exe -m unittest test_promos_bancarias -v
```

El test `test_el_archivo_curado_es_valido` falla si falta un campo, si una cadena
está mal escrita, si el porcentaje está fuera de rango, si la vigencia está al
revés o si la fecha de revisión está en el futuro.

## Lo que viene

- Extraer las promos solas al archivo. El vigilante abre las páginas una vez por
  día y solo compara; el robots.txt de los cuatro sitios no prohíbe esas páginas
  (13-12-2026). Falta leer los términos de cada sitio y consultarlo legalmente.
- Cuánto tope te queda este mes, usando Mis gastos (con qué pagaste cada ticket).

## El aviso de promo bancaria en Google Cloud

Creado el 01-01-2027 (openspec `aviso-de-promo-bancaria`). Todo en
`proyecto-precios-504221`. Con un solo proyecto en la cuenta de facturación, entra
en lo gratis: 1 de 3 tareas de Cloud Scheduler y 2 de 6 versiones de secretos.

Antes de crear algo, contar de nuevo:

```powershell
gcloud scheduler jobs list --location us-central1 --project proyecto-precios-504221
```

```powershell
gcloud secrets list --project proyecto-precios-504221
```

### Las claves (una sola vez)

La privada va directo a Secret Manager, sin pantalla ni archivos. Si se cambia,
todos tienen que activar de nuevo.

```powershell
api\venv\Scripts\python.exe orquestacion\scripts\crear_claves_de_aviso.py
```

La cuenta de Cloud Run lee ese secreto y ningún otro permiso nuevo:

```powershell
gcloud secrets add-iam-policy-binding avisos-vapid-privada --project proyecto-precios-504221 --member="serviceAccount:dbt-788@proyecto-precios-504221.iam.gserviceaccount.com" --role=roles/secretmanager.secretAccessor
```

### La identidad y la tarea

La identidad no tiene ningún rol: solo sirve para que la API reconozca a la tarea.

```powershell
gcloud iam service-accounts create avisos-disparo --project proyecto-precios-504221 --display-name="Disparo del aviso de promo (sin permisos)"
```

```powershell
gcloud services enable cloudscheduler.googleapis.com --project proyecto-precios-504221
```

```powershell
gcloud scheduler jobs create http avisos-promo-diario --project proyecto-precios-504221 --location us-central1 --schedule "0,30 9 * * *" --time-zone "America/Argentina/Buenos_Aires" --uri "https://precios-sepa-api-ibeev6okbq-uc.a.run.app/api/avisos/enviar" --http-method POST --oidc-service-account-email avisos-disparo@proyecto-precios-504221.iam.gserviceaccount.com --oidc-token-audience "https://precios-sepa-api-ibeev6okbq-uc.a.run.app"
```

```powershell
gcloud scheduler jobs pause avisos-promo-diario --project proyecto-precios-504221 --location us-central1
```

Queda pausada hasta que la prueba en el iPhone salga bien. Pausada no se puede
disparar: para un envío a mano se reanuda, se corre y se vuelve a pausar, lejos de
las 9:00 y 9:30. Avisa solo si la promo elegida cae ese día.

```powershell
gcloud scheduler jobs resume avisos-promo-diario --project proyecto-precios-504221 --location us-central1
```

```powershell
gcloud scheduler jobs run avisos-promo-diario --project proyecto-precios-504221 --location us-central1
```

```powershell
gcloud scheduler jobs pause avisos-promo-diario --project proyecto-precios-504221 --location us-central1
```

### Las variables de Cloud Run

Siempre con `--update-env-vars` y `--update-secrets`: `--set-*` borra las otras.

```powershell
gcloud run deploy precios-sepa-api --source . --project proyecto-precios-504221 --region us-central1 --no-traffic --tag avisos --update-env-vars "AVISOS_PROMOS=prueba,AVISOS_VAPID_PUBLICA=BLyb8csYRsrWrFeU3kKjuB4e6UXfmJAwiobDzELc9rkzfu9I_yFaoipH1MKV6w-kKlCGP7dpv9K7dMZOFylYcBE,AVISOS_VAPID_SUB=https://precios-sepa-api-ibeev6okbq-uc.a.run.app,AVISOS_IDENTIDAD=avisos-disparo@proyecto-precios-504221.iam.gserviceaccount.com,AVISOS_AUDIENCIA=https://precios-sepa-api-ibeev6okbq-uc.a.run.app" --update-secrets "AVISOS_VAPID_PRIVADA=avisos-vapid-privada:latest"
```
