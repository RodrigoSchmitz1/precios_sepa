# Proposal

## Why

Monarca, el súper de referencia en Tandil, está en la app desde el 04-12 (change `sumar-monarca`), pero con el interruptor `tiendas_online_activas` apagado: nadie lo ve. Además no se baja todos los días como pide su spec. La ingesta lo baja solo cuando entra un día nuevo de SEPA, y hay días en que no entra ninguno: según los logs, el 09 y el 11-12 Monarca no se bajó (el 10, 12 y 13-12 sí). Sus promos tienen vigencia de pocos días, así que un catálogo de hace tres días ya puede mostrar promos vencidas.

Decisión de Rodrigo: no se habla con Monarca ni con nadie de Tandil hasta que esté en la app y funcionando. Se saca de este camino el aviso previo que recomendaba `sumar-monarca`.

## What Changes

- **Descarga diaria de verdad:** la ingesta baja Monarca una vez por día aunque SEPA no haya publicado. Si no hay día nuevo de SEPA, reemplaza la carga de Monarca en la última fecha de SEPA, que es la que leen los marts.
- **dbt solo si cambió algo:** se compara una huella de precios y promos con la última carga. Si Monarca no cambió, no se carga ni se dispara la transformación, porque cada corrida gasta cuota.
- **Falla a la vista:** si la descarga de Monarca falla dos días seguidos, aviso en Windows además del log. A los 3 días sin descarga buena Monarca sale sola de los marts, como ya está.
- **Encender Monarca:** `tiendas_online_activas: true`, verificado en los marts y en la app con zona Tandil antes de dar el change por terminado.
- **Sin contacto con Monarca** hasta que funcione en producción.

## Capabilities

### New Capabilities
<!-- ninguna -->

### Modified Capabilities
- `precios-de-tiendas-online` (todavía en el change `sumar-monarca`, sin archivar): el catálogo diario no depende de que SEPA publique y la cadena queda encendida.

## Impact

- `orquestacion/scripts/ingesta_backfill.py` (`fecha_para_tiendas_online`, `procesar_tiendas_online`), `descargar_monarca.py` (huella) y sus tests.
- `dbt_project.yml` (interruptor).
- Producción: la corrida de dbt con Monarca y la app en Tandil. La API y el frontend no cambian: la aclaración "precio de su tienda online" ya está desplegada desde la rev 00065.
- Cuota: los días sin SEPA y con cambios en Monarca hay una corrida de dbt que hoy no existe (hasta ~12 GiB, a medir). El tope diario es 32 GiB.
- `docs/DECISIONES.md`: cambia "Cuándo se baja" en la sección de Monarca.
