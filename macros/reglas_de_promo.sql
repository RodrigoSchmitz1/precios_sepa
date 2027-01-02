{#
  Las reglas de una promo que comparten mart_promos_evidencia, promos_validas y
  ultimas_promos_de_ausentes.
#}

{# El primer porcentaje de la leyenda: "50% de descuento. 2X1 TANG" -> 50. #}
{% macro descuento_declarado(leyenda) -%}
    SAFE_CAST(
        REPLACE(REGEXP_EXTRACT({{ leyenda }}, r"(\d{1,2}(?:[.,]\d+)?)\s*%"), ",", ".")
        AS FLOAT64
    )
{%- endmacro %}

{# Promos que solo valen comprando varias unidades: el precio es por unidad,
   pero la condicion tiene que llegar al que lo lee. #}
{% macro requiere_compra_multiple(leyenda) -%}
    REGEXP_CONTAINS(
        LOWER(IFNULL({{ leyenda }}, "")),
        r"llevando|\b\d\s*x\s*\d\b|\b\d\s*x\s*\$|\b\d\s*(?:da|do)\b[^%]*\bal\b"
    )
{%- endmacro %}

{# La cadena declara el % y coincide (+-3 puntos). #}
{% macro leyenda_confirma() -%}
    descuento_declarado IS NOT NULL AND ABS(descuento_declarado - descuento_pct) <= 3
{%- endmacro %}

{# Que promos se muestran, segun su nivel de evidencia (umbrales en dbt_project.yml). #}
{% macro promo_valida(cociente_mercado="cociente_mercado") -%}
    descuento_pct >= 10
    AND CASE nivel_evidencia
        WHEN "leyenda" THEN TRUE
        WHEN "mercado" THEN {{ cociente_mercado }} >= {{ var("promos_piso_cociente_mercado") }}
            AND descuento_pct <= {{ var("promos_descuento_maximo_mercado") }}
        WHEN "sin_verificar" THEN descuento_pct <= {{ var("promos_techo_descuento_sin_verificar") }}
        ELSE FALSE
    END
{%- endmacro %}

{# Hasta cuando vale, si la leyenda lo dice: "DEL 03/12/2026 AL 28/02/2027",
   "hasta 17/11/2026" o "hasta el 2026-11-20". La misma regla que
   mapa_promos.vigencia_de. Sin fecha legible, NULL. #}
{% macro vigente_hasta(leyenda) -%}
    COALESCE(
        SAFE.PARSE_DATE("%d/%m/%Y", REGEXP_EXTRACT({{ leyenda }}, r"(?i)\b(?:hasta(?: el)?|al)\s+(\d{1,2}/\d{1,2}/\d{4})")),
        SAFE.PARSE_DATE("%Y-%m-%d", REGEXP_EXTRACT({{ leyenda }}, r"(?i)\b(?:hasta(?: el)?|al)\s+(\d{4}-\d{2}-\d{2})"))
    )
{%- endmacro %}
