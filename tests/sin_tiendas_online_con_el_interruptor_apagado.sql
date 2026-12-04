-- Falla si, con var('tiendas_online_activas') apagada, algun mart que lee la API
-- tiene filas de una cadena de tienda online (openspec sumar-monarca).
--
-- La ingesta carga Monarca en sepa.productos_tiendas_online desde el primer dia.
-- El interruptor es lo que garantiza que el sitio no muestre su precio antes de
-- poder decir que sale de su tienda online. Prendido, no chequea nada.
--
-- Las cadenas salen del seed (origen tienda_online): pocas filas.

{% if not var("tiendas_online_activas") %}
WITH tiendas AS (
    SELECT nombre_comercial AS cadena
    FROM {{ ref("mapeo_cadenas") }}
    WHERE origen = 'tienda_online'
)
SELECT 'mart_mismo_producto' AS mart, cadena, COUNT(*) AS filas
FROM {{ ref("mart_mismo_producto") }}
WHERE cadena IN (SELECT cadena FROM tiendas)
GROUP BY cadena
UNION ALL
SELECT 'mart_mapa_sucursales', cadena, COUNT(*)
FROM {{ ref("mart_mapa_sucursales") }}
WHERE cadena IN (SELECT cadena FROM tiendas) OR origen = 'tienda_online'
GROUP BY cadena
UNION ALL
SELECT 'mart_promos_vigentes', cadena, COUNT(*)
FROM {{ ref("mart_promos_vigentes") }}
WHERE cadena IN (SELECT cadena FROM tiendas)
GROUP BY cadena
{% else %}
SELECT CAST(NULL AS STRING) AS mart, CAST(NULL AS STRING) AS cadena, 0 AS filas
FROM UNNEST([1])
WHERE FALSE
{% endif %}
