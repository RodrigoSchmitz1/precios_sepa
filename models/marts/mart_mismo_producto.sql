-- "El mismo producto": cuanto cuesta el mismo codigo de barras en cada cadena.
--
-- Una fila por producto x cadena, solo del ultimo dia: responde "cuanto sale
-- hoy", no alimenta ningun historico. Mismo codigo de barras quiere decir misma
-- presentacion, asi que los precios se comparan directo, sin normalizar por
-- gramo ni litro.
--
-- El precio de cada cadena es la mediana entre sus sucursales, que resiste a
-- una sucursal con un precio mal cargado. Con pocas sucursales esa defensa se
-- debilita, por eso va la cantidad en cada fila: la pagina tiene que poder
-- decir "en 1 sucursal" y no destacar una diferencia que depende de un dato
-- suelto.
--
-- PRECIOS QUE NO SON PRECIOS (2026-09-22)
-- La mediana por cadena no alcanza cuando el error es de la cadena entera. El
-- 21/09, FANTA ZERO 1.75L figuraba a $309 en HiperChangomas (31 sucursales) y a
-- $369 en Changomas (53), mientras SuperChangomas -la misma empresa- y las otras
-- diez cadenas la informaban entre $4.939 y $5.190. La seccion lo publicaba como
-- "1.579% de diferencia". Revisados los 12 destacados de ese dia, los 12 eran
-- errores de la fuente, en dos formas: un minimo absurdo (FANTA a 0,06 de la
-- mediana del mercado) o un maximo absurdo (DONUT a $170 en dos empresas y a
-- $1.500 en una tercera).
--
-- Las dos guardas que ya habia no podian verlo. Exigir 3 sucursales detecta una
-- sucursal mal cargada, no una cadena entera equivocada: los $309 salian de 31
-- sucursales. Exigir 3 empresas distintas funcionaba bien y el producto las
-- tenia de verdad.
--
-- Lo que faltaba es que un extremo no contradiga al mercado. Cada precio se
-- compara ahora contra la mediana ENTRE EMPRESAS y, si se aparta mas de lo
-- creible, no entra en el calculo de la brecha. No se borra: viaja marcado para
-- que la pagina pueda mostrarlo como no verificado, igual que las promos por
-- evidencia. Esconder el dato seria decidir por el visitante; marcarlo le
-- permite ver que la fuente dice algo raro.
--
-- Los umbrales estan calibrados sobre el mart entero, en dbt_project.yml.
--
-- Lee int_precio_producto_cadena y no stg_productos: el escaneo grande ya lo
-- pago ese modelo, que comparte con mart_quien_gana.

--
-- UNA CADENA QUE FALTA EN EL ULTIMO DIA (2026-11-12)
-- Algunos dias el ZIP de SEPA llega sin una empresa: el 2026-11-11 no trajo a
-- Cencosud, y Jumbo, Disco y Vea desaparecieron de la seccion. Sin ellas los
-- comparables bajaron 9%, y en uno de cada cuatro la mas cara era de Cencosud:
-- la brecha se achicaba por la cadena ausente, no por el mercado. Paso 3 veces
-- en 66 dias.
--
-- Si una cadena no tiene filas en el ultimo dia, se toman sus precios de la
-- fecha mas reciente dentro de dias_maximos_arrastre. fecha_datos sigue siendo
-- el ultimo dia en todas las filas; fecha_precio dice de que dia sale cada
-- precio, y el sitio lo avisa. Se hace aca y no en int_precio_producto_cadena
-- porque esa tabla alimenta a mart_quien_gana y a los historicos, que guardan
-- lo que SEPA publico y no una estimacion.
--
-- El filtro va entre literales, asi que BigQuery poda particiones: lee hasta
-- 1 + dias_maximos_arrastre dias de la tabla intermedia, decenas de MB.

--
-- MAYORISTAS (2026-11-26, openspec sumar-mayoristas). Sus filas estan en el mart,
-- con unidades_bulto y precio_bulto, para que el detalle los muestre aparte
-- ("comprando el bulto de 12"). Pero la referencia del mercado, la confirmacion
-- entre cadenas, el tamaño votado, la mas barata, la mas cara y la brecha se
-- calculan SIN ellos: el precio por unidad comprando el bulto no es la compra
-- de una persona, y Nini (-25% contra la mediana de los super) seria siempre el
-- mas barato. Un precio de mayorista es creible si cae en el rango contra la
-- referencia de los super; asi los precios absurdos de Basualdo ($6 en
-- productos de miles) quedan marcados. Los nombres siguen saliendo solo del
-- crudo minorista.

{% set fecha = ultima_fecha(ref("int_precio_producto_cadena")) %}
{% set no_mayorista = "COALESCE(formato, 'supermercado') != 'mayorista'" %}

WITH recientes AS (
    SELECT
        fecha_datos AS fecha_precio,
        id_producto,
        cadena,
        empresa,
        formato,
        precio_mediano,
        precio_minimo,
        precio_maximo,
        sucursales,
        cantidad_normalizada,
        unidad_normalizada,
        unidades_bulto,
        precio_bulto
    FROM {{ ref("int_precio_producto_cadena") }}
    WHERE fecha_datos BETWEEN DATE_SUB(DATE('{{ fecha }}'), INTERVAL {{ [var("dias_maximos_arrastre"), var("dias_maximos_arrastre_mayorista")] | max }} DAY)
        AND DATE('{{ fecha }}')
        -- Los mayoristas arrastran hasta dias_maximos_arrastre_mayorista (2026-12-15);
        -- el resto, hasta dias_maximos_arrastre.
        AND (
            fecha_datos >= DATE_SUB(DATE('{{ fecha }}'), INTERVAL {{ var("dias_maximos_arrastre") }} DAY)
            OR COALESCE(formato, 'supermercado') = 'mayorista'
        )
),

-- La fecha mas reciente de cada cadena: el ultimo dia si vino, o la anterior
-- mas cercana si falto.
fecha_por_cadena AS (
    SELECT cadena, MAX(fecha_precio) AS fecha_precio
    FROM recientes
    GROUP BY cadena
),

precios AS (
    SELECT
        DATE('{{ fecha }}') AS fecha_datos,
        r.*
    FROM recientes AS r
    JOIN fecha_por_cadena AS f USING (cadena, fecha_precio)
),

-- Un precio por empresa antes de sacar la referencia. Sin este paso, una
-- empresa con cuatro banderas aporta cuatro valores y la "mediana del mercado"
-- termina siendo la mediana de esa empresa.
--
-- Las dos medianas son exactas desde el 2026-10-28 (macro mediana). Con
-- APPROX_QUANTILES, una cantidad par de valores daba el de abajo: una empresa
-- con dos banderas valia lo de la mas barata, y con 4 empresas la referencia era
-- la segunda. El ahorro "contra el precio tipico" quedaba subestimado.
precios_por_empresa AS (
    SELECT
        id_producto,
        empresa,
        ARRAY_AGG(precio_mediano IGNORE NULLS ORDER BY precio_mediano) AS precios
    FROM precios
    WHERE {{ no_mayorista }}
    GROUP BY id_producto, empresa
),

por_empresa AS (
    SELECT id_producto, empresa, {{ mediana("precios") }} AS precio_empresa
    FROM precios_por_empresa
),

precios_del_mercado AS (
    SELECT
        id_producto,
        COUNT(*) AS empresas_con_precio,
        ARRAY_AGG(precio_empresa IGNORE NULLS ORDER BY precio_empresa) AS precios
    FROM por_empresa
    GROUP BY id_producto
),

referencia AS (
    SELECT
        id_producto,
        empresas_con_precio,
        -- Con menos de 3 empresas no hay mercado contra el cual contrastar: con
        -- dos, la mediana es el promedio de las dos y cualquiera de ellas puede
        -- ser la equivocada. En ese caso no se juzga a nadie (referencia NULL).
        IF(empresas_con_precio >= 3, {{ mediana("precios") }}, NULL) AS precio_referencia,
        -- Con exactamente dos, el precio de la empresa mas cara: contra el, el
        -- mas barato no puede quedar debajo del piso (ver PRECIO BAJO CON UNA
        -- SOLA EMPRESA PARA COMPARAR, mas abajo).
        IF(empresas_con_precio = 2, precios[OFFSET(1)], NULL) AS precio_de_la_otra
    FROM precios_del_mercado
),

en_rango AS (
    SELECT
        p.*,
        r.precio_referencia,
        -- Sin referencia no se puede juzgar, asi que se toma como creible: el
        -- filtro nunca inventa sospechas donde no hay con que compararlas. La
        -- unica excepcion es el piso contra la otra empresa cuando son dos.
        IF(
            r.precio_referencia IS NULL,
            NOT (
                r.precio_de_la_otra IS NOT NULL
                AND COALESCE(p.formato, 'supermercado') != 'mayorista'
                AND p.precio_mediano < r.precio_de_la_otra * {{ var("mismo_producto_piso_creible") }}
            ),
            p.precio_mediano BETWEEN r.precio_referencia * {{ var("mismo_producto_piso_creible") }}
                                    AND r.precio_referencia * {{ var("mismo_producto_techo_creible") }}
        ) AS precio_en_rango,
        r.precio_de_la_otra IS NOT NULL AS son_dos_empresas
    FROM precios AS p
    JOIN referencia AS r USING (id_producto)
),

-- PRECIO BAJO CON UNA SOLA EMPRESA PARA COMPARAR (2026-12-15)
--
-- Con exactamente dos empresas no hay mediana que juzgue (cualquiera de las dos
-- puede ser la equivocada), asi que todo era creible. ARROZ LUCCHETTI PARBOIL
-- 500G: California a $190 (7 sucursales) y La Agricola Regional a $1.320; el
-- error encabezaba el ranking de proteina y daba una brecha de 594%. Un error de
-- carga hace dano en el "mas barato", no en el caro, asi que solo se marca el
-- mas bajo: si es menor que el piso (el mismo de siempre) por el precio de la
-- otra empresa, queda sin verificar. No hay tercera empresa que lo confirme, y
-- la tolerancia de coincidencias no lo rescata. Con una sola empresa o con tres
-- o mas, la regla no cambia. Medicion previa: 314 productos (docs/DECISIONES.md).
--
-- UN PRECIO FUERA DE RANGO QUE OTRO CONFIRMA (2026-09-23)
--
-- El rango contra la mediana trataba igual a un precio aislado que a uno que
-- otra cadena repite, y cortaba en seco. PARMESANA SALSA JALAPENO 180G: las tres
-- banderas de Changomas a $1.590 (0,48 de la mediana, 93 sucursales) quedaban
-- "sin verificar", mientras Carrefour a $1.695 (0,51) contaba. Dos empresas que
-- no comparten sistemas informando casi el mismo precio no son un error de
-- carga: es un precio. Y SEMILLA SESAMO FOR GOOD: Vea a $1.900 (0,49) afuera y
-- Jumbo a $1.999, la misma empresa, adentro.
--
-- Un precio fuera de rango se acepta si hay otro a menos de la tolerancia que
-- sea de OTRA empresa, o de la misma pero dentro del rango. La condicion sobre
-- la misma empresa es la que mantiene afuera a FANTA ZERO: $309 en
-- HiperChangomas y $369 en Changomas son el mismo error en dos banderas, y
-- ninguna de las dos lo confirma. El 23-09 esto rescata 7 de 79 descartes, y
-- los 7 se ven reales (ver dbt_project.yml).
coincidencias AS (
    SELECT
        a.id_producto,
        a.cadena,
        LOGICAL_OR(o.empresa != a.empresa OR o.precio_en_rango) AS confirmado
    FROM en_rango AS a
    JOIN en_rango AS o
        ON o.id_producto = a.id_producto
        AND o.cadena != a.cadena
        AND ABS(o.precio_mediano - a.precio_mediano) <= a.precio_mediano * {{ var("mismo_producto_tolerancia_coincidencia") }}
        -- Un mayorista no confirma a un super ni al reves: solo entre super.
        AND COALESCE(o.formato, 'supermercado') != 'mayorista'
    WHERE NOT a.precio_en_rango
        AND COALESCE(a.formato, 'supermercado') != 'mayorista'
    GROUP BY a.id_producto, a.cadena
),

evaluados AS (
    SELECT
        e.*,
        e.precio_en_rango OR IFNULL(c.confirmado, FALSE) AS precio_creible
    FROM en_rango AS e
    LEFT JOIN coincidencias AS c USING (id_producto, cadena)
),

-- UN tamano por producto, votado entre empresas.
--
-- Cada cadena informa el tamano a su manera y para el mismo codigo de barras no
-- coinciden. FANTA ZERO 1.75L el 22/09: Coto, Changomas, La Anonima y la
-- Cooperativa decian 1750 cc; Vea, Disco y Jumbo (Cencosud) decian "1,7 cc",
-- que son litros cargados como centimetros cubicos; las cuatro banderas de
-- Carrefour decian "1 unidad". Tomar el de una fila cualquiera mostraba uno u
-- otro al azar.
--
-- La regla: "unidad" pierde contra cualquier g o cc, porque "1 unidad" es lo
-- que carga una cadena cuando no informa el peso. Entre los demas gana el que
-- declaran mas EMPRESAS, no mas banderas: con banderas, el error de Cencosud
-- valia tres votos. Empate: mas sucursales, y despues el menor tamano.
tamanos AS (
    SELECT
        id_producto,
        cantidad_normalizada,
        unidad_normalizada,
        COUNT(DISTINCT empresa) AS empresas_que_lo_dicen,
        SUM(sucursales) AS sucursales_que_lo_dicen
    FROM precios
    WHERE cantidad_normalizada IS NOT NULL AND unidad_normalizada IS NOT NULL
        AND {{ no_mayorista }}
    GROUP BY id_producto, cantidad_normalizada, unidad_normalizada
),

tamano_producto AS (
    SELECT
        id_producto,
        ARRAY_AGG(
            STRUCT(cantidad_normalizada, unidad_normalizada)
            -- Desempate final (2026-11-26): con los mismos votos, el menor
            -- tamano. Ninguno es mas cierto que el otro; lo que importa es que
            -- salga siempre el mismo (antes ~10 productos alternaban).
            ORDER BY
                unidad_normalizada = "unidad",
                empresas_que_lo_dicen DESC,
                sucursales_que_lo_dicen DESC,
                cantidad_normalizada,
                unidad_normalizada
            LIMIT 1
        )[OFFSET(0)] AS tamano
    FROM tamanos
    GROUP BY id_producto
),

por_producto AS (
    SELECT
        id_producto,
        COUNT(*) AS cadenas,
        -- Los extremos y la brecha salen SOLO de los precios creibles: es todo
        -- el punto del cambio.
        MIN(IF(precio_creible, precio_mediano, NULL)) AS precio_mas_bajo,
        MAX(IF(precio_creible, precio_mediano, NULL)) AS precio_mas_alto,
        -- Empresas distintas, que no es lo mismo que banderas: Carrefour tiene
        -- cuatro. Se cuentan solo las que aportan un precio creible, asi que un
        -- producto donde se descarto una empresa entera deja de figurar como si
        -- la tuviera.
        COUNT(DISTINCT IF(precio_creible, empresa, NULL)) AS empresas,
        COUNTIF(NOT precio_creible) AS cadenas_descartadas
    FROM evaluados
    WHERE {{ no_mayorista }}
    GROUP BY id_producto
    -- Con una sola cadena creible no hay contra que comparar, igual que antes
    -- pero contando las que sirven. Excepcion (2026-12-15): un producto de
    -- exactamente dos empresas cuyo precio bajo quedo sin verificar sigue en el
    -- mart con el otro precio, para que se pueda buscar y cargar; la brecha es 0
    -- y el sin verificar viaja marcado.
    HAVING COUNTIF(precio_creible) >= 2
        OR (COUNTIF(precio_creible) >= 1 AND LOGICAL_OR(son_dos_empresas))
),

-- NOMBRES (2026-10-08). Cada cadena informa su propia descripcion del mismo
-- codigo de barras, y el modelo usaba una sola: la que quedo en la
-- categorizacion. Para la Playadito suave de 500 g, que esta en 14 cadenas,
-- esa era "YERBA" con la marca "PLAYA" (la de una cadena); las otras seis
-- decian "YERBA MATE SUAVE C PALO PLAYADITO X 500 GRS" y parecidas. Buscar
-- "playadito" no la encontraba.
--
-- Ahora el nombre se elige entre todas: con la marca que informan mas
-- comercios, que traiga el tamano, sin pasar de 45 caracteres (las mas largas
-- son relleno: "PAQ-500-gr.") y, entre esas, la mas corta. Y la busqueda usa
-- TODAS las descripciones y marcas juntas, asi que el producto aparece con
-- cualquiera de sus nombres. Sale del crudo del mismo dia: una lectura de tres
-- columnas, ~0,9 GiB.
nombres_crudos AS (
    SELECT
        id_producto,
        id_comercio,
        TRIM(productos_descripcion) AS descripcion,
        UPPER(TRIM(productos_marca)) AS marca
    FROM {{ source("sepa", "productos") }}
    WHERE fecha_datos = DATE('{{ fecha }}')
        AND productos_descripcion IS NOT NULL
        AND id_producto IN (SELECT id_producto FROM por_producto)
    GROUP BY 1, 2, 3, 4
),

marca_producto AS (
    SELECT
        id_producto,
        -- El ultimo criterio, el texto, es el desempate (2026-11-26): sin el,
        -- dos marcas con los mismos comercios y el mismo largo ("PUREZA D LAS
        -- SIERRAS" y "PUREZA DE LAS SIERRA") salian una u otra segun la
        -- corrida, y ~150 productos cambiaban de nombre sin que cambiara el dato.
        ARRAY_AGG(marca ORDER BY comercios DESC, LENGTH(marca) DESC, marca LIMIT 1)[OFFSET(0)] AS marca
    FROM (
        SELECT id_producto, marca, COUNT(DISTINCT id_comercio) AS comercios
        FROM nombres_crudos
        WHERE marca IS NOT NULL AND marca != ""
        GROUP BY id_producto, marca
    )
    GROUP BY id_producto
),

nombre_producto AS (
    SELECT
        n.id_producto,
        ARRAY_AGG(
            n.descripcion
            ORDER BY
                STRPOS(UPPER(n.descripcion), IFNULL(m.marca, "")) > 0 DESC,
                REGEXP_CONTAINS(n.descripcion, r"[0-9]") DESC,
                LENGTH(n.descripcion) <= 45 DESC,
                LENGTH(n.descripcion),
                n.descripcion
            LIMIT 1
        )[OFFSET(0)] AS descripcion,
        ANY_VALUE(m.marca) AS marca,
        -- Ordenado (2026-11-26): sin ORDER BY, STRING_AGG junta los textos en
        -- cualquier orden y dos corridas con los mismos datos daban otra fila en
        -- 124.606 de 225.409. Con el corte a 1.500, un producto largo perderia
        -- palabras distintas segun la corrida (medido: hoy ninguno llega al corte).
        SUBSTR(
            STRING_AGG(
                DISTINCT LOWER(CONCAT(n.descripcion, " ", IFNULL(n.marca, ""))), " "
                ORDER BY LOWER(CONCAT(n.descripcion, " ", IFNULL(n.marca, "")))
            ),
            1, 1500
        ) AS textos_busqueda
    FROM nombres_crudos AS n
    LEFT JOIN marca_producto AS m USING (id_producto)
    GROUP BY n.id_producto
)

SELECT
    ev.fecha_datos,
    -- Igual a fecha_datos salvo en una cadena que falto en el ultimo dia (ver
    -- arriba): ahi es la fecha de la que sale su precio.
    ev.fecha_precio,
    ev.id_producto,
    COALESCE(np.descripcion, cat.descripcion) AS descripcion,
    COALESCE(np.marca, cat.marca) AS marca,
    -- Todas las descripciones y marcas del producto, solo para buscar.
    COALESCE(np.textos_busqueda, LOWER(CONCAT(cat.descripcion, " ", IFNULL(cat.marca, "")))) AS textos_busqueda,
    cat.categoria,
    cat.rubro,
    ev.cadena,
    -- supermercado o farmacia (openspec comercios-regionales-y-farmacity): la
    -- farmacia compara el producto, pero Tu lista no la cuenta en los totales.
    COALESCE(ev.formato, 'supermercado') AS formato,
    ev.precio_mediano,
    ev.precio_minimo,
    ev.precio_maximo,
    ev.sucursales,
    -- El tamaño del envase, para que la pagina pueda decir "1 kg" aunque la
    -- descripcion que manda SEPA venga cortada: "PLAYADITO YERBA CON" es la
    -- descripcion completa de un paquete de 500 g, y "AMAND" es Amanda. Es el
    -- mismo en todas las filas del producto: ver tamano_producto.
    tp.tamano.cantidad_normalizada AS cantidad_normalizada,
    tp.tamano.unidad_normalizada AS unidad_normalizada,
    ev.precio_creible,
    ev.precio_en_rango,
    ev.precio_referencia,
    pp.cadenas,
    pp.empresas,
    pp.cadenas_descartadas,
    pp.precio_mas_bajo,
    pp.precio_mas_alto,
    -- stg_productos descarta precios <= 1, asi que no hay division por cero.
    ROUND((pp.precio_mas_alto - pp.precio_mas_bajo) / pp.precio_mas_bajo * 100, 1) AS diferencia_pct,
    ev.precio_creible AND ev.precio_mediano = pp.precio_mas_bajo
        AND COALESCE(ev.formato, 'supermercado') != 'mayorista' AS es_el_mas_barato,
    -- Mayoristas: unidades del bulto y su precio (NULL en las demas cadenas).
    ev.unidades_bulto,
    ev.precio_bulto
FROM evaluados AS ev
JOIN por_producto AS pp
    ON ev.id_producto = pp.id_producto
JOIN {{ ref("stg_categorias") }} AS cat
    ON ev.id_producto = cat.id_producto
LEFT JOIN tamano_producto AS tp
    ON ev.id_producto = tp.id_producto
LEFT JOIN nombre_producto AS np
    ON ev.id_producto = np.id_producto
