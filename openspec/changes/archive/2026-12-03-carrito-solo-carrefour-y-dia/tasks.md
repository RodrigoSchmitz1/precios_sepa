# Tasks

## 1. API

- [x] 1.1 `carrito.py`:
  - solo Carrefour, Market, Express y Día, todos en modo `carrito`;
  - Día arma el `orderForm` y devuelve `{base}/?orderFormId={id}`; Carrefour sigue con su link al checkout;
  - fuera el modo `lista`;
  - si el checkout falla, el link de a 1 con `corregir`.
- [x] 1.2 `test_carrito.py`:
  - Día arma el carrito y devuelve el link a la portada;
  - Coto, Jumbo y Maxi dan 422;
  - el resto como antes.

## 2. Frontend

- [x] 2.1 `utils/carritoDelSuper.ts`: solo Carrefour (tres banderas, un sitio) y Día; fuera los tildes.
- [x] 2.2 `LlevarAlSuper.tsx`:
  - recibe los totales de la zona;
  - arranca en la cadena de la cifra si es Carrefour o Día; si no, en la más barata de las dos, con "Tu compra en {súper}: $ X";
  - fuera el modo lista.
- [x] 2.3 `TuLista.tsx`: le pasa las cadenas completas de la zona.
- [x] 2.4 Tests:
  - con cifra en Coto arranca en el más barato de los dos y muestra su total;
  - una zona solo con Jumbo y Coto no lo muestra;
  - Market y Express son una sola opción.

## 3. Verificación y documentación

- [x] 3.1 API: `unittest` completo. Frontend: `tsc -b`, `eslint`, `vitest` y `build`.
- [x] 3.2 Armar con la API local el carrito de Día y el de Carrefour, abrirlos en WebKit, leer el `orderForm` (cantidades exactas) y confirmar que Día no muestra "sesión expirada". Recorrido de Mi compra a 414 px.
- [x] 3.3 `docs/DECISIONES.md`: por qué solo Carrefour y Día, la cobertura medida y el arreglo de Día.
