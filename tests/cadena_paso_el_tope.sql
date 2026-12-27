-- Falla el dia en que una cadena pasa el tope de arrastre y sale del sitio,
-- una sola vez por ausencia (openspec avisar-cadena-ausente).
--
-- cadenas_del_ultimo_dia_completas avisa el primer dia que falta, comparando
-- con el anterior; desde el segundo dia pasa en verde. Este control avisa
-- cuando la ausencia ya se nota: la cadena dejo de compararse.
--
-- detectada_el no cambia mientras dure la ausencia, asi que un dia nuevo sin la
-- cadena no vuelve a fallar. Volver a correr el mismo dia, si.
--
-- Los comercios que SEPA no publica todos los dias (informe_diario) no cuentan.
-- La tabla tiene una fila por ausencia: unos pocos KB.

SELECT cadena, ultimo_precio, detectada_el
FROM {{ ref("historico_cadenas_ausentes") }}
WHERE informe_diario
    AND detectada_el = fecha_datos
    AND fecha_datos = DATE('{{ ultima_fecha(ref("int_precio_producto_cadena")) }}')
