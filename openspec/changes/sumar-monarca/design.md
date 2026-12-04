# Design

## Context

La tubería quedó así después de `sumar-mayoristas`:

- **Ingesta local en la notebook**: `ingesta_local.ps1` corre `ingesta_backfill.py`.
  - Por cada fecha que falta, `procesar_fecha` baja minoristas y mayoristas y llama a `cargar_datos.py`.
  - Si mayoristas falla, se anota y minoristas se carga igual.
  - Al final ajusta la retención de los crudos con `tablas_con_retencion` y dispara dbt.
- **Crudos**:
  - `sepa.productos` y `sepa.productos_mayoristas` tienen las mismas 13 columnas STRING;
  - están particionados por `fecha_datos` y se cargan con `WRITE_TRUNCATE` por partición.
- **dbt**:
  - la macro `crudo_productos()` une los dos crudos detrás de `var("mayoristas_activos")`;
  - `fechas_a_calcular(..., fuente_extra=)` recalcula una fecha cuando la partición de la otra fuente es más nueva que la del destino;
  - las dimensiones salen de `sepa.sucursales` y `sepa.comercio`, que vienen de los CSV de SEPA, más los seeds `mapeo_cadenas.csv` (nombre, formato, `informe_diario`) y `coordenadas_sucursales.csv`.
- **Unidades**: `stg_productos` ya reconoce `GR`, `KG`, `ML`, `LT`, `CC` y `UNI`. Si la presentación es `1 UNI`, lee el tamaño de la descripción.

La API de Monarca está relevada en proposal.md. Los detalles que pesan en el diseño:

- cada producto trae `barcode`, `description`, `brand`, `presentation`, `price` y `promotions[]`;
- cada promo trae `type`, `fromDate` y `dateTo` (`dd/mm/aaaa hh:mm:ss`), `unitPrice`, `totalPrice` y `content`;
- `unitPrice` ya es el precio por unidad cumpliendo la condición en los 4 tipos: en NxM 3x2, $1.932,67 sobre $2.899;
- hay una excepción: en `PXQ` (precio especial), `unitPrice` es el precio de lista y el precio de promo es `totalPrice`.

## Goals / Non-Goals

**Goals:**
- Monarca con el mismo grano que una cadena de SEPA (producto, sucursal y día), para que dbt, la API y la app no necesiten reglas propias.
- Que la ingesta de la tienda online y la de SEPA sean independientes: una falla de un lado no tumba al otro.
- Que sumar otra tienda online después sea agregar su lector y sus filas de seed, sin tocar dbt.

**Non-Goals:**
- Un scraper genérico de HTML: solo se leen APIs JSON públicas que usa la misma tienda.
- Precios distintos por sucursal: la tienda tiene un solo precio.
- Recuperar días pasados: la API solo da el precio de hoy.

## Decisions

### 1. Un crudo hermano `sepa.productos_tiendas_online`

- **Esquema:** las 13 columnas de `sepa.productos`, más `cadena_online` (`monarca`) y `descargado_en` (TIMESTAMP de la descarga).
- **Partición y carga:** partición por `fecha_datos`, misma retención y `WRITE_TRUNCATE` de la partición.
- **Por qué aparte:** por la misma razón que mayoristas. Cada fuente reemplaza su día sin pisar a la otra.
- **Por qué no un crudo por tienda:** un solo crudo para todas las tiendas online deja una sola rama en `crudo_productos`. Cada tienda nueva es filas nuevas, no una tabla nueva.

### 2. A qué fecha va la descarga

La descarga se carga en la partición de la **fecha más nueva que tiene `sepa.productos`** al terminar la carga de SEPA de esa corrida. No va a la fecha del reloj.

- **Por qué:** los marts toman el último día de SEPA. Si Monarca cayera en una fecha más nueva, nadie la leería. Si cayera en una más vieja, quedaría afuera del último día.
- **Cuándo se baja:** solo en la corrida que carga un día nuevo de SEPA, o si al último día le falta Monarca porque su descarga falló. No en cada reintento de la tarea programada: cada carga dispara dbt, y dbt es lo que gasta cuota. Como SEPA publica todos los días, en la práctica se actualiza una vez por día. (Ajustado al implementar, 04-12.)
- **Recálculo:** `fechas_a_calcular` ve que la partición de tiendas online es más nueva que la del destino y recalcula. Para eso, `fuente_extra` pasa a aceptar una lista (mayoristas y tiendas online), sin cambiar el comportamiento con una sola fuente.
- **Alternativa descartada:** cargar con la fecha del reloj y arrastrar el último precio en dbt. Suma una regla de arrastre nueva para una sola fuente.

### 3. `descargar_monarca.py`: descarga, validación y conversión

- **Descarga:**
  - pide `page=0..totalPages-1` con `size=1000`, una página cada 2 segundos;
  - usa un User-Agent genérico, con 3 reintentos y timeout de 60 s;
  - deja la respuesta cruda en `tiendas_online/monarca/AAAA-MM-DD/` (gitignored) para depurar, y la borra a los 7 días.
- **Validación**, antes de convertir:
  - campos obligatorios: `barcode`, `price` y `description`;
  - `totalElements` tiene que coincidir con lo bajado;
  - la cantidad con EAN tiene que ser al menos el 80% de la última descarga buena, que se guarda en `tiendas_online/monarca/ultima_buena.json`.

  Si algo falla, sale con un código propio y escribe el motivo. No se carga nada.
- **Conversión**, función pura y testeada:
  - **EAN:** queda si tiene 8 o 13 dígitos y no empieza con 0 ni con 2;
  - **descripción:** `description` tal como viene. La marca va aparte en `productos_marca`, como en SEPA;
  - **presentación:** se lee con la regex `^\s*([\d.,]+)\s*(grs?|kg|ml|cc|lts?|uds?|mts?)$`;
    - `grs` y `gr` → `GR`; `kg` → `KG`; `ml` y `cc` → `ML`; `lt` y `lts` → `LT`;
    - `uds`, `mts` y lo que no se reconoce → `1 UNI`, para que `stg_productos` lea el tamaño de la descripción;
    - la coma decimal se pasa a punto;
  - **promos:** solo las vigentes al momento de la descarga, en hora de la Argentina;
    - el precio es `totalPrice` si el tipo es `PXQ`, y `unitPrice` en los demás;
    - la leyenda es `content`;
    - se toman las dos primeras en el orden de la API;
    - una promo que no baja el precio de lista se descarta.
- **Salida:** se replica cada fila en las 4 sucursales del seed. El script lee las sucursales del seed, así que no hay una segunda lista que se pueda desincronizar.

### 4. Identidad: `id_comercio` 9001 y seeds

- **`mapeo_cadenas.csv`:** suma la columna `origen` (`sepa` por defecto, `tienda_online`) y la fila `9001,1,Monarca,supermercado,false,tienda_online`. Va con `informe_diario` en false, como La Agrícola Regional: no es una cadena nacional que informe todos los días.
- **Seed nuevo `sucursales_tiendas_online.csv`:** las columnas de `sepa.sucursales` que usan las dimensiones (id, nombre, tipo, dirección, localidad, provincia `AR-B`, coordenadas y horarios), más la fuente.
  - Las coordenadas de las 4 sucursales se buscan una vez con Nominatim y se revisan a mano, como las de Makro. Tienen que estar a menos de 0,05° del centro de Tandil.
- **Dimensiones:** `stg_sucursales` y `stg_comercio` unen el seed con la fuente de SEPA antes de limpiar. Lo hacen solo con el interruptor encendido.
- **Choque de números:** `cargar_datos.comercios_repetidos` suma un control que falla si SEPA publica un `id_comercio` mayor o igual a 9000.
- **Alternativa descartada:** escribir las sucursales de Monarca en `sepa.sucursales` desde la ingesta. Mezclaría la foto anterior de SEPA y la detección de cambios vería altas y bajas falsas.

### 5. dbt: una rama más en `crudo_productos`

- La rama de tiendas online va detrás de `var("tiendas_online_activas")`, con `es_mayorista = FALSE`.
- `stg_comercio` expone `origen`, que llega al `formato` y al nombre que ya leen los marts.
- Como el formato es `supermercado`, Monarca entra solo en Mismo producto, Tu canasta, Más barato, las promos y el mapa. No hace falta otra exclusión.
- **Inflación:** el índice compara cada cadena contra sí misma con su historia, y una cadena sin día anterior no aporta. Un test verifica que el índice no cambia al encender el interruptor.
- **Test nuevo** `sin_tiendas_online_con_el_interruptor_apagado.sql`, sobre el modelo del de mayoristas.

### 6. API y app

- **API:** la API ya lee `mapeo_cadenas` por los marts. `origen` llega a `mart_mapa_sucursales` y la API expone las cadenas de tienda online en `/api/cadenas/origen`, que el frontend pide una vez. (Ajustado al implementar, 04-12: el diseño original sumaba `origen` a cada respuesta donde va `formato`; con una lista de una o dos cadenas, un endpoint propio no cambia el formato de cinco respuestas.)
- **Frontend:** un helper `textoOrigen(origen)` en un solo lugar. Con `tienda_online` agrega "precio de su tienda online" debajo del precio, en:
  - el detalle del producto;
  - la fila de la cadena en Tu lista;
  - la tarjeta de promo.
- **Carrito:** `SITIO_DE_CADENA` no incluye Monarca, así que "Llevá tu compra" no lo ofrece. No hay que tocarlo.

### 7. Orden de despliegue

1. dbt con el interruptor apagado, que no cambia ningún mart.
2. Ingesta, que empieza a llenar el crudo.
3. API y frontend con `origen`.
4. Interruptor encendido.

Cada paso con el OK de Rodrigo.

## Risks / Trade-offs

- **[Monarca cambia o cierra la API]** → la validación corta antes de cargar y el día anterior sigue en el crudo hasta que vence. A los 3 días sin descarga buena, Monarca sale sola de los marts. El log lo dice cada día.
- **[Monarca pide que no lo leamos]** → se apaga el interruptor y se saca el paso de la ingesta. Antes de encenderlo, se recomienda escribirles. Eso queda en manos de Rodrigo.
- **[El precio online difiere del de góndola]** → la app lo dice junto a cada precio. Se puede comparar con un ticket de Monarca leído con Mis gastos.
- **[Promos online que no valen en el local]** → se muestran con la misma aclaración de origen.
- **[Una presentación mal leída arruina el precio por kilo]** → si no se reconoce, se usa `1 UNI` y se lee el tamaño de la descripción. Se mide cuánto se reconoce y se anota.
- **[Carga en la partición de otra fecha]** → `descargado_en` guarda cuándo se bajó, para auditar.
- **[Costo]** → ~28 mil filas por día, menos de 5 MiB en el crudo. Las consultas de dbt suben en proporción, casi nada. Se mide con `JOBS_BY_PROJECT` el día antes y la semana después de encender el interruptor.

## Migration Plan

1. `cargar_datos.py` crea `sepa.productos_tiendas_online` si no existe.
2. Se corre la ingesta a mano y se verifica:
   - unas 7.000 filas por sucursal;
   - 4 sucursales;
   - la proporción de presentaciones reconocidas;
   - las promos contra la web.
3. Se despliega dbt con `tiendas_online_activas: false` y se verifica que los marts no cambian.
4. Con el OK de Rodrigo, se despliegan la API y el frontend, se enciende el interruptor y se revisan Tandil en Mismo producto y Tu lista, el mapa y el índice.
5. **Vuelta atrás:** se apaga el interruptor. En la corrida siguiente, los marts vuelven a ser solo SEPA.
