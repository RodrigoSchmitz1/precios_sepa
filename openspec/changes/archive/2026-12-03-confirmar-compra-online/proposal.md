# Proposal

## Why

Cuando alguien lleva su compra a Carrefour, Día, ChangoMás, Comodín o Toledo con "Llevá tu compra", Changuito sabe exactamente qué productos y cantidades mandó, a qué súper y a cuánto. Pero no sabe si la persona compró, ni qué cambió en el súper.

Hoy esos datos se pierden. Mis gastos solo tiene el detalle por producto si se lee la foto del ticket, y eso usa Gemini pago, que sigue apagado. Con una sola confirmación ("¿Hiciste la compra?"), cada compra online entra a Mis gastos con todos sus productos, gratis. Así se llenan "Lo que ahorraste" y "Lo que más compraste", y queda el dato por producto que Changuito Empresas va a necesitar.

Consultar al súper si la compra se hizo no corresponde: el carrito pasa a ser de la persona y el súper lo protege. Además sería mirar su compra sin preguntarle.

## What Changes

- **Al tocar "Cargar en el carrito de {súper}"**, el teléfono guarda una compra pendiente: el súper, cada producto con su cantidad y precio, el total estimado y cuándo se llevó.
- **Al volver a Mi compra o a Mis gastos**, una tarjeta pregunta "¿Hiciste la compra en {súper}?":
  - **Sí:** se guarda como gasto, con el total editable (sale con el estimado), la fecha de hoy editable y "con qué pagaste" opcional, igual que al anotar un gasto.
  - **No la hice:** se descarta.
  - La pregunta se olvida sola a los 3 días. Si se lleva otra compra, reemplaza a la pendiente.
- **Origen nuevo en los gastos, "online":** compra online confirmada por la persona. Lleva los productos como líneas vinculadas a SEPA por su código, así que cuenta igual que un ticket leído para:
  - "Lo que más compraste";
  - la compra habitual;
  - la comparación con el súper más barato.

  En los movimientos y en el Excel dice "Compra online", para no confundirla con un ticket leído.
- **Nada sale del teléfono:** la compra pendiente y el gasto quedan solo en el teléfono, como el resto de Mis gastos.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `carrito-del-super`: recordar en el teléfono la compra que se llevó al súper, para preguntar después si se hizo.
- `mis-gastos`: confirmar una compra online y guardarla como gasto con sus productos (origen "online").

## Impact

- **Frontend:**
  - `utils/compraOnline.ts` (nuevo): compra pendiente, vencimiento y armado del gasto;
  - `components/LlevarAlSuper.tsx`: guarda la pendiente al tocar el botón;
  - `components/ConfirmarCompraOnline.tsx` (nuevo), en `TuLista.tsx` y en `GastosPage.tsx`;
  - `types/index.ts`: `origen: "online"`;
  - lugares que hoy separan "foto" de "mano" (`GastosPage`, `TicketGuardado`, `compraHabitual`, `ahorroDelMes`, `excelGastos`);
  - tests.
- **Sin cambios** en la API, BigQuery ni el costo.
