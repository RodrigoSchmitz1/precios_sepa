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
- La app muestra "revisada el …" en cada promo. Si la revisión más vieja tiene más de 10 días, dice además "Promos revisadas hace N días" y `/api/health` lo informa.

## La revisión de cada día

A las 9:00 la tarea "Vigilar promos" de la notebook de ingesta abre cada página,
compara con lo último revisado y deja un informe en
`orquestacion/estado/informes_promos/AAAA-MM-DD.md`. Si hay algo para mirar,
además muestra una notificación de Windows. El vigilante **solo avisa**: no toca
el archivo de promos, no commitea y no despliega.

1. Abrir el informe de hoy.
2. **Cambió:** abrir solo esa página (el informe muestra qué líneas cambiaron),
   corregir `api/datos/promos_bancarias.json` y marcar la revisión.
3. **No se pudo leer:** mirarla a mano en Chrome. Coto no deja entrar a un
   navegador automático (13-12-2026), así que figura acá todos los días y hay que
   mirarla a mano; no se intenta esquivar el bloqueo. Si le pasa a otra página
   dos días seguidos, revisar también el selector en `vigilar_promos.py`.
4. **Vencimientos:** renovar o cerrar las que vencen.
5. **Sin cambios en todas y nada por vencer:** ese día no hay que hacer nada
   (salvo Coto, mientras no se pueda leer).

Para marcar la revisión, desde `orquestacion/scripts`:

```powershell
.\venv\Scripts\python.exe vigilar_promos.py --revisado carrefour-hyper
```

En vez de una página vale un grupo (`carrefour`, `jumbo`) o `todas`. Marcar no
cambia el campo `revisada` del archivo: ese lo pone quien corrige, y la app recién
lo ve con un deploy. **Si nada cambia, `revisada` no se mueve sola** y pasados 10
días la app avisa: hay que actualizar la fecha de lo que se confirmó y desplegar.

Otros comandos: `python vigilar_promos.py` (chequear ahora) y
`--simular-cambio carrefour-hyper` (probar el aviso sin tocar el estado). La tarea
se instala con `instalar_vigilancia.ps1`.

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
