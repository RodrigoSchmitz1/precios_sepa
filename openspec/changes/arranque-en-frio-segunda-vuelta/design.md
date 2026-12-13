# Design

## Context

Medido en producción el 13-12, primera visita a la revisión 00084:

| Desde que se importa el código | s |
|---|---|
| imports | 4,2 |
| servidor listo | 4,5 |
| índice del mapa (incluye leer 3 mil y 75 mil filas: 1,7 + 1,9) | 9,2 |
| vidriera nacional | 11,2 |

Antes de eso, ~1,1 s de la plataforma. El servidor contestó `/` en 5,5 s y el
navegador lo vio a los 8,3 s.

En local (`-X importtime`), `import main` son 1,4 s: `fastapi` 0,5,
`google.cloud.bigquery` 0,44, `api_core` 0,14. `uvicorn` + `starlette` solos,
0,34 s. Armar el índice del mapa, 1,2 s; la vidriera, 1,0 s.

El servicio ya tiene `startup-cpu-boost`. `min-instances` queda fuera por costo.

## Goals / Non-Goals

**Goals:** HTML en frío < 5 s; acercar las promos a 10 s con cambios sin costo.

**Non-Goals:**
- `min-instances`, pings programados o `--no-cpu-throttling`.
- Reescribir los índices o cambiar los marts.
- Guardar datos armados en Cloud Storage sin el OK de Rodrigo (ver D4).

## Decisions

### D1. Entrada liviana delante de la API
Un módulo de entrada (`api/entrada.py`) que importa solo starlette, abre el
puerto y atiende el HTML y los estáticos. Importa `main` en un hilo; cuando
termina, delega **todos** los pedidos a `main.app`, que sigue siendo la única
definición de la API y sus middlewares. Mientras tanto, `/api` espera el evento
sin ocupar hilos del servidor. El precalentado y el vaciado de señales al
apagar, que hoy están en el ciclo de vida de `main`, los dispara la entrada.
- El HTML, la tarjeta para compartir y los encabezados de caché salen a un
  módulo que usan las dos, para no tener la regla en dos lugares.
- Alternativa: diferir `bigquery` y `fastapi` dentro de `main`. Descartada: las
  rutas y los modelos se declaran al importar.
- `uvicorn main:app` sigue funcionando para desarrollo y tests.

### D2. Deploy sin tráfico y comprobación antes de pasarlo
Con D1, el chequeo TCP de Cloud Run pasa aunque `main` no importe. Un chequeo
HTTP contra `/api/health` no sirve: retendría las visitas hasta que la API
cargue, que es lo que se quiere evitar. Entonces: `gcloud run deploy
--no-traffic --tag nueva`, pedir `/api/health` a la URL etiquetada y recién
`update-traffic --to-latest`. Además, si el import falla, el proceso sale.

### D3. Leer las dos tablas del mapa a la vez
Las lecturas de `mart_mapa_sucursales` y `mart_mapa_promos` son espera de red.
Mientras un hilo trae las sucursales (3 mil filas), se abre la lectura de las
promos y llega su primer lote; el resto de las promos sigue entrando de a un
lote mientras se arma el índice. No se juntan las 75 mil filas en memoria.

### D4. Guardar el índice armado: solo se propone
Si después de D1 y D3 las promos siguen sobre 10 s, el resto es leer y armar en
cada instancia. Guardarlo en Cloud Storage lo evitaría (~5 s hoy), pero suma un
bucket, permisos e invalidación por fecha de los datos. Se presenta a Rodrigo
con la medición y, si acepta, se actualiza este change antes de implementarlo.

## Risks / Trade-offs

- [Una revisión rota recibe tráfico] → D2.
- [El import en segundo plano compite con servir la página] → medir; son pocos
  archivos chicos.
- [Sin pedidos en curso la CPU se recorta y la carga se frena] → pasa hoy
  también; el navegador pide la API enseguida después del HTML.
- [Las promos casi no mejoran] → está dicho en la propuesta; D4 es la salida.

## Migration Plan

Deploy como en D2, con el OK de Rodrigo. Volver atrás: pasar el tráfico a la
revisión anterior.
