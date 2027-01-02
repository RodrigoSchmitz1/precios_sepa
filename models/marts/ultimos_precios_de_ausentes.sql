{{ config(
    materialized="incremental",
    incremental_strategy="merge",
    maximum_bytes_billed=1073741824,
    pre_hook="{{ crear_productos_de_ausentes() }}"
) }}

-- El ultimo precio de cada producto en un super que dejo de publicar (openspec
-- ultimo-precio-de-un-super-ausente). Una fila por cadena x producto x fecha del
-- archivo. No entra en ninguna comparacion: la API la sirve aparte.
--
-- Lee solo sepa.productos_de_ausentes, que la ingesta llena desde el ZIP de
-- respaldo una vez por ausencia. Incremental: lo ya calculado no se vuelve a
-- calcular. Cuando la cadena vuelve, la API deja de mostrarlo sola. Si cambian
-- las reglas, --full-refresh: todo sale de la tabla de origen.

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

base AS (
    SELECT
        cadena,
        fecha_datos,
        id_producto,
        CONCAT(id_comercio, "-", {{ id_sucursal_unica("id_comercio", "id_bandera", "id_sucursal") }}) AS sucursal,
        SAFE_CAST(productos_precio_lista AS FLOAT64) AS precio,
        productos_cantidad_presentacion AS cantidad_presentacion_raw,
        productos_unidad_medida_presentacion AS unidad_presentacion_raw,
        UPPER(productos_descripcion) AS descripcion
    FROM filas
),

{{ ctes_de_tamano("base") }},

precios AS (
    SELECT
        cadena,
        fecha_datos,
        id_producto,
        {{ mediana_baja("precio") }} AS precio_mediano,
        MIN(precio) AS precio_minimo,
        MAX(precio) AS precio_maximo,
        COUNT(DISTINCT sucursal) AS sucursales,
        {{ mediana_baja("IF(usa_descripcion, tamano_cantidad, cantidad_fuente)") }} AS cantidad_normalizada,
        MIN(IF(usa_descripcion, tamano_unidad_normalizada, unidad_fuente)) AS unidad_normalizada
    FROM con_descripcion
    GROUP BY cadena, fecha_datos, id_producto
),

nombres_crudos AS (
    SELECT
        id_producto,
        id_comercio,
        TRIM(productos_descripcion) AS descripcion,
        UPPER(TRIM(productos_marca)) AS marca
    FROM filas
    WHERE productos_descripcion IS NOT NULL
    GROUP BY 1, 2, 3, 4
),

{{ ctes_de_nombre("nombres_crudos") }}

SELECT
    p.cadena,
    p.fecha_datos AS fecha_precio,
    p.id_producto,
    COALESCE(np.descripcion, cat.descripcion) AS descripcion,
    COALESCE(np.marca, cat.marca) AS marca,
    COALESCE(np.textos_busqueda, LOWER(CONCAT(cat.descripcion, " ", IFNULL(cat.marca, "")))) AS textos_busqueda,
    cat.categoria,
    cat.rubro,
    p.precio_mediano,
    p.precio_minimo,
    p.precio_maximo,
    p.sucursales,
    p.cantidad_normalizada,
    p.unidad_normalizada
FROM precios AS p
JOIN {{ ref("stg_categorias") }} AS cat USING (id_producto)
LEFT JOIN nombre_producto AS np USING (id_producto)
