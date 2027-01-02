{#
  Que nombre y marca se muestran de un producto y con que palabras se lo busca,
  como CTEs marca_producto y nombre_producto. `desde` trae id_producto,
  id_comercio, descripcion y marca. Lo usan mart_mismo_producto (ahi esta el
  porque) y ultimos_precios_de_ausentes.
#}
{% macro ctes_de_nombre(desde) %}
marca_producto AS (
    SELECT
        id_producto,
        -- El ultimo criterio, el texto, es el desempate (2026-11-26): sin el,
        -- dos marcas con los mismos comercios y el mismo largo ("PUREZA D LAS
        -- SIERRAS" y "PUREZA DE LAS SIERRA") salian una u otra segun la
        -- corrida, y ~150 productos cambiaban de nombre sin que cambiara el dato.
        ARRAY_AGG(marca ORDER BY comercios DESC, LENGTH(marca) DESC, marca LIMIT 1)[OFFSET(0)] AS marca
    FROM (
        SELECT id_producto, marca, COUNT(DISTINCT id_comercio) AS comercios
        FROM {{ desde }}
        WHERE marca IS NOT NULL AND marca != ""
        GROUP BY id_producto, marca
    )
    GROUP BY id_producto
),

nombre_producto AS (
    SELECT
        n.id_producto,
        ARRAY_AGG(
            n.descripcion
            ORDER BY
                STRPOS(UPPER(n.descripcion), IFNULL(m.marca, "")) > 0 DESC,
                REGEXP_CONTAINS(n.descripcion, r"[0-9]") DESC,
                LENGTH(n.descripcion) <= 45 DESC,
                LENGTH(n.descripcion),
                n.descripcion
            LIMIT 1
        )[OFFSET(0)] AS descripcion,
        ANY_VALUE(m.marca) AS marca,
        -- Ordenado (2026-11-26): sin ORDER BY, STRING_AGG junta los textos en
        -- cualquier orden y dos corridas con los mismos datos daban otra fila en
        -- 124.606 de 225.409. Con el corte a 1.500, un producto largo perderia
        -- palabras distintas segun la corrida (medido: hoy ninguno llega al corte).
        SUBSTR(
            STRING_AGG(
                DISTINCT LOWER(CONCAT(n.descripcion, " ", IFNULL(n.marca, ""))), " "
                ORDER BY LOWER(CONCAT(n.descripcion, " ", IFNULL(n.marca, "")))
            ),
            1, 1500
        ) AS textos_busqueda
    FROM {{ desde }} AS n
    LEFT JOIN marca_producto AS m USING (id_producto)
    GROUP BY n.id_producto
)
{% endmacro %}
