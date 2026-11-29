# Proposal

## Why

A la app le faltan muchas fotos y no queda bien: Open Food Facts, la única fuente de hoy, tiene foto para 26 de los 70 productos de Más barato y 14 de los 40 básicos de Mi compra (medido el 29-11). Además tarda: en el recorrido del 29-11, 6 de 30 fotos superaron los 5 segundos. Los catálogos públicos de los súper tienen casi todas: el de Carrefour, 69 de 70 y 39 de 40, con fotos de estudio parejas, como las que muestra Convi.

## What Changes

- `/api/fotos/{codigo}` busca la foto primero en los catálogos públicos de los súper y, si ninguno la tiene, en Open Food Facts:
  - el orden es Carrefour, Jumbo, Vea, Día y, al final, Open Food Facts;
  - se toma la miniatura de 160 px, de unos 7 KB, el mismo peso que hoy;
  - se acepta el producto solo si el código de barras del catálogo coincide exacto con el pedido.
- Los productos que se pesan (códigos internos que empiezan con 2) no se buscan: cada cadena los numera a su manera y la foto podría ser de otro producto.
- Lo demás no cambia: la API sigue siendo la única que habla con terceros, pide una vez por producto e instancia, guarda el "no tiene" y responde con caché de una semana. Si alguna fuente no respondió, no se guarda "no tiene", y se reintenta la próxima vez.
- La atribución pasa a nombrar las dos fuentes: "Fotos de productos: catálogos de los supermercados y Open Food Facts (CC BY-SA)".

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `fotos-de-producto`: la foto ya no sale solo de Open Food Facts; se busca en los catálogos de los súper y después en Open Food Facts, sin los productos que se pesan, y la atribución nombra a las dos fuentes.

## Impact

- `api/fotos.py`: fuentes en cascada, búsqueda en el catálogo de cada súper, miniatura, coincidencia exacta del código, salteo de pesables.
- `api/test_fotos.py`: tests de la cascada, sin red.
- `frontend/src/components/AtribucionFotos.tsx`: el texto nuevo.
- `docs/DECISIONES.md`: la cobertura medida y por qué los súper van primero.
- Sin cambios en BigQuery ni en el peso del frontend. La memoria de la caché queda igual: tope de 3.000 fotos de unos 7 KB, cerca de 21 MB.
