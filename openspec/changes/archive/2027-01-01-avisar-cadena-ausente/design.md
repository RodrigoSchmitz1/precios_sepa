## Context

`mart_mismo_producto` arrastra el precio de una cadena hasta `dias_maximos_arrastre` (2) días. Pasado eso no queda ninguna fila suya, así que la API, que arma el aviso mirando `fecha_precio` en ese mart, no puede saber que existe. `int_precio_producto_cadena` retiene 7 días; la única memoria permanente son los históricos.

## Goals / Non-Goals

**Goals:** que una ausencia corta no saque a la cadena; decir qué cadena falta y desde cuándo; fallar una vez por ausencia; una sola regla que leen el sitio y el control.

**Non-Goals:** mostrar precios pasado el tope, aviso por zona, Tu lista, tocar `MismoProductoPage`.

## Decisions

**0. Tope de 7 días.** Medido en Coto (ver proposal): a 7 días cambia el 7 % de los precios. Se descartan 10 días (9,2 %).
- `dias_maximos_arrastre` y `dias_maximos_arrastre_mayorista` quedan en 7. El mart abre la ventana con el mayor de los dos y no limita a los mayoristas dentro de ella, así que el de supermercados no puede superar al de mayoristas.
- `int_precio_producto_cadena` retiene 14 días (tope más margen para corridas atrasadas y días sin publicar), igual en `RETENCION_MINIMA_POR_TABLA`. Son unos 30 MB por día.
- El aviso general de arrastre deja de mostrarse; la fecha por fila del detalle queda.

**1. Un modelo incremental, `historico_cadenas_ausentes`.** Una fila por (`cadena`, `ultimo_precio`), con `fecha_datos` (último día en que se confirmó ausente) y `detectada_el`. Estrategia `merge`, con `merge_exclude_columns=['detectada_el']`. Las ausentes de hoy son las filas con `fecha_datos` igual al último día.
- La última fecha de cada cadena sale de `historico_quien_gana` (permanente, sin arrastre, sale de la misma intermedia que el mart), mirando 30 días.
- Ausente: `DATE_DIFF(último día, último precio) > dias_maximos_arrastre`, en días de calendario, igual que el mart.
- Los nombres se cruzan con el seed `mapeo_cadenas` (`formato != 'mayorista'`, `origen = 'sepa'`). No con `stg_comercio`, que puede no tener ya a la cadena ausente. Así una cadena renombrada no aparece como ausente.

**2. El control lee ese modelo.** `tests/cadena_paso_el_tope.sql` devuelve las filas con `detectada_el = fecha_datos = último día` de cadenas con `informe_diario`. Volver a correr el mismo día vuelve a fallar; un día nuevo, no.
- Alternativa descartada: un test sin estado que falle "el día que cruza el tope". El pipeline procesa hasta 4 fechas juntas y SEPA publica con huecos, así que el día del cruce se puede saltear.
- Alternativa descartada: una lista de ausencias ya vistas en una variable. Hay que acordarse de editarla.

**3. La API lee la tabla con la Storage Read API** (`leer_tabla`, sin cuota) y suma `ausentes: [{cadena, ultimo_precio}]` a la respuesta actual, solo si `fecha_datos` de la fila coincide con la del índice. Si la tabla no existe o falla la lectura, `ausentes` va vacío. No entra en los índices guardados.

**4. Un solo aviso.** `textoCadenasDeOtroDia` arma solo el texto de las ausentes; la lista de arrastradas sigue en la respuesta y no se anuncia. El inicio del celular (`PortadaCelular`) no tenía el aviso y lo suma debajo de la frase de ahorro; el resto de las páginas no cambia.

## Risks / Trade-offs

- [Un precio de hasta 7 días puede decidir cuál es "el más bajo" sin que la portada lo diga] → decisión de producto; el detalle muestra la fecha.
- [La medición es de una sola cadena, 19 días, precio de lista] → si otra cadena cambia más seguido, el error es mayor.
- [La ingesta corre en la PC con el código local] → sin bajar el cambio, sigue pidiendo 7 días de retención y puede acortar la de la tabla.
- [`historico_quien_gana` pide 20 productos ofrecidos en una categoría] → una cadena muy chica podría no figurar; las de hoy lo superan.
- [Un `--full-refresh` borra `detectada_el`] → a lo sumo un mail repetido.
- [El aviso es nacional] → puede nombrar una cadena que no está en tu zona. Saberlo pide guardar sus sucursales; queda afuera.
- [`detalle-de-producto` puede mover el aviso dentro de `MismoProductoPage`] → revisar al juntar las ramas.
- [El modelo y el test no se pueden probar sin BigQuery] → la primera verificación real es la primera corrida, con OK.

## Migration Plan

Hacer el push solo cuando hayan entrado datos nuevos de SEPA: un cambio en `models/` hace que la corrida siguiente rearme todo (~12 GiB de cuota), y hoy el crudo del 23 ya pasó su retención de 3 días, así que algunos marts podrían quedar incompletos o fallar (sin verificar).

Primero el push (el pipeline crea la tabla) y después el deploy de API y frontend juntos. Con la API nueva y sin tabla, el sitio se ve como hoy. Para volver atrás: desplegar la revisión anterior; la tabla puede quedar.
