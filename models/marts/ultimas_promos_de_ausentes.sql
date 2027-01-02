{{ config(
    materialized="incremental",
    incremental_strategy="merge",
    maximum_bytes_billed=1073741824,
    pre_hook="{{ crear_productos_de_ausentes() }}"
) }}

-- Las ofertas que traia el ultimo archivo de un super que falta, con las
-- sucursales donde estaban y hasta cuando dicen valer (openspec
-- ultimo-precio-de-un-super-ausente). La API muestra solo las que siguen
-- vigentes el dia del pedido: asi una oferta vence sin que corra nada.
-- Sin mercado contra el cual contrastar, las reglas de promos_validas quedan en
-- "leyenda" o "sin_verificar".

WITH filas AS (
    SELECT *
    FROM {{ source("sepa", "productos_de_ausentes") }} AS f
    WHERE SAFE_CAST(productos_precio_lista AS FLOAT64) > 1
    {% if is_incremental() %}
        AND CONCAT(f.cadena, " ", CAST(f.fecha_datos AS STRING)) NOT IN (
            SELECT CONCAT(cadena, " ", CAST(fecha_precio AS STRING)) FROM {{ this }}
        )
    {% endif %}
),

con_promo AS (
    {% for n in ["1", "2"] %}
    SELECT
        cadena,
        fecha_datos AS fecha_precio,
        id_producto,
        CONCAT(id_comercio, "-", {{ id_sucursal_unica("id_comercio", "id_bandera", "id_sucursal") }}) AS sucursal,
        SAFE_CAST(productos_precio_lista AS FLOAT64) AS precio_lista,
        SAFE_CAST(productos_precio_unitario_promo{{ n }} AS FLOAT64) AS precio_promo,
        productos_leyenda_promo{{ n }} AS leyenda
    FROM filas
    {% if not loop.last %}UNION ALL{% endif %}
    {% endfor %}
),

con_descuento AS (
    SELECT
        *,
        ROUND((precio_lista - precio_promo) / precio_lista * 100, 1) AS descuento_pct,
        {{ descuento_declarado("leyenda") }} AS descuento_declarado
    FROM con_promo
    WHERE precio_promo > 0 AND precio_promo < precio_lista
),

con_nivel AS (
    SELECT
        *,
        IF({{ leyenda_confirma() }}, "leyenda", "sin_verificar") AS nivel_evidencia
    FROM con_descuento
)

SELECT
    cadena,
    fecha_precio,
    id_producto,
    precio_lista,
    precio_promo,
    descuento_pct,
    leyenda,
    {{ vigente_hasta("leyenda") }} AS vigente_hasta,
    {{ requiere_compra_multiple("leyenda") }} AS requiere_compra_multiple,
    nivel_evidencia,
    ARRAY_AGG(DISTINCT sucursal ORDER BY sucursal) AS sucursales
FROM con_nivel
WHERE {{ promo_valida("CAST(NULL AS FLOAT64)") }}
GROUP BY cadena, fecha_precio, id_producto, precio_lista, precio_promo, descuento_pct, leyenda, nivel_evidencia
