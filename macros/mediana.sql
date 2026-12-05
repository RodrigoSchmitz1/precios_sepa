{#
    Mediana exacta de un ARRAY ya ordenado: con cantidad par de valores, el
    promedio de los dos del medio.

    APPROX_QUANTILES(x, 2)[OFFSET(1)] no lo es: con valores pares devuelve el
    de abajo. En El mismo producto eso bajaba la referencia del mercado en 2.149
    de 9.498 productos (auditoria 2026-10-28), y con dos banderas de una empresa
    el precio de la empresa era el de la mas barata.

    BigQuery no tiene una mediana exacta como agregado, y ARRAY_AGG no se puede
    usar adentro de un UNNEST en la misma consulta: el array se arma en una CTE
    (ARRAY_AGG(x IGNORE NULLS ORDER BY x)) y la mediana se saca en la siguiente.
    Un array vacio da NULL.
#}
{% macro mediana(arreglo) %}
    (
        SELECT AVG(v)
        FROM UNNEST({{ arreglo }}) AS v WITH OFFSET AS o
        WHERE o BETWEEN DIV(ARRAY_LENGTH({{ arreglo }}) - 1, 2) AND DIV(ARRAY_LENGTH({{ arreglo }}), 2)
    )
{% endmacro %}

{#
    Mediana BAJA exacta, como agregado: el valor del medio y, con cantidad par
    de valores, el de abajo de los dos del medio. Va directo en un SELECT con
    GROUP BY, sin la CTE que necesita `mediana`.

    POR QUE BAJA Y NO EL PROMEDIO (2026-11-26, change
    precios-por-cadena-deterministas)
    Es la que usa el precio de un producto en una cadena
    (int_precio_producto_cadena). Antes era APPROX_QUANTILES(x, 2)[OFFSET(1)],
    que no es determinista: dos reconstrucciones con el mismo crudo cambiaron
    123 de ~258 mil precios, hasta 22%. En los grupos chicos el aproximado ya
    daba el de abajo, asi que la mediana baja solo mueve los grupos donde se
    equivocaba; el promedio habria movido miles de precios el dia del deploy, y
    la historia y los cambios de precio los habrian leido como cambios reales.
    Ademas el resultado es siempre un valor que alguien informo: un precio que
    cobra alguna sucursal, un tamano que declaro alguna (nunca 750 g entre 500 y
    1.000).

    Los NULL se ignoran. Si todos lo son, ARRAY_AGG devuelve NULL y el
    resultado es NULL, sin cortar la corrida.
#}
{% macro mediana_baja(columna) %}
    ARRAY_AGG({{ columna }} IGNORE NULLS ORDER BY {{ columna }})[SAFE_OFFSET(DIV(COUNT({{ columna }}) - 1, 2))]
{% endmacro %}

{#
    Percentil k (de 100) exacto, como agregado: el valor en la posicion
    ceil(k * n / 100) de los n valores ordenados (rango mas cercano). Va directo
    en un SELECT con GROUP BY, como `mediana_baja`.

    POR QUE ESTA FORMULA (2026-12-04, change gama-e-indice-deterministas)
    Reemplaza a APPROX_QUANTILES(x, 100)[OFFSET(k)], que no es determinista en
    los grupos grandes: dos corridas con el mismo crudo cambiaban la gama de
    ~2.900 de 89 mil productos y el nivel de una cadena hasta 64%. Se eligio
    midiendo que devuelve el aproximado sobre arreglos de 1 a 41 valores: para
    k = 10, 50 y 90 coincide en todos con ceil(k * n / 100). Asi el recorte p10-p90
    solo cambia en los grupos donde el aproximado se equivocaba. La interpolacion
    (PERCENTILE_CONT) o floor(k * (n - 1) / 100) no coinciden en p90 (con n = 5
    dan la posicion 4; el aproximado, la 5) y moverian todos los recortes.

    La cuenta va en enteros, DIV(n * k + 99, 100), para no depender de como se
    redondea un FLOAT64. Con k = 50 da la posicion DIV(n - 1, 2): es la misma
    que `mediana_baja`.

    Los NULL se ignoran. Si todos lo son, ARRAY_AGG devuelve NULL y el
    resultado es NULL, sin cortar la corrida.
#}
{% macro percentil_bajo(columna, k) %}
    ARRAY_AGG({{ columna }} IGNORE NULLS ORDER BY {{ columna }})[SAFE_OFFSET(DIV(COUNT({{ columna }}) * {{ k }} + 99, 100) - 1)]
{% endmacro %}
