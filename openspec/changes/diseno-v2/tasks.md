# Tasks

## 1. Fotos

- [x] 1.1 Sumar `GET /api/fotos/{id_producto}` en la API:
  - valida el código;
  - guarda en caché con tope las fotos y los "no tiene";
  - limita los pedidos simultáneos;
  - pone timeout;
  - responde 200, 404 o 503 con su `Cache-Control`.

  Verificar con `api/test_fotos.py`, simulando Open Food Facts y sin red: código inválido sin pedido, segunda vez desde caché, sin foto con 404 guardado y error de red con 503 sin guardar.
- [x] 1.2 Crear el componente `FotoProducto` (carga diferida, tamaño fijo, ícono si falla) y la línea de atribución. Verificar con un test: `onError` muestra el ícono y la fila no cambia de tamaño.

## 2. Reglas compartidas

- [x] 2.1 Sumar en `utils/promosBancarias.ts` `costoFinal`, `opcionesDelDia`, `cifraConTarjeta` y `mejorDiaDeCadena`. Verificar con tests: el viernes con Cuenta Digital (Market a $ 48.252 contra Día a $ 54.619), sin tarjetas igual que `cifraDeLista`, reintegro con tope ordenado por costo final y el mejor día de Carrefour con Mercado Pago (jueves).
- [x] 2.2 Escribir `useCotizacionLista`, con caché por clave compartida entre componentes. Verificar con un test: dos componentes con la misma lista hacen un solo pedido.

## 3. Mi compra

- [x] 3.1 Hacer la cifra principal con `cifraConTarjeta`:
  - las dos opciones lado a lado;
  - el aviso "Calculado con tus tarjetas · Cambiar";
  - las dos cifras cuando es reintegro.

  Verificar con tests de la spec ("Con tu tarjeta un viernes") y sin tarjetas.
- [x] 3.2 Poner en las filas de `TuLista` la foto, el nombre en dos líneas, los chips de promo de góndola y "Más barato en X". Verificar a 375 px.
- [x] 3.3 Hacer "Otras opciones hoy" a la vista:
  - las cadenas con su total y su promo del día;
  - la compra en 2 súper;
  - el mejor día de cada cadena.

  El detalle y el total con promos de góndola quedan plegados, y `ConQuePagar` se integra ahí. Verificar con tests (el día que conviene) y a 375 px.

## 4. Más barato

- [x] 4.1 API: `GET /api/mismo-producto/ejemplos-por-categoria`, armado una vez por índice. Verificar con un test en `api/`.
- [x] 4.2 Frontend:
  - la líder en una línea;
  - el selector Alimentos · Limpieza · Higiene · Otros;
  - la grilla de tarjetas con foto, ganadora con su color y porcentaje;
  - al tocar, el detalle de hoy.

  Verificar con tests (cambiar de rubro filtra y tocar abre el detalle) y a 375 px.

## 5. Mis gastos

- [x] 5.1 Sumar `Gasto.pago` y el selector "¿Con qué pagaste?" (opcional, entre Mis tarjetas) en `AnotarMonto` y en la revisión de `CargarTicket`. Al guardar, calcular el ahorro con la promo vigente de ese día y esa cadena. Verificar con tests: Cuenta Digital un viernes en Carrefour guarda $ 2.385 sobre $ 15.902, y sin elegir no guarda nada.
- [x] 5.2 Hacer "Lo que ahorraste":
  - la barra apilada de promos de góndola y promos del banco;
  - "podías ahorrar más" cuando se puede calcular;
  - la invitación a marcar con qué pagás.

  Verificar con tests de la spec.
- [x] 5.3 Pasar los rubros a barras con ícono (con el mapa de rubro a emoji en un solo lugar), sacar la dona y sumar "Lo que más compraste" con fotos (4). Ajustar los movimientos para que digan con qué se pagó y el ahorro del banco. Verificar con los tests de `GastosPage` actualizados y a 375 px.

## 6. Portada

- [x] 6.1 Pasar `PromosBancariasHoy` a "Con qué pagar esta semana":
  - chips de los 7 días;
  - "Tu mejor opción" con la cotización compartida;
  - las promos de otro segmento atenuadas.

  Verificar con tests (mejor opción el viernes, cambiar de día recalcula) y que "Las promos del día" sigue en la primera pantalla a 375 px.

## 7. Cierre

- [x] 7.1 Correr tests, lint y build del frontend y los tests de la API. Recorrer en WebKit a 414 px Mi compra (con y sin tarjetas), Más barato, Mis gastos (ejemplo y real) y la portada, sin desbordes ni errores. Medir cuánto suben el archivo principal y la memoria de la API.
- [x] 7.2 Anotar en `docs/DECISIONES.md`: las fotos por la API y por qué, la cifra con tarjeta y el costo final solo para ordenar, el ahorro bancario congelado en cada gasto y la vidriera de Más barato.
