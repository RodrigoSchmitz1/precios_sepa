# Tasks

## 1. Descarga y conversión de Monarca

- [x] 1.1 Crear `orquestacion/scripts/descargar_monarca.py`: descarga paginada (size 1000, 2 s entre páginas, 3 reintentos) con respuesta cruda en `tiendas_online/monarca/AAAA-MM-DD/` y borrado a los 7 días; agregar `tiendas_online/` al `.gitignore`
- [x] 1.2 Validación: campos obligatorios, `totalElements` igual a lo bajado, piso del 80% contra `ultima_buena.json`; código de salida propio y motivo en el log
- [x] 1.3 Conversión pura a las 13 columnas: filtro de EAN, presentación a cantidad y unidad (o `1 UNI`), promos vigentes en hora argentina (PXQ con `totalPrice`, el resto con `unitPrice`; se descartan las que no bajan el precio), una fila por sucursal del seed
- [x] 1.4 `test_descargar_monarca.py` con respuestas grabadas: los escenarios de la spec (EAN, presentaciones, 4 tipos de promo, vencida, catálogo a la mitad, campo faltante)

## 2. Carga e ingesta

- [x] 2.1 `cargar_datos.py`: crear `sepa.productos_tiendas_online` (13 columnas + `cadena_online` + `descargado_en`, partición por `fecha_datos`) y cargar con `WRITE_TRUNCATE` en la partición más nueva de `sepa.productos`
- [x] 2.2 `cargar_datos.comercios_repetidos`: fallar si SEPA publica un `id_comercio` >= 9000
- [x] 2.3 `ingesta_backfill.py`: correr Monarca después de SEPA en cada corrida, incluso sin fechas nuevas; anotar la falla sin cortar SEPA; sumar el crudo nuevo a `tablas_con_retencion`
- [x] 2.4 Pruebas en `test_ingesta_backfill.py`: Monarca falla y SEPA se carga, SEPA falla y Monarca se carga, la partición elegida es la más nueva de SEPA

## 3. Seeds y dbt

- [x] 3.1 Geocodificar las 4 sucursales con Nominatim, revisarlas a mano y crear `seeds/sucursales_tiendas_online.csv`
- [x] 3.2 `mapeo_cadenas.csv`: columna `origen` (por defecto `sepa`) y fila `9001,1,Monarca,supermercado,false,tienda_online`
- [x] 3.3 Var `tiendas_online_activas: false`, fuente `productos_tiendas_online` en `_sources.yml` y rama nueva en `crudo_productos`
- [x] 3.4 `stg_sucursales` y `stg_comercio`: unir el seed con el interruptor encendido; exponer `origen` hasta los marts que leen formato
- [x] 3.5 `fechas_a_calcular`: `fuente_extra` acepta una lista; pasar mayoristas y tiendas online en `stg_productos` e `int_precio_producto_cadena`
- [x] 3.6 Tests: `sin_tiendas_online_con_el_interruptor_apagado.sql`; unit test de `stg_productos` con una fila de Monarca; sucursales de Monarca con coordenadas
- [x] 3.7 Validar en un dataset aparte: con el interruptor apagado los marts no cambian; con el interruptor encendido Monarca aparece en Tandil y el índice de inflación es el mismo; anotar los GiB que costó

## 4. API y frontend

- [x] 4.1 API: `origen` por cadena en Mismo producto, cadenas de la zona, mapa y promos, con tests
- [x] 4.2 Frontend: helper `textoOrigen` y aclaración "precio de su tienda online" en el detalle del producto, Tu lista y las promos; tests
- [x] 4.3 Recorrido en iPhone (WebKit, 414 px) con la zona Tandil: Mismo producto, Tu lista, mapa y promos, sin desborde

## 5. Puesta en marcha y documentación

- [x] 5.1 Correr la ingesta a mano y verificar las filas por sucursal, la proporción de presentaciones reconocidas y las promos contra la web
- [x] 5.2 Relevamiento, decisiones y costo antes y después en `docs/DECISIONES.md`

## Workflow follow-up

- Despliegue en el orden del diseño (dbt apagado → ingesta → API y frontend → interruptor), cada paso con el OK de Rodrigo
- Recomendado antes de encender: avisarle a Monarca (decisión de Rodrigo)
- Archivar el change después de verificar en producción
