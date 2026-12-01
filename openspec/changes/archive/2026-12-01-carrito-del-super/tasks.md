# Tasks

## 1. API

- [x] 1.1 Extraer de `fotos.py` la búsqueda del item por código de barras (`_item_en_catalogo`, que devuelve el item con su `itemId`, `sellerId` e imágenes) y usarla en las fotos sin cambiar su conducta. Los tests de fotos siguen pasando.
- [x] 1.2 `api/carrito.py`:
  - tabla de cadenas con modo `link` (Carrefour, Market, Express → carrefour.com.ar; Día) y modo `lista` (Jumbo, Disco, Vea, Coto) con su plantilla de búsqueda;
  - resolución de SKU con caché, que no guarda las fallas de red;
  - armado del link de carrito con `sc=1`;
  - para Carrefour, el carrito armado con la API de checkout (`orderForm`) y el link `/checkout/?orderFormId=…`; si falla, el link de carrito de a 1 con la lista de cantidades a corregir;
  - `faltan` para lo que no está en el catálogo.
- [x] 1.3 `POST /api/carrito` con `{cadena, items: [{id_producto, cantidad}]}`:
  - hasta 100 productos;
  - cantidades de 1 a 99;
  - una cadena no soportada da 422;
  - no consulta BigQuery.
- [x] 1.4 Tests sin red (`test_carrito.py`):
  - link de Día con tres productos y sus cantidades;
  - en Carrefour, Market y Express van al mismo sitio;
  - Carrefour arma el carrito con las cantidades exactas (pedidos simulados al checkout) y devuelve el link con el `orderFormId`;
  - si el checkout de Carrefour falla, cae al link de a 1;
  - un producto que no está va a `faltan` y el link lleva el resto;
  - lista de Coto y de Jumbo con las URLs de búsqueda;
  - una cadena no soportada da 422;
  - el caché pide una sola vez por producto;
  - una falla de red no se guarda;
  - el endpoint no toca BigQuery.

## 2. Frontend

- [x] 2.1 `api/client.ts`: `llevarAlSuper(cadena, items)`, con `POST`.
- [x] 2.2 `components/LlevarAlSuper.tsx`:
  - cadena inicial (la de la cifra si está soportada) y selector entre las soportadas de la zona;
  - modo `carrito`: faltantes, aclaraciones (precio online) y un botón "Cargar en el carrito de {súper}" que abre en pestaña nueva;
  - modo `lista`: un renglón por producto con foto, nombre, cantidad, "Abrir en {súper}" y tilde guardado por cadena y huella de la lista;
  - estados de carga y de error.
- [x] 2.3 Incluirlo en `TuLista.tsx`, debajo de la cifra y las tarjetas, solo con zona y alguna cadena soportada en la zona.
- [x] 2.4 Tests:
  - con Día como cifra, el botón abre el link devuelto;
  - en Carrefour con cantidades distintas se ve un solo botón;
  - en Coto, la lista con un link por producto, y el tilde sobrevive a recargar;
  - sin zona no aparece;
  - una zona sin cadenas soportadas no lo muestra.

## 3. Verificación y documentación

- [x] 3.1 API: `unittest` completo. Frontend: `tsc -b`, `eslint`, `vitest`, `build`.
- [x] 3.2 Con la API local y WebKit:
  - armar el link de Día y el de Carrefour (con cantidades distintas) para la lista de ejemplo de Palermo, abrirlos y leer el `orderForm` del súper para confirmar los productos y las cantidades exactas;
  - abrir dos links de Coto y de Jumbo y confirmar que muestran el producto;
  - recorrido a 414 px sin desborde.
- [x] 3.3 `docs/DECISIONES.md`: lo medido por cadena y por qué Cencosud y Coto van como lista.
