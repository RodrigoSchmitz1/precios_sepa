{{
  config(
    materialized="incremental",
    incremental_strategy="merge",
    unique_key=["cadena", "ultimo_precio"],
    merge_exclude_columns=["detectada_el"],
    on_schema_change="append_new_columns"
  )
}}

-- Las cadenas que pasaron el tope de arrastre sin precios (openspec
-- avisar-cadena-ausente). El 2026-12-23 Coto llevaba cuatro dias sin venir y
-- el sitio comparaba sin ella sin decirlo: pasado el tope no queda ninguna fila
-- suya en mart_mismo_producto, asi que nadie podia saber que faltaba.
--
-- Una fila por ausencia (cadena, ultimo_precio). Cada corrida que la confirma
-- actualiza fecha_datos; detectada_el queda del primer dia (merge_exclude_columns).
-- Las ausentes de hoy son las de fecha_datos = ultimo dia: eso lee la API, y
-- el test cadena_paso_el_tope falla cuando detectada_el es el ultimo dia.
--
-- La ultima fecha de cada cadena sale de historico_quien_gana (permanente y sin
-- arrastre). Los nombres se cruzan con el seed y no con stg_comercio, que puede
-- no tener ya a la cadena ausente.

{% set ultima = ultima_fecha(ref("int_precio_producto_cadena")) %}

WITH vistas AS (
    SELECT cadena, MAX(fecha_datos) AS ultimo_precio
    FROM {{ ref("historico_quien_gana") }}
    -- Entre literales: BigQuery poda particiones.
    WHERE fecha_datos BETWEEN DATE_SUB(DATE('{{ ultima }}'), INTERVAL {{ var("dias_maximos_aviso_ausente") }} DAY)
        AND DATE('{{ ultima }}')
    GROUP BY cadena
),

-- Los mayoristas van aparte en la pantalla y las tiendas online no son SEPA.
de_sepa AS (
    SELECT nombre_comercial AS cadena, LOGICAL_OR(informe_diario) AS informe_diario
    FROM {{ ref("mapeo_cadenas") }}
    WHERE formato != 'mayorista' AND origen = 'sepa'
    GROUP BY nombre_comercial
)

SELECT
    v.cadena,
    v.ultimo_precio,
    s.informe_diario,
    DATE('{{ ultima }}') AS fecha_datos,
    DATE('{{ ultima }}') AS detectada_el
FROM vistas AS v
JOIN de_sepa AS s USING (cadena)
WHERE DATE_DIFF(DATE('{{ ultima }}'), v.ultimo_precio, DAY) > {{ var("dias_maximos_arrastre") }}
