# Design

## Context

- **Lo que ya existe en la API.** `api/fotos.py` ya consulta el catálogo público de Carrefour, Jumbo, Vea y Día (VTEX) por código de barras (`/api/catalog_system/pub/products/search?fq=alternateIds_Ean:{ean}`). Acepta solo el item cuyo `ean` coincide exacto y usa un semáforo y un `User-Agent` propio. El mismo JSON trae, para ese item, `itemId` (el SKU de la tienda) y `sellers[0].sellerId`.
- **Lo que hay en Mi compra.** `TuLista.tsx` calcula la cadena de la cifra (`elegida`) y la vista de la zona con sus cadenas completas.
- **Lo que se midió el 01-12 con WebKit sin sesión:**

| Cadena | Link de carrito `/checkout/cart/add?sku=…&qty=…&seller=…&sc=1` | Búsqueda por código de barras |
|---|---|---|
| Día | Carga todos los productos, con sus cantidades | — |
| Carrefour | Con cantidades distintas, las ordena de menor a mayor y las asigna a los SKU ordenados como texto; repetir un SKU no suma. Con la misma cantidad en todos, queda exacto. Dos links seguidos se suman, y repetir uno no duplica: fija la cantidad | — |
| Jumbo, Disco, Vea | Vuelve a la portada con el carrito vacío (probado con `sc` 1, 2, 3, 32 y sin `sc`). El carrito se puede armar en la API con `sc=32`, pero su checkout ignora el `orderFormId` y no lo abre | `/{ean}?_q={ean}&map=ft` muestra el producto exacto |
| Coto | No existe; "Agregar" no hace nada sin sesión | `/productos/{ean}` muestra el producto exacto |

## Goals / Non-Goals

**Goals:**
- Dejar la compra cargada en el súper con el menor esfuerzo posible en cada cadena.
- No guardar la lista ni sumar costo de BigQuery.

**Non-Goals:**
- Comprar o pagar desde Changuito. Tampoco loguearse en el súper por la persona.
- Mantener sincronizado el carrito, por ejemplo vaciarlo antes de cargar.
- Cadenas no probadas: ChangoMás/MasOnline, La Anónima y regionales.
- Medir el uso (va con las señales anónimas, apagadas).

## Decisions

**Dos modos por cadena, en una tabla de `api/carrito.py`:**
- `carrito`: Carrefour (también Market y Express, que venden en carrefour.com.ar), con el carrito armado en la API; y Día, con su link de carrito.
- `lista`: Jumbo, Disco, Vea y Coto, con su plantilla de búsqueda por código de barras.

Una cadena fuera de la tabla responde 422. Si Cencosud o Coto habilitan un link de carrito, la cadena pasa de `lista` a `link` en una línea.

**El código interno se busca en el catálogo con la consulta de `fotos.py`.** Se extrae la búsqueda del item (`_item_en_catalogo`) para que la usen las fotos y el carrito. El carrito guarda en un caché propio, con tope, `(base, ean) → (sku, seller)` o "no está", con la misma regla que las fotos: una falla de red no se guarda como "no está". Los productos se resuelven con el semáforo compartido. Para una lista de 12 productos en frío son 12 consultas al catálogo, de unos 0,5 s cada una, de a 4 en paralelo.

**Carrefour: el carrito se arma en la API.** Su link de carrito mezcla cantidades distintas, y un carrito distinto del de Changuito se lee como un error de Changuito. La API arma el carrito con la API pública de checkout de VTEX:
1. `POST /api/checkout/pub/orderForm` crea un carrito anónimo.
2. `POST /api/checkout/pub/orderForm/{id}/items` le carga los productos.
3. Devuelve `https://www.carrefour.com.ar/checkout/?orderFormId={id}#/cart`.

Se probó el 01-12 en un navegador nuevo: abre ese mismo carrito con arroz 3, yerba 1 y aceite 2, exactos. No usa ninguna cuenta: es un carrito anónimo que la persona hace suyo al abrirlo. Alternativas descartadas: un link por cantidad (más de un toque) y avisar "revisá las cantidades" (deja un carrito mal armado). Si un día falla, se cae al link de un toque con todos los productos de a 1 y la lista de los que tienen otra cantidad.

**Lista por producto en Jumbo, Disco, Vea y Coto.** La API arma la URL de búsqueda por código de barras de cada producto, sin consultar a nadie. El frontend muestra cada producto con "Abrir en {súper}" (pestaña nueva) y la cantidad, y un tilde de "agregado". El tilde se guarda en `localStorage` con una clave hecha de la cadena y la huella de la lista (ids y cantidades), así una lista distinta arranca de cero.

**El bloque "Llevá tu compra a {súper}"** va en Mi compra, debajo de la cifra y de las tarjetas:
- arranca en la cadena de la cifra si está soportada; si no, en la primera soportada de la zona;
- trae un selector chico ("Llevarla a: Día · Coto · Jumbo") con las cadenas soportadas de la zona;
- el pedido a la API sale recién al abrir el bloque o al tocar el botón, no al cargar Mi compra.

**Privacidad.** La lista va por `POST`, en el cuerpo. A los súper solo se les consulta el código de barras: nada de la persona. El link del carrito lo abre la persona en su navegador, con su propia sesión en el súper si la tiene.

## Risks / Trade-offs

- **[Un súper cambia la ruta o bloquea el `User-Agent`]** → La cadena falla y el bloque dice que no se pudo armar. Se pasa a `lista`, que solo usa la búsqueda.
- **[El carrito del súper ya tenía cosas]** → En Día, el link suma a lo que había. En Carrefour se abre un carrito nuevo con la compra de Changuito: si la persona tenía otro armado, no se mezcla. Se aclara en una línea según la cadena.
- **[Precio online distinto al de la sucursal, o sin stock online]** → Se aclara. La cifra de Changuito sigue siendo la de SEPA por sucursal.
- **[Carrefour cambia cantidades]** → Aviso por producto, como se explicó arriba.
- **[Los súper no quieren tráfico desde un comparador]** → Es su propio link público de carrito y su buscador: les llega un carrito armado, sin intermediar la compra.

## Migration Plan

Se despliega con la API y el frontend, sin datos que migrar. Para volver atrás alcanza con revertir el commit.
