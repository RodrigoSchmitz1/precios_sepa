-- Sucursales con coordenadas para el mapa. La clave sucursal es la que lista mart_mapa_promos.

SELECT
    CONCAT(s.id_comercio, "-", s.id_sucursal) AS sucursal,
    c.nombre_comercial AS cadena,
    -- supermercado o farmacia: /zonas no cuenta las farmacias como cadena cerca.
    COALESCE(c.formato, 'supermercado') AS formato,
    -- sepa o tienda_online (openspec sumar-monarca): la API arma con esto la
    -- lista de cadenas cuyo precio sale de su tienda online.
    COALESCE(c.origen, 'sepa') AS origen,
    s.nombre_sucursal,
    s.calle,
    s.numero,
    s.barrio,
    s.localidad,
    s.provincia,
    s.latitud,
    s.longitud
FROM {{ ref("stg_sucursales") }} AS s
-- Por id_comercio + id_bandera: solo por id_comercio multiplicaria la sucursal por bandera.
LEFT JOIN {{ ref("stg_comercio") }} AS c
    ON s.id_comercio = c.id_comercio
    AND s.id_bandera = c.id_bandera
WHERE s.latitud IS NOT NULL
    AND s.longitud IS NOT NULL
