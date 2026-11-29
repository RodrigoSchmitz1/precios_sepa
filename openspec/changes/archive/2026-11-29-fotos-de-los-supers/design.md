# Design

## Context

`api/fotos.py` hoy hace dos pedidos a Open Food Facts por producto: el JSON del producto y la imagen. Tiene una caché en memoria de hasta 3.000 entradas que también guarda el "no tiene" (`SIN_FOTO`), un semáforo de 4 pedidos simultáneos y un timeout de 5 s. Si falla la red, lanza `SinRed` y no guarda nada. `main.py` responde 200 con caché de una semana, 404 con caché de un día, y 503 ante `SinRed`.

Carrefour, Jumbo, Vea y Día corren sobre VTEX y publican la búsqueda de catálogo `GET /api/catalog_system/pub/products/search?fq=alternateIds_Ean:{codigo}`, sin clave. La respuesta es una lista de productos, cada uno con `items[]`. Cada item trae su `ean` y sus `images[].imageUrl`, por ejemplo `https://carrefourar.vteximg.com.br/arquivos/ids/914012/7790070433114_01.jpg?v=…`. VTEX sirve la miniatura cuando al id se le agrega `-ancho-alto`, como en `/arquivos/ids/914012-160-160/…`: unos 7 KB contra los 368 KB del original. Los `robots.txt` de los cuatro sitios no restringen `/api/`.

Cobertura medida el 29-11 sobre los 70 ejemplos de Más barato:

| Fuente | Ejemplos de Más barato (70) |
|---|---|
| Carrefour | 69 |
| Jumbo | 65 |
| Vea | 65 |
| Día | 47 |
| Open Food Facts | 26 |

En los 40 básicos, Carrefour tiene 39 y Open Food Facts 14.

## Goals / Non-Goals

**Goals:**
- Que casi todo producto que se ve en la app tenga foto, con el mismo peso por foto que hoy.
- Que la búsqueda siga siendo barata para los sitios: un pedido por fuente y por producto, y solo hasta encontrarla.

**Non-Goals:**
- Guardar las fotos fuera de la memoria de la instancia (Cloud Storage u otro). Se reconsidera si las instancias se reinician seguido y los pedidos repetidos se notan.
- Fotos de los productos que se pesan.
- Más fuentes que estas cuatro cadenas y Open Food Facts. Coto, ChangoMás y otras no corren sobre VTEX o no se midieron.

## Decisions

**Los catálogos de los súper van antes que Open Food Facts.** Al proponer el cambio dije "detrás de Open Food Facts", pero el orden inverso es mejor:
- Las fotos de catálogo son de estudio y parejas, el aspecto que se busca.
- Open Food Facts tiene fotos sacadas por usuarios y a veces tarda más de 5 s. En el recorrido del 29-11 pasó con 6 de 30.
- Con Carrefour primero, 97 de cada 100 productos se resuelven con una consulta de catálogo y una miniatura.

Lo que se resigna: preferir la fuente de licencia abierta. Open Food Facts queda como último recurso.

**El orden de los catálogos es Carrefour, Jumbo, Vea, Día.** Va por cobertura medida. Vea comparte catálogo con Jumbo (los dos son Cencosud) y casi nunca suma algo, pero cuesta un pedido solo cuando Jumbo no lo tiene.

**El código tiene que coincidir.** Se recorre `items[]` y se usa el item cuyo `ean` es igual al pedido. Si ninguno coincide, esa fuente cuenta como "no tiene". Esto evita mostrar la foto de otro producto si el filtro del catálogo devuelve algo aproximado.

**Miniatura por URL.** Al segmento `/arquivos/ids/{id}/` se le inserta `-160-160` y se descarta la query. Solo se aceptan URLs `https://` de hosts que terminen en `.vteximg.com.br` o `.vtexassets.com`. Si la URL no tiene el formato esperado, esa fuente cuenta como "no tiene", en vez de bajar la foto grande.

**Pesables fuera.** Un código de 13 dígitos que empieza con 2 pertenece al rango GS1 de uso interno de cada cadena. Se responde "no tiene" sin red. Las demás longitudes que empiezan con 2 no son internas y se buscan igual.

**La falla de red no se confunde con "no tiene".** Se recorren las fuentes en orden:
- Una fuente que da error de red o timeout se anota y se sigue con la próxima.
- Si alguna fuente da foto, se guarda y se sirve.
- Si ninguna da foto y alguna falló por red, se lanza `SinRed`: no se guarda nada y `main.py` responde 503 como hoy.
- Si todas respondieron "no tiene", se guarda `SIN_FOTO`.

**Cada fuente es una función con la misma forma.** `buscar(codigo, leer) -> bytes | SIN_FOTO`, que lanza `SinRed` si falla la red. La cascada es una lista de fuentes, y los tests inyectan `leer` sin red, como hoy.

**El semáforo de 4 se mantiene, compartido por todas las fuentes.** El timeout baja a 4 s por pedido, para que la cascada completa en el peor caso no supere unos 20 s. En la práctica son 1 o 2 pedidos.

## Risks / Trade-offs

- **[Las fotos son de los súper y de las marcas, no tienen licencia abierta]** → Se usan solo para identificar el producto, en miniatura, con la fuente nombrada, como hacen los comparadores. Si una cadena lo pide, se saca su fuente de la lista en una línea.
- **[VTEX cambia la API o bloquea el User-Agent]** → La cascada sigue con la próxima fuente, y en el peor caso queda Open Food Facts como hoy. Un test de humo manual en el recorrido detecta el cambio.
- **[Un reinicio de instancia vacía la caché y repite pedidos]** → Son pocos: unos 110 productos distintos en las pantallas principales, y el navegador guarda la foto una semana.
- **[Un catálogo devuelve la foto de una variante (otro tamaño u otro sabor) con el mismo EAN]** → Es el EAN que la propia cadena asigna a ese producto. Se acepta.

## Migration Plan

Se despliega junto con la API, sin datos que migrar. Las fotos que ya estaban en la caché del navegador, o los 404 de un día, se renuevan solas. Para volver atrás alcanza con revertir el commit.
