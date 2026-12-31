# Changuito

**Más changuito por la misma plata.** Una app web para celular que dice dónde
conviene hacer la compra: ofertas cerca, tu lista cotizada súper por súper, el
carrito ya cargado en la web del súper, tus gastos del mes y lo que comés. Los
precios salen de los datos oficiales del programa SEPA de la Secretaría de
Comercio y se actualizan con un pipeline diario.

### [Abrir la app →](https://precios-sepa-api-803135877045.us-central1.run.app)

| Inicio | Ofertas cerca | Mi compra |
|---|---|---|
| [![Inicio: la oferta del día en tu barrio y la promo bancaria de hoy](docs/img/app-inicio.png)](https://precios-sepa-api-803135877045.us-central1.run.app) | [![Ofertas de los súper cercanos, por rubro](docs/img/app-ofertas.png)](https://precios-sepa-api-803135877045.us-central1.run.app/ofertas) | [![Mi compra: qué súper conviene para tu lista](docs/img/app-lista.png)](https://precios-sepa-api-803135877045.us-central1.run.app/lista) |

| Gastos del mes (con datos de ejemplo) | Fitness | Más barato |
|---|---|---|
| [![Gastos: lo gastado y lo ahorrado en el mes](docs/img/app-gastos.png)](https://precios-sepa-api-803135877045.us-central1.run.app/gastos) | [![Fitness: comidas del día con un ayudante](docs/img/app-fitness.png)](https://precios-sepa-api-803135877045.us-central1.run.app/fitness) | [![Más barato: la cadena que gana en más categorías](docs/img/app-mas-barato.png)](https://precios-sepa-api-803135877045.us-central1.run.app/quien-gana) |

<sub>Capturas de la versión publicada, con Palermo como zona de ejemplo (31/12/2026).</sub>

## En 30 segundos

- **Qué es.** Un producto de datos de punta a punta: ingesta, transformaciones
  con dbt sobre BigQuery, API y app en producción. Empezó como un sitio de
  consulta de precios y hoy es una app para hacer las compras.
- **Números que resisten una segunda mirada.** El dato de origen tiene trampas
  que dan un número publicado equivocado sin que nada falle. Abajo están las
  principales; el detalle, en [DECISIONES.md](docs/DECISIONES.md).
- **Calidad verificable.** Casi 3.000 tests de código, tests de datos en dbt y
  una auditoría con agentes que intenta refutar cada hallazgo:
  [calidad](#calidad).
- **BigQuery a costo cero, por diseño.** Lo que hace el visitante no dispara
  consultas: [costo](#costo).

## Qué se puede hacer hoy

| | |
|---|---|
| **Ofertas cerca** | Las ofertas de las sucursales de tu barrio, por rubro y sobre un mapa, y con qué banco o billetera conviene pagar hoy |
| **Mi compra** | Armás la lista escribiendo, dictando o escaneando el código. Dice qué súper conviene, qué falta en cada uno y cuánto ahorrás cambiando un producto |
| **Terminar la compra** | Lleva la lista con el carrito ya cargado a Carrefour, Día, ChangoMás, Comodín o Toledo |
| **Gastos y tarjetas** | Lo que gastaste y ahorraste en el mes, presupuesto, cuotas de la tarjeta y lo que viene en la semana |
| **Fitness** | Registro de comidas y peso, con metas, consejos que salen de lo anotado y cuánto cuesta lo que comés |
| **Más barato** | Qué cadena gana en cada categoría, comparando productos idénticos |
| **El mismo producto** | Cuánto cuesta el mismo código de barras en cada cadena y su historia de precio |
| **Inflación** | Cuánto subieron los precios en el mes y cuántos puntos aporta cada categoría |

## En qué está el desarrollo

A diciembre de 2026. Lo de abajo tiene código escrito y **todavía no está
abierto al público**:

- **Lectura de tickets por foto:** carga sola los gastos y compara lo que
  pagaste con los otros súper de tu zona.
- **Cuentas, lista en vivo y gastos compartidos** entre los teléfonos de un
  hogar: en prueba con pocas cuentas.
- **Comunidad con desafíos de marcas** y puntos.
- **App para Android** (Capacitor): anda en el emulador, falta probarla en
  teléfono.

Cada función se escribe primero como propuesta, diseño y requisitos con
[OpenSpec](openspec/), y se archiva al terminarla: las especificaciones vigentes
están en [openspec/specs](openspec/specs/). El desarrollo es con Claude Code.

## Arquitectura

```
Portal SEPA ──> Ingesta local ──> BigQuery ──> dbt ──────> FastAPI + React
 (datos.gob)     (Python)          (crudo)    (30 modelos)   (Cloud Run)
                     │                ▲                          │
                     └── dispara ─────┘                          ├── Gemini (dictado)
                         GitHub Actions (y un cron de respaldo)  └── Firebase (cuentas)
```

Son unos 14 millones de precios por día. La descarga corre en una máquina de
casa porque el portal de SEPA bloquea las IP de datacenter (se verificó contra
GitHub Actions y Colab). Cuando la ingesta carga una fecha nueva, dispara la
transformación en GitHub Actions; si faltan tres días seguidos, falla y avisa
por mail. La API lee los marts con la Storage Read API, que no gasta cuota, y busca en memoria. Más
detalle en [ingesta y orquestación](docs/DECISIONES.md#ingesta-y-orquestación).

## Las decisiones que importan

**Una cadena entera puede informar mal un precio.** FANTA Zero 1,75 L figuraba a
$309 en una cadena con 31 sucursales, cuando las otras diez la cobraban unos
$5.000. "El mismo producto" lo titulaba como 1.579% de diferencia, y de los 12
destacados de ese día, los 12 eran errores de la fuente. Los controles miraban
la coherencia de cada cadena consigo misma, justo lo que este error no rompe.
Ahora cada precio se contrasta contra la mediana entre empresas. Revisando el
resto del sitio apareció la regla general: lo que agrega resiste los errores de
la fuente; lo que titula con un extremo, no.

**La inflación daba 0,00%.** Restar el precio mediano de dos fechas mezclaba
cambios de precio con cambios de surtido: "Bazar y hogar" en Disco subía 75%
sin que ningún precio se moviera. Se pasó a un índice encadenado sobre los
productos presentes en ambas fechas. El primer estimador, la mediana, daba
0,00% en 563 de 564 series, porque el 97,9% de los productos no cambia de un
día al otro. Con la media geométrica (Jevons) son 201 series con variación real.
Y el índice no medía los básicos: exigía 20 productos de la gama económica por
cadena, y azúcar, aceite o leche tienen pocos. Ahora usa todas las gamas, pide
10 productos y se publica por mes; la canasta pasó de 24 a 32 categorías con
índice, y un test avisa si vuelve a bajar.

**Se perdieron datos con el pipeline en verde.** La ingesta dejó de correr cinco
días y el test que debía avisar comparaba los históricos contra los marts, que
tampoco avanzaban. El backfill decía "Cargadas" mientras BigQuery expiraba esas
fechas en menos de un minuto. Ahora el atraso se mide contra el calendario y la
ingesta verifica que lo que cargó siga existiendo.

**Un maple de huevos contaba como un huevo.** Muchas cadenas informan el paquete
entero como "1 unidad": el huevo premium costaba $2.250, y en la canasta la
línea de toallitas sumaba unos $250.000. La cantidad se lee de la descripción ("X 30 UNI", "MAPLE") y lo
que no dice cuántas piezas trae no tiene precio por pieza: no se inventa.

**La IA interpreta, el código cuenta.** Tu canasta le pedía a Gemini que armara
la canasta ajustando la del INDEC, y fallaba distinto en cada corrida. Ahora el
modelo sólo devuelve lo que depende del texto (cuántas personas, qué no
consumen, qué sube o baja) y la canasta la arma el código, con un test contra la
tabla del INDEC.

Hay nueve casos más del mismo tipo (comparar cosas que no son comparables) y
también la historia de una sección que se retiró porque el dato no podía
responder lo que prometía: [DECISIONES.md](docs/DECISIONES.md).

## Calidad

- **dbt:** tests genéricos, 24 singulares y 32 unitarios. Los singulares cubren
  lo que sólo se ve en el resultado agregado: que la carne no mezcle otras
  carnes, que la gama económica no salga más cara que la media, que el crudo no
  se atrase respecto del calendario.
- **Python:** 1.063 tests sobre la API y la ingesta, sin BigQuery.
- **Frontend:** 1.911 tests (Vitest) y recorridos en navegador con Playwright.
- **CI:** todo lo que no necesita BigQuery corre en cada push.
- **Auditoría con agentes:** `/auditar` en Claude Code lanza tres auditores en
  paralelo (datos, coherencia entre secciones, frontend) y un cuarto que
  intenta refutar cada hallazgo grave antes del informe. Comparten un
  [protocolo](.claude/auditoria/protocolo.md): sólo cuenta lo que tiene
  evidencia, y ninguna consulta a BigQuery corre sin dry run ni tope de bytes.
  La [primera](docs/auditorias/INFORME_2026-10-28.md) encontró que el índice de
  inflación contaba como mercado a dos empresas con cuatro banderas, y que el
  "precio típico" no era la mediana.

## Costo

El procesamiento y el almacenamiento de datos entran en el nivel gratuito de
BigQuery (1 TiB de consultas y 10 GB por mes).

Las decisiones que lo hacen posible: el crudo se carga con load jobs y las
particiones se copian con copy jobs, que no consumen cuota. Los marts recalculan
sólo las fechas que faltan, y los buscadores filtran en el navegador en vez de
consultar la base. Una cuota diaria a nivel proyecto pone un tope duro al
consumo. Cada ahorro, medido: [costo](docs/DECISIONES.md#costo).

## Correrlo

Ver [DEPLOY.md](DEPLOY.md) para el despliegue. Para desarrollo:

```bash
# API (lee BigQuery: necesita credenciales, ver DEPLOY.md)
cd api && python -m uvicorn main:app --port 8000

# Frontend
cd frontend && npm run dev

# Tests
cd frontend && npm test
cd frontend && npm run e2e
cd api && SIN_BIGQUERY=1 python -m unittest discover -p "test_*.py"
```

Las transformaciones (`dbt run` y después `dbt test`) leen BigQuery y consumen
cuota: corren en el pipeline, no hace falta correrlas a mano.

## Limitaciones conocidas

- **La cobertura fuera de CABA es más fina.** CABA tiene 71 barrios con 13,2
  sucursales promedio; el resto del país, 459 localidades con 3,4. Cuando una
  categoría no tiene precio local se usa la mediana provincial, y el sitio lo
  marca.
- **La clasificación la hace un modelo de lenguaje** y falla donde hace falta
  conocer la marca: "Bondiola LÁBRATTO PZA", un fiambre, cae en Cerdo. Un test
  vigila que Carne vacuna y Pollo no tengan más de 2% de productos ajenos.
- **Algunas cadenas tienen precios sistemáticamente fuera de mercado en una
  categoría** (Dia en Gaseosas, por ejemplo), replicados en cientos de
  sucursales. Parece un error del maestro de precios de la cadena; se documenta
  en vez de presentarlo como dato confiable.
- **El histórico es corto.** Arranca el 7 de septiembre de 2026 y tiene huecos.
- **Depende de lo que cada cadena informe a SEPA.** Coto, por ejemplo, no
  aparece desde el 20 de diciembre de 2026; la app lo avisa.

## Stack

BigQuery · dbt · Python (FastAPI) · React + TypeScript + Tailwind · Leaflet ·
Capacitor · Firebase · Gemini · Docker · Cloud Run · GitHub Actions
