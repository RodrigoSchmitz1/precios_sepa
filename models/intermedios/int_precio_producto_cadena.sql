{# Retencion 7 y no 3 (2026-12-15): la tabla es chica (~30 MB por dia) y los
   mayoristas que no publican todos los dias (Makro, Basualdo) necesitan que su
   ultimo precio siga aca para el arrastre. Ver dias_maximos_arrastre_mayorista
   y RETENCION_MINIMA_POR_TABLA en ingesta_backfill.py: tienen que coincidir. #}
{{
  config(
    materialized="incremental",
    incremental_strategy="insert_overwrite",
    partition_by={
      "field": "fecha_datos",
      "data_type": "date",
      "copy_partitions": true
    },
    partition_expiration_days=7,
    on_schema_change="append_new_columns"
  )
}}

-- on_schema_change="append_new_columns", igual que en los historicos: sin eso
-- el default de dbt es "ignore", y una columna nueva en el SELECT no se agrega a
-- la tabla ya existente. Paso al sumar cantidad_normalizada: el modelo corria
-- "bien" pero la columna no aparecia, y mart_mismo_producto fallaba con
-- "Unrecognized name". Las fechas viejas quedan con la columna en NULL, que es
-- inocuo: el mart solo lee la ultima.

-- Precio de cada producto en cada cadena, por fecha: la mediana entre las
-- sucursales de la cadena, el rango y cuantas sucursales lo informan.
--
-- POR QUE ES UN MODELO APARTE (2026-09-10)
-- Era la primera CTE de mart_quien_gana. La necesita tambien
-- mart_mismo_producto, y BigQuery cobra por bytes LEIDOS: dos marts leyendo
-- stg_productos por su cuenta pagarian el mismo escaneo dos veces. Asi se lee
-- una vez, y los dos marts leen esta tabla, que tiene una fila por producto x
-- cadena en vez de una por sucursal.
--
-- Incremental con el mismo esquema que stg_productos: calcula las fechas que
-- todavia no estan mas la ultima, reemplaza particiones con copy jobs (que no
-- consumen cuota) y expira a los 3 dias, igual que su fuente. Se puede
-- reconstruir con --full-refresh: todo sale del crudo.
--
-- El join a stg_comercio va por id_comercio Y id_bandera. Solo por id_comercio
-- replica cada precio una vez por bandera de la empresa: es el bug del
-- 2026-09-06 que inflo el universo comparable de quien gana un 35%.

SELECT
    p.fecha_datos,
    p.id_producto,
    c.nombre_comercial AS cadena,
    -- La empresa dueña de la bandera. Carrefour tiene cuatro banderas (Hiper,
    -- Market, Express, Maxi) y Cencosud otras tantas: contar banderas y llamarlas
    -- "cadenas distintas" hace parecer que un producto compite en varias empresas
    -- cuando puede estar en una sola. Se lleva desde aca para no tener que volver
    -- a unir con stg_comercio aguas abajo.
    MIN(p.id_comercio) AS empresa,
    -- supermercado o farmacia, de stg_comercio (2026-11-19).
    MIN(c.formato) AS formato,
    -- Mediana baja exacta (macro mediana_baja) desde el 2026-11-26. Con
    -- APPROX_QUANTILES dos corridas con el mismo crudo daban precios distintos
    -- (123 de ~258 mil, hasta 22%), y el ruido llegaba a Mismo producto, Quien
    -- gana y los cambios de precio. Ver la macro para por que baja y no el
    -- promedio de los dos del medio.
    {{ mediana_baja("p.precio") }} AS precio_mediano,
    MIN(p.precio) AS precio_minimo,
    MAX(p.precio) AS precio_maximo,
    COUNT(DISTINCT p.id_sucursal) AS sucursales,
    -- El tamaño del envase viaja desde aca porque este modelo YA escanea
    -- stg_productos: sumar dos columnas al agregado no cuesta un escaneo nuevo,
    -- y sacarlas despues obligaria a volver a leer la tabla grande.
    --
    -- Se toma la mediana y no un valor cualquiera: un mismo codigo de barras
    -- puede traer la cantidad mal cargada en alguna sucursal, igual que el
    -- precio, y la mediana lo aguanta. La unidad va con MIN, que es
    -- determinista; para un codigo de barras dado no deberia variar.
    -- Mediana baja, como el precio: el tamano es siempre uno que declaro alguna
    -- sucursal (nunca 750 g entre una de 500 y una de 1.000).
    -- cantidad_normalizada es NULL cuando la unidad no se reconoce; la macro
    -- ignora los NULL y, si TODAS las filas de un producto x cadena la tienen
    -- nula, da NULL sin cortar la corrida por un producto sin gramaje.
    {{ mediana_baja("p.cantidad_normalizada") }} AS cantidad_normalizada,
    MIN(p.unidad_normalizada) AS unidad_normalizada,
    -- Mayoristas (openspec sumar-mayoristas): unidades del bulto y precio del
    -- bulto, con la misma mediana baja exacta que el precio (un valor que
    -- informo alguna sucursal, y el mismo en cada corrida). NULL en
    -- minoristas. Al final, para no mover columnas.
    {{ mediana_baja("p.unidades_bulto") }} AS unidades_bulto,
    {{ mediana_baja("p.precio_bulto") }} AS precio_bulto
FROM {{ ref("stg_productos") }} AS p
JOIN {{ ref("stg_comercio") }} AS c
    ON p.id_comercio = c.id_comercio
    AND p.id_bandera = c.id_bandera
{% if is_incremental() %}
WHERE p.fecha_datos IN ({{ fechas_a_calcular(
    ref("stg_productos"), this.identifier,
    fuente_extra=(ref("stg_productos") if var("mayoristas_activos") else none)
) }})
{% endif %}
GROUP BY p.fecha_datos, p.id_producto, c.nombre_comercial
