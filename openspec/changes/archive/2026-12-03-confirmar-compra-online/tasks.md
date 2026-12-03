# Tasks

## 1. Compra pendiente

- [x] 1.1 `utils/compraOnline.ts`:
  - `guardarPendiente`, `leerPendiente` (descarta la que tiene más de 3 días) y `descartarPendiente`;
  - `gastoDeCompraOnline(pendiente, {total, fecha}, pago?)`, que arma el `Gasto` con origen "online" y una línea por producto.

  Tests, incluido el vencimiento y el reemplazo.
- [x] 1.2 `LlevarAlSuper`: recibe los precios y las categorías de los productos (desde `TuLista`) y, al tocar el botón, guarda la pendiente con los productos llevados (sin `faltan`) y su total estimado. Test.

## 2. Confirmar y guardar

- [x] 2.1 `ConfirmarCompraOnline.tsx`:
  - pregunta, "Sí" con total, fecha y con qué pagaste, y "No la hice";
  - guardar suma el gasto con `pagoDelGasto` y borra la pendiente.

  Tests.
- [x] 2.2 Incluirla arriba de Mi compra (`TuLista`) y de Mis gastos (`GastosPage`). En Mis gastos, el gasto nuevo se ve sin recargar.

## 3. Origen "online"

- [x] 3.1 `types`: `origen: "foto" | "mano" | "online"`. Ayudante `conProductos`. Cambiar `GastosPage`, `TicketGuardado`, `compraHabitual`, `ahorroDelMes` y `excelGastos` donde corresponda. Etiquetas "🛒 Compra online en {súper}" y "Compra online" en el Excel. Tests: lo que más compraste y la compra habitual cuentan la compra online, y el Excel la nombra.

## 4. Verificación

- [x] 4.1 `tsc -b`, `eslint`, `vitest`, `build`. La API no cambia.
- [x] 4.2 Recorrido en WebKit a 414 px:
  - lista de ejemplo en Palermo;
  - "Cargar en el carrito de Día";
  - volver a Mi compra, ver la pregunta, confirmar con otro total;
  - ver el gasto en Mis gastos con sus productos;
  - "No la hice" en otra compra.

  Sin desborde ni errores.
