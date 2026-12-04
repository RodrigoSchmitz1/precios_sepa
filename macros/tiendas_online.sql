{#
  Cadenas que no informan a SEPA y se leen de su tienda online (openspec
  sumar-monarca). Su comercio y sus sucursales no vienen en los CSV de SEPA: se
  definen en seeds (comercio_tiendas_online, sucursales_tiendas_online) con las
  mismas columnas que las dimensiones crudas, y se suman a ellas aca.

  Con var('tiendas_online_activas') apagada, estas macros devuelven la fuente de
  SEPA tal cual: ni el mapa ni las zonas ven a Monarca antes de que el sitio sepa
  decir de donde sale su precio.

  Por que no se escriben en sepa.sucursales desde la ingesta: esa tabla guarda la
  foto del dia anterior para detectar altas y bajas de SEPA, y la mezcla daria
  cambios falsos. Por lo mismo, stg_comercio_anterior suma el seed igual que
  stg_comercio (fuente_comercio con la foto anterior): si no, deteccion_cambios_
  comercio veria a Monarca como un alta todos los dias.
#}
{% macro fuente_sucursales() %}
    {%- if var("tiendas_online_activas") -%}
(
    SELECT
        id_comercio, id_bandera, id_sucursal,
        sucursales_nombre, sucursales_tipo, sucursales_calle, sucursales_numero,
        sucursales_barrio, sucursales_localidad, sucursales_provincia,
        sucursales_codigo_postal, sucursales_latitud, sucursales_longitud
    FROM {{ source("sepa", "sucursales") }}
    UNION ALL
    SELECT
        CAST(id_comercio AS STRING), CAST(id_bandera AS STRING), CAST(id_sucursal AS STRING),
        CAST(sucursales_nombre AS STRING), CAST(sucursales_tipo AS STRING),
        CAST(sucursales_calle AS STRING), CAST(sucursales_numero AS STRING),
        CAST(sucursales_barrio AS STRING), CAST(sucursales_localidad AS STRING),
        CAST(sucursales_provincia AS STRING), CAST(sucursales_codigo_postal AS STRING),
        CAST(sucursales_latitud AS STRING), CAST(sucursales_longitud AS STRING)
    FROM {{ ref("sucursales_tiendas_online") }}
)
    {%- else -%}
{{ source("sepa", "sucursales") }}
    {%- endif -%}
{% endmacro %}


{% macro fuente_comercio(base=none) %}
    {%- set base = base or source("sepa", "comercio") -%}
    {%- if var("tiendas_online_activas") -%}
(
    SELECT id_comercio, id_bandera, comercio_cuit, comercio_razon_social, comercio_bandera_nombre
    FROM {{ base }}
    UNION ALL
    SELECT
        CAST(id_comercio AS STRING), CAST(id_bandera AS STRING), CAST(comercio_cuit AS STRING),
        CAST(comercio_razon_social AS STRING), CAST(comercio_bandera_nombre AS STRING)
    FROM {{ ref("comercio_tiendas_online") }}
)
    {%- else -%}
{{ base }}
    {%- endif -%}
{% endmacro %}
