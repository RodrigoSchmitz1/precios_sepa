# Proposal

## Why

Algunas fotos muestran la mano de quien sostiene el caramelo, y la zanahoria aparece con un ícono gris. Las dos fallas hacen que la app parezca poco seria. Medido el 01-01-2027 con 330 productos del sitio (las promos, los básicos y 16 búsquedas comunes):

- **Las fotos con manos salen de un error nuestro.** SEPA rellena con ceros los códigos de 8 dígitos (`0000077907943`) y los catálogos de los súper los publican sin ellos. No los encontramos y se usa Open Food Facts. Sin los ceros, 17 de los 18 casos tienen foto de catálogo.
- **Lo que se pesa nunca tiene foto.** Son 43 de los 330, casi todo frutas, verduras y quesos: su código es interno de cada cadena y no se busca.

## What Changes

- **Los códigos cortos se buscan bien,** en las fotos y en el carrito del súper, que usa la misma búsqueda.
- **Open Food Facts deja de dar fotos.** Sigue siendo la fuente de las tablas nutricionales. Sin ella, cerca del 2 % de los envasados de la muestra queda con un ícono.
- **Fotos genéricas propias** para unos 60 alimentos que se venden sueltos, todas con el mismo fondo y la misma luz. Se eligen por nombre y categoría, y la app aclara que son ilustrativas.
- **Ícono de la góndola** en lugar del carrito gris, cuando no hay ninguna foto.
- **Un interruptor por cadena:** si una pide que no usemos sus fotos, se apagan sin tocar el código.
- **Vea sale de la búsqueda de fotos.** En los 212 productos comparados tenía la misma foto que Jumbo.

Queda fuera:

- Mezclar fotos entre cadenas para que no se reconozca el origen: el derecho es sobre cada foto, así que no protege, y se leería como mala fe.
- Resolver el permiso de las fotos de catálogo. El riesgo sigue; lo ve el abogado, y la salida de fondo es que las marcas suban las suyas.
- Las fotos en Alimentos de Fitness y las promos destacadas de Inicio, que siguen eligiendo solo envasados.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `fotos-de-producto`: fuentes, códigos con ceros, genéricas para lo que se pesa, ícono por góndola e interruptor por cadena.
- `carrito-del-super`: un código con ceros de relleno coincide con el mismo código sin ellos.

## Impact

- **API**: `api/fotos.py`, `api/main.py` (`GET /api/fotos/{id}`), un módulo nuevo para las genéricas y sus imágenes, unos 2 MB dentro de la imagen de Docker. `api/carrito.py` mejora sin cambios propios.
- **Frontend**: `FotoProducto.tsx` y quienes lo usan, `AtribucionFotos.tsx`, y los lugares que tienen su propio reemplazo.
- **Costo**: cero consultas a BigQuery y ningún servicio pago.
- **Depende de Rodrigo**: generar o elegir las imágenes y aprobarlas. Lo demás se puede publicar antes.
