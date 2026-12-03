# Proposal

## Why

"Llevá tu compra al súper" anda parejo solo en Carrefour. En Día el carrito se arma, pero el link abre la página de pago, que muestra "sesión expirada" y pide iniciar sesión: lo vio Rodrigo el 03-12 y se reprodujo. En Jumbo, Disco, Vea y Coto queda un botón por producto, que es más trabajo que armar el carrito uno mismo.

Rodrigo prefiere no mostrar los súper donde no anda. Carrefour y Día son las cadenas con más locales del país y, con nuestros datos, alguno de los dos está en 412 de las 555 zonas (74 %) y en las 52 de CABA.

Se probó el 03-12: si el carrito de Día se arma en la API (igual que el de Carrefour) y se abre en la portada de Día (`/?orderFormId=…`) en lugar del pago, queda cargado con las cantidades exactas y sin el cartel.

## What Changes

- **Solo Carrefour y Día:**
  - "Llevá tu compra" se ofrece solo para Carrefour (Hiper, Market, Express) y Día, y solo si alguno está en la zona.
  - Arranca en el de la cifra si es uno de los dos. Si la cifra es de otro súper, arranca en el más barato de los dos y muestra su total, para que se vea la diferencia.
- **Día como Carrefour:** el carrito de Día también se arma en la API y se abre en la portada de Día, con las cantidades exactas y sin "sesión expirada".
- **BREAKING:** salen Jumbo, Disco, Vea y Coto del bloque, junto con la lista producto por producto y sus tildes. La API responde 422 para esas cadenas.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `carrito-del-super`: solo Carrefour y Día. Día pasa a carrito armado en la API y se abre en su portada. Se retira la lista por producto.

## Impact

- **API:** `api/carrito.py` (tabla de cadenas, Día con `orderForm` y link a la portada, sin modo lista) y `api/test_carrito.py`.
- **Frontend:**
  - `utils/carritoDelSuper.ts`;
  - `components/LlevarAlSuper.tsx`, sin modo lista y con el total cuando no es la cadena de la cifra;
  - `TuLista.tsx`, que le pasa los totales;
  - tests.
- Los tildes guardados (`changuito.carrito.v1:*`) quedan sin uso.
