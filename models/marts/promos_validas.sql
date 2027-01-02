{{ config(materialized="view") }}

-- Las promos que se muestran: las que pasan su nivel de evidencia, con los
-- umbrales fijos de dbt_project.yml (ahi esta por que no se recalculan a diario).
--
--   leyenda        siempre: la cadena declara el % y coincide.
--   mercado        si el precio promo no queda por debajo del piso frente al
--                  mismo producto en otra empresa, y el descuento no supera el
--                  maximo: el mercado respalda el precio promo, no la lista propia.
--   sin_verificar  si el descuento no supera el techo.
--
-- El minimo de 10% se mantiene: por debajo no es una promo que valga destacar.
-- Es una vista: materializarla duplicaria lo que ya guarda mart_promos_evidencia.

SELECT *
FROM {{ ref("mart_promos_evidencia") }}
WHERE {{ promo_valida() }}
