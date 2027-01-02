{#
  El tamaño del envase en g, cc o unidad, como CTEs que terminan en
  con_descripcion (cantidad_fuente, unidad_fuente, tamano_cantidad,
  tamano_unidad_normalizada y usa_descripcion). `desde` trae descripcion en
  mayusculas, cantidad_presentacion_raw y unidad_presentacion_raw. Lo usan
  stg_productos (ahi esta el porque de cada regla) y ultimos_precios_de_ausentes.
#}
{% macro ctes_de_tamano(desde) %}
con_unidad_limpia AS (
    SELECT
        *,
        SAFE_CAST(REPLACE(cantidad_presentacion_raw, ",", ".") AS FLOAT64) AS cantidad_pres,
        UPPER(TRIM(REPLACE(unidad_presentacion_raw, ".", ""))) AS unidad_limpia,
        -- El tamaño escrito en la descripcion: primero un multipack, si no uno
        -- suelto. Ver "EL TAMAÑO EN LA DESCRIPCION" arriba.
        COALESCE(
            REGEXP_EXTRACT(descripcion,
                r"(?:^|[^0-9.,])(\d{1,2}\s*X\s*\d+(?:[.,]\d+)?\s*(?:KGS?|KILOS?|GRS?|GRM|GRAMOS|G|LTS?|LITROS?|L|ML|CC|CM3))(?:[^A-Z0-9]|$)"),
            REGEXP_EXTRACT(descripcion,
                r"(?:^|[^0-9.,])(\d+(?:[.,]\d+)?\s*(?:KGS?|KILOS?|GRS?|GRM|GRAMOS|G|LTS?|LITROS?|L|ML|CC|CM3))(?:[^A-Z0-9]|$)")
        ) AS tamano_texto
    FROM {{ desde }}
),

tamano_descripcion AS (
    SELECT
        *,
        IFNULL(SAFE_CAST(REGEXP_EXTRACT(tamano_texto, r"^(\d{1,2})\s*X") AS FLOAT64), 1) AS tamano_veces,
        REGEXP_EXTRACT(tamano_texto, r"(\d+(?:[.,]\d+)?)\s*[A-Z]+3?$") AS tamano_numero_texto,
        REGEXP_EXTRACT(tamano_texto, r"([A-Z]+3?)$") AS tamano_unidad
    FROM con_unidad_limpia
),

tamano_normalizado AS (
    SELECT
        *,
        CASE
            WHEN tamano_unidad IN ("KG", "KGS", "KILO", "KILOS") THEN "g"
            WHEN tamano_unidad IN ("GR", "GRS", "GRM", "GRAMOS", "G") THEN "g"
            WHEN tamano_unidad IN ("LT", "LTS", "LITRO", "LITROS", "L", "ML", "CC", "CM3") THEN "cc"
        END AS tamano_unidad_normalizada,
        tamano_veces * SAFE_CAST(
            -- En gramos y cc, "1.000" es mil: un punto seguido de tres cifras
            -- es separador de miles. En kilos y litros, "1.5" es uno y medio.
            IF(tamano_unidad IN ("GR", "GRS", "GRM", "GRAMOS", "G", "ML", "CC", "CM3")
                   AND REGEXP_CONTAINS(tamano_numero_texto, r"^\d{1,3}\.\d{3}$"),
               REPLACE(tamano_numero_texto, ".", ""),
               REPLACE(tamano_numero_texto, ",", "."))
            AS FLOAT64)
        * IF(tamano_unidad IN ("KG", "KGS", "KILO", "KILOS", "LT", "LTS", "LITRO", "LITROS", "L"), 1000, 1)
            AS tamano_cantidad
    FROM tamano_descripcion
),

presentacion AS (
    SELECT
        *,
        CASE
            WHEN unidad_limpia IN ("KG", "KGM", "KGR", "KILO") THEN cantidad_pres * 1000
            WHEN unidad_limpia IN ("GR", "GRM", "GRAMOS", "G") THEN cantidad_pres
            WHEN unidad_limpia IN ("LT", "LTR", "L", "LITRO", "DM3") THEN cantidad_pres * 1000
            WHEN unidad_limpia = "CL" THEN cantidad_pres * 10
            WHEN unidad_limpia IN ("ML", "CM3", "CMQ", "CC") THEN cantidad_pres
            WHEN unidad_limpia IN ("UNI", "UNIDAD", "UD", "UN", "EA", "CU") THEN cantidad_pres
            ELSE NULL
        END AS cantidad_fuente,
        CASE
            WHEN unidad_limpia IN ("KG", "KGM", "KGR", "KILO", "GR", "GRM", "GRAMOS", "G") THEN "g"
            WHEN unidad_limpia IN ("LT", "LTR", "L", "LITRO", "DM3", "CL",
                                   "ML", "CM3", "CMQ", "CC") THEN "cc"
            WHEN unidad_limpia IN ("UNI", "UNIDAD", "UD", "UN", "EA", "CU") THEN "unidad"
            ELSE NULL
        END AS unidad_fuente
    FROM tamano_normalizado
),

con_descripcion AS (
    SELECT
        *,
        -- La descripcion manda solo si la fuente dice "1 unidad" o un peso o
        -- volumen imposible, y el tamaño leido es razonable (el mismo rango
        -- que cantidad_razonable).
        ((unidad_fuente = "unidad" AND cantidad_pres = 1)
            OR (unidad_fuente IN ("g", "cc") AND cantidad_fuente < 5))
            AND tamano_unidad_normalizada IS NOT NULL
            AND tamano_cantidad BETWEEN 5 AND 10000 AS usa_descripcion
    FROM presentacion
)
{% endmacro %}
