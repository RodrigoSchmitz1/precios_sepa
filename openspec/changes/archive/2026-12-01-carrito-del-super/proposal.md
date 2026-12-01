# Proposal

## Why

Hoy Changuito le dice a la persona dónde le conviene su compra, pero después tiene que armarla de nuevo, producto por producto, en la app o la web del súper. Es justo lo que Convi cobra ("cargar la lista en el sitio del supermercado"). Changuito ya sabe el código de barras de cada producto y, por las fotos, consulta los catálogos públicos de los súper. Con eso puede dejar la compra lista en el súper, sin vender nada ni intervenir en el pago: la compra sigue siendo del súper.

Lo probé el 01-12 con un navegador sin sesión, con tres productos:

- **Carrefour y Día:** un link con los productos los deja cargados en el carrito.
- **Cantidades en Carrefour:** su link de carrito mezcla las cantidades cuando son distintas. Pero el carrito se puede armar desde la API con la API pública de checkout de VTEX (`orderForm`) y abrirse con `/checkout/?orderFormId=…`. Así el navegador lo abre con todos los productos y las cantidades exactas (probado con 3, 1 y 2).
- **Jumbo, Disco y Vea:** su checkout ignora el `orderFormId`; el carrito se arma en la API (con `sc=32`), pero el sitio no lo abre.
- **Jumbo, Disco y Vea:** no aceptan ese link; vuelven a la portada con el carrito vacío. Sí abren la búsqueda por código de barras (`/{ean}?_q={ean}&map=ft`) con el producto exacto.
- **Coto:** no tiene un link para cargar el carrito; "Agregar" pide sesión. Sí abre la búsqueda por código de barras (`/productos/{ean}`) con el producto exacto.

## What Changes

- **En Mi compra, debajo de la cifra, "Llevá tu compra a {súper}"**, para la cadena de la cifra y, a elección, otra de la zona que tenga tienda online:
  - **Carrefour y Día: "Cargar en el carrito de {súper}".** Un toque abre el sitio del súper con todos los productos en el carrito, con las cantidades exactas de Mi compra. La persona no tiene que hacer nada más que revisar y pagar en el súper.
  - **Jumbo, Disco, Vea y Coto: "Armá el carrito en {súper}".** Una lista con un botón por producto que abre ese producto en el sitio del súper, para tocar "Agregar". Cada producto se marca como hecho, y eso queda guardado en el teléfono.
  - Los productos que el súper no tiene online se nombran aparte.
  - Se aclara que el precio online puede no ser el de la sucursal.
- **API: `POST /api/carrito`** con la cadena y los productos de la lista:
  - Para Día devuelve su link de carrito. Para Carrefour arma el carrito en el súper (API de checkout pública, sin cuenta de nadie) y devuelve el link que lo abre. Busca el código interno de cada producto en el catálogo del súper por código de barras, con caché, como las fotos.
  - Para Jumbo, Disco, Vea y Coto devuelve el link de búsqueda de cada producto.
  - No consulta BigQuery ni guarda la lista.
- **Lo que el súper no tiene online:** si un producto no está en su catálogo, va en la lista de faltantes.

## Capabilities

### New Capabilities

- `carrito-del-super`: llevar la compra de Mi compra al sitio del súper. Carrito cargado de un toque donde el súper lo permite, y lista de productos para ir agregando donde no.

### Modified Capabilities

(ninguna)

## Impact

- **API:**
  - `api/carrito.py` (nuevo): links por cadena y búsqueda del código interno en el catálogo, reutilizando la consulta de catálogo de `fotos.py`;
  - `api/main.py`: endpoint;
  - tests.
- **Frontend:**
  - `components/LlevarAlSuper.tsx` (nuevo), dentro de `TuLista.tsx`;
  - `api/client.ts`;
  - tests.
- **Sin cambios** en BigQuery ni en el costo.
- **Dependencias:** los endpoints públicos de los súper, igual que las fotos. Si uno cambia, esa cadena pasa a la lista por producto o se oculta.
- **Fuera de este change:**
  - ChangoMás, La Anónima y las regionales (no se probaron);
  - "cambialo por este y ahorrás";
  - medir cuántos carritos se arman (va con las señales, que siguen apagadas).
