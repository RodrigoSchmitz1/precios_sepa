{#
  La tabla la llena ingesta (ultimos_de_ausentes.py). Se crea vacia desde dbt
  para que los modelos que la leen no fallen antes de la primera ausencia. Es
  DDL: no gasta cuota. Mismas columnas que COLUMNAS de ese script.
#}
{% macro crear_productos_de_ausentes() %}
CREATE TABLE IF NOT EXISTS `{{ target.project }}.sepa.productos_de_ausentes` (
    id_comercio STRING, id_bandera STRING, id_sucursal STRING, id_producto STRING,
    productos_descripcion STRING, productos_cantidad_presentacion STRING,
    productos_unidad_medida_presentacion STRING, productos_marca STRING,
    productos_precio_lista STRING, productos_precio_unitario_promo1 STRING,
    productos_leyenda_promo1 STRING, productos_precio_unitario_promo2 STRING,
    productos_leyenda_promo2 STRING, cadena STRING, fecha_datos DATE
)
{% endmacro %}
