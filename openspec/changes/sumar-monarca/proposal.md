# Proposal

## Why

Supermercados Monarca es el súper de referencia en Tandil, que es donde vive la gente que va a probar la app primero. No informa a SEPA: en el respaldo del 02-12-2026, en Tandil solo aparecen Carrefour, Día, Vea, la Cooperativa Obrera y Farmacity. Sin Monarca, la comparación de esa zona deja afuera al súper donde compra la mayoría.

Desde julio de 2026, Monarca tiene una tienda online ([web.monarcadigital.com.ar](https://web.monarcadigital.com.ar/)). Su buscador usa una API en JSON que responde sin cuenta. Esto se relevó el 03-12-2026:

- **Catálogo:** 7.565 productos. Se baja entero con 8 pedidos de 1.000 (`/api/products/search?page=N&size=1000`).
- **Código de barras:** 7.022 productos (93%) traen un EAN de fabricante. El resto son productos de carnicería, de la marca propia o que se venden al peso.
- **Qué trae cada producto:**
  - marca, descripción y presentación (`500grs`, `1kg`, `1,5lts`);
  - precio con IVA y precio por unidad de referencia;
  - categoría y foto;
  - promos con fecha de inicio y de fin, de 4 tipos: porcentaje, 2da al N%, NxM y precio especial.
- **Coincidencia con SEPA:**
  - 1.735 productos en común con Día Tandil y 2.568 con la Coope Tandil;
  - en total, 3.131 productos están en al menos un súper de Tandil;
  - en la mediana, Monarca cuesta entre 1% y 2% menos que esos dos.
- **Sucursales:** las 4 son de Tandil (Av. Colón 1150, Av. Perón 1295, Av. Serrano 1050 y San Martín 534). El precio online es el mismo para las 4.
- **Términos de uso:** no hay `robots.txt` y la página de términos devuelve 404. No encontramos nada que prohíba leer la API.

## What Changes

- **Descarga diaria de Monarca** en la ingesta local, después de SEPA y sin depender de SEPA:
  - baja el catálogo entero de la API pública;
  - lo pasa a las 13 columnas de `sepa.productos`;
  - lo carga en un crudo hermano, `sepa.productos_tiendas_online`, con una fila por producto y por sucursal.
- **Control de catálogo incompleto:** si la descarga trae mucho menos que la anterior, no se carga, se avisa en el log y queda el día anterior. Lo mismo pasa si la API cambió de forma.
- **Monarca como cadena de súper regional**, con comercio y sucursales propios en seeds:
  - las 4 sucursales con sus coordenadas;
  - un `id_comercio` fuera del rango de SEPA;
  - un origen `tienda_online` en `mapeo_cadenas.csv`.

  Compite como cualquier súper regional en Mismo producto, Tu lista, Tu canasta, Más barato, las promos y el mapa.
- **Promos:** cada promo vigente pasa a precio unitario y leyenda con la misma convención de SEPA. Una promo NxM o "2da al N%" queda como precio por unidad llevando N.
- **Honestidad del dato:** donde se muestra un precio de Monarca, la app dice que sale de su tienda online y no de SEPA.
- **Interruptor `tiendas_online_activas`** en dbt, apagado por defecto. La ingesta empieza a cargar enseguida, pero Monarca llega a los marts recién cuando se enciende.
- **Fuera de alcance:**
  - llevar el carrito a Monarca: no usa VTEX, y la spec del carrito ya limita las cadenas;
  - historia anterior a la primera descarga;
  - otras tiendas online;
  - categorizar con Gemini los productos que solo vende Monarca.

## Capabilities

### New Capabilities
- `precios-de-tiendas-online`: cómo se suma una cadena que no informa a SEPA a partir de su tienda online. Cubre la descarga, el formato, el control de catálogo incompleto, la identidad de la cadena y sus sucursales, las promos y la aclaración de origen en la app. Monarca es la primera.

### Modified Capabilities
<!-- Ninguna: Monarca entra como un súper regional más y las pantallas no cambian sus reglas. La aclaración de origen vive en la capacidad nueva. -->

## Impact

- **Ingesta** (`orquestacion/scripts/`):
  - script nuevo `descargar_monarca.py` (descarga, validación y paso al formato crudo) con sus pruebas;
  - `ingesta_backfill.py` lo corre después de SEPA y anota la falla sin cortar SEPA;
  - `cargar_datos.py` suma la carga del crudo hermano, con la misma retención.
- **dbt:**
  - la macro `crudo_productos` suma la rama de tiendas online;
  - las dimensiones de sucursal y comercio suman los seeds de Monarca;
  - `fechas_a_calcular` mira también el crudo nuevo;
  - test: con el interruptor apagado, ninguna fila de Monarca en los marts.
- **API:** un campo `origen` por cadena, sacado del seed, en las respuestas que ya traen la cadena.
- **Frontend:** la aclaración "precio de su tienda online" donde se nombra a Monarca con un precio.
- **Costo:** ~28 mil filas por día (7.000 productos × 4 sucursales), menos de 5 MiB. Las cargas no usan cuota, las consultas suben casi nada y la descarga es gratis. Se mide antes y después.
- **Documentación:** el relevamiento y la decisión van en `docs/DECISIONES.md`.
