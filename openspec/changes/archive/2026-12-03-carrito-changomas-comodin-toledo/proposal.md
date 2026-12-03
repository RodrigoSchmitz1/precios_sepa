# Proposal

## Why

"Llevá tu compra" quedó solo para Carrefour y Día, porque son los súper donde el carrito se arma de un toque (alguno de los dos está en el 74 % de las zonas). El 03-12 se probaron las demás cadenas de la app:

- **ChangoMás, Comodín y Toledo:** usan VTEX, igual que Carrefour. El carrito armado desde la API se abre en `/checkout/?orderFormId=…` con las cantidades exactas (arroz 3, yerba 1, aceite 2) y sin cartel de sesión.
- **Abrirlos en la portada no sirve:** con `/?orderFormId=…`, como se hace en Día, las tres cadenas no toman el carrito.

Sumarlas lleva la cobertura de 412 a 434 zonas (78 %).

## What Changes

- **"Llevá tu compra" se ofrece también para:**
  - ChangoMás (Changomas, SuperChangomas e HiperChangomas, que venden en masonline.com.ar);
  - Comodín (Comodín y Maxi Comodín, en comodinencasa.com.ar);
  - Toledo (toledodigital.com.ar).
- **Mismo método que Carrefour:** carrito armado en la API y link al checkout del súper.
- Si la cifra es de un súper sin carrito, arranca en el más barato de los súper con carrito de la zona, no solo entre Carrefour y Día.
- Lo que el súper no tiene online, o que su catálogo da como no disponible, se nombra como hoy.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `carrito-del-super`: suma ChangoMás, Comodín y Toledo. El requisito "Carrito cargado de un toque en Carrefour y Día" pasa a llamarse "Carrito cargado de un toque" y vale para los cinco súper.

## Impact

- **API:** `api/carrito.py` (tabla de cadenas) y `api/test_carrito.py`.
- **Frontend:** `utils/carritoDelSuper.ts` y `LlevarAlSuper.test.tsx`.
- `docs/DECISIONES.md`.
