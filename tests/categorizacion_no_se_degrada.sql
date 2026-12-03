-- Vigila las dos formas en que la categorizacion puede degradarse EN SILENCIO,
-- sin que ninguna corrida falle.
--
-- 1. Todo a "Otros". categorizar.py valida la respuesta del modelo contra la
--    lista de categorias y, si no reconoce la que devolvio, la convierte en
--    "Otros". Es lo correcto, pero hace que una degradacion del modelo (que
--    empiece a devolver nombres con otra grafia, o basura) se vea igual que un
--    producto que genuinamente no encaja. Sin este test, el catalogo se iria
--    vaciando de categorias utiles sin que nada avise.
--    Medido el 2026-09-09: 2,15%. El umbral de 8% deja margen de sobra.
--
-- 2. Productos sin categorizar acumulandose. Un producto sin categoria
--    desaparece de la canasta, de la gama y de "quien gana", porque todos
--    hacen JOIN contra stg_categorias. La categorizacion es incremental y se
--    recupera sola en la corrida siguiente, asi que un backlog chico es normal;
--    uno que crece significa que el paso de Gemini viene fallando.
--    Medido el 2026-09-09: 0,15%. El umbral de 5% distingue el atraso normal de
--    un problema real.

-- El backlog se mide sobre los productos de la ultima fecha, que son los que
-- entran a los calculos de hoy. Leer id_producto de las tres fechas costaba
-- 0,6 GiB por corrida para responder lo mismo.
--
-- Solo productos de super (openspec sumar-mayoristas): los que solo venden
-- mayoristas no se categorizan, decidido en el diseño para no sumar Gemini
-- (unos 12 mil, el 12% del total el 03-12). Contarlos hacia fallar el test
-- todos los dias sin que la categorizacion se haya degradado.

{% set fecha = ultima_fecha(ref("stg_productos")) %}

WITH otros AS (
    SELECT
        "demasiados productos en Otros" AS problema,
        COUNTIF(categoria = "Otros") / COUNT(*) AS proporcion
    FROM {{ ref("stg_categorias") }}
),

sin_categoria AS (
    SELECT
        "demasiados productos sin categorizar" AS problema,
        COUNTIF(c.id_producto IS NULL) / COUNT(*) AS proporcion
    FROM (
        SELECT DISTINCT id_producto
        FROM {{ ref("stg_productos") }}
        WHERE fecha_datos = DATE('{{ fecha }}')
            AND NOT es_mayorista
    ) AS p
    LEFT JOIN {{ ref("stg_categorias") }} AS c USING (id_producto)
)

SELECT problema, proporcion FROM otros WHERE proporcion > 0.08
UNION ALL
SELECT problema, proporcion FROM sin_categoria WHERE proporcion > 0.05
