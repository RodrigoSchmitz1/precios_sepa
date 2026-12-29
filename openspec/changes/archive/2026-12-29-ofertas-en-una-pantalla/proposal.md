# Ofertas en una sola pantalla

## Why

En el celular, las ofertas están repartidas en cuatro lugares: `/ofertas`, la página de cada categoría, la de cada súper y el mapa. Además, la página de un súper suma todas sus sucursales cerca: el 24-12, en Almagro, Express decía 702 ofertas y el local de Bulnes 250 tenía 55. Parado en el súper, la persona necesita ver rápido lo que hay en ese local.

## What Changes

La referencia visual es `docs/maquetas/ofertas-estilo/index.html`, aprobada el 25-12-2026.

- **Una pantalla en el celular.** Se elige el súper arriba y las góndolas siguen una debajo de la otra, con acceso directo a cada una.
- **Lo de una sucursal.** Cada súper muestra su sucursal más cercana, con su dirección y su cantidad. Se cambia desde el mapa.
- **Estantes con etiqueta de precio**, con lo que la persona compra primero y un "+" que suma a Mi compra.
- **Buscar en el lugar**, y el banco de hoy en una línea.
- **Las direcciones de hoy siguen andando** y abren la pantalla nueva en el súper o la góndola que nombran.

Fuera de alcance: la computadora, que queda igual; avisar por una palabra (hoy se avisa por producto); cambios en Inicio.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `promos`: la pantalla del celular, la sucursal, las góndolas, la búsqueda y el mapa.
- `portada`: qué hay en `/ofertas` en el celular.

## Impact

- **API:** un pedido nuevo en `main.py` y `mapa_promos.py`, en memoria. No consulta BigQuery ni cuesta plata.
- **Frontend:** componentes nuevos en `components/ofertas/`; `PromosPage`, `PromosSuperPage` y `PromosRubroPage` los usan en el celular.
- **Orden del deploy:** la API y la app van juntas.
- **Depende de** `terminar-la-compra` para la barra con Mi compra en el centro. Sin dependencias nuevas.
