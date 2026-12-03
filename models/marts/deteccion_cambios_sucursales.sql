-- Compara el crudo de hoy contra el de ayer, los dos con la misma limpieza
-- (03-12-2026). Antes "hoy" era stg_sucursales, que corrige localidad y
-- provincia (forma canonica desde el 09-09; barrio y provincia por
-- coordenadas desde el 28/29-10), y la foto de ayer no: cada sucursal
-- corregida salia como modificada todos los dias (677 diarias en octubre,
-- ~1.378 en diciembre), y un cambio real quedaba escondido entre ellas. Es el
-- mismo problema que deteccion_cambios_comercio resolvio el 19-11.
WITH hoy AS (
    {{ limpiar_sucursales(source('sepa', 'sucursales')) }}
),

ayer AS (
    SELECT * FROM {{ ref('stg_sucursales_anterior') }}
),

comparacion AS (
    SELECT
        'sucursales' AS dimension,
        COALESCE(hoy.id_comercio, ayer.id_comercio) AS id_comercio,
        COALESCE(hoy.id_bandera, ayer.id_bandera) AS id_bandera,
        COALESCE(hoy.id_sucursal, ayer.id_sucursal) AS id_sucursal,
        COALESCE(hoy.nombre_sucursal, ayer.nombre_sucursal) AS nombre,
        CASE
            WHEN ayer.id_sucursal IS NULL THEN 'alta'
            WHEN hoy.id_sucursal IS NULL THEN 'baja'
            WHEN TO_JSON_STRING(hoy) IS DISTINCT FROM TO_JSON_STRING(ayer) THEN 'modificacion'
            ELSE 'sin_cambio'
        END AS tipo_cambio
    FROM hoy
    FULL OUTER JOIN ayer
        ON  hoy.id_comercio = ayer.id_comercio
        AND hoy.id_bandera  = ayer.id_bandera
        AND hoy.id_sucursal = ayer.id_sucursal
)

SELECT
    dimension,
    id_comercio,
    id_bandera,
    id_sucursal,
    nombre,
    tipo_cambio
FROM comparacion
WHERE tipo_cambio != 'sin_cambio'