# Design

## Context

- **Cómo se guardan los gastos.** Mis gastos guarda todo en `localStorage` (`utils/gastos.ts`). Un `Gasto` tiene `origen: "foto" | "mano"`, líneas (`LineaGasto`, con `id_producto`, `categoria` y `vinculo`), descuentos y `pago` (diseno-v2).
- **Dónde se distingue "foto" de "mano".** Varios lugares solo usan los gastos con líneas cuando `origen === "foto"`:
  - `GastosPage`: compra habitual, comparación del mes y movimientos;
  - `TicketGuardado`;
  - `compraHabitual.ts`;
  - `ahorroDelMes.ts`;
  - `excelGastos.ts`.
- **Qué tiene a mano `LlevarAlSuper`.** Recibe la cadena elegida, la lista y los totales de la zona. Los precios por cadena de cada producto y su categoría están en la cotización de Mi compra (`r.productos[].precios` y `categoria`).

## Goals / Non-Goals

**Goals:**
- Que la compra online confirmada entre a Mis gastos con sus productos, sin costo y sin datos fuera del teléfono.
- Que se distinga de un ticket leído.

**Non-Goals:**
- Consultar al súper si la compra se hizo, o leer el pedido final.
- Detectar sustituciones o productos agregados en el súper. La persona corrige el total.
- Mandar estas compras a los estudios de Changuito Empresas. Va con el consentimiento separado, cuando se prenda.

## Decisions

**Compra pendiente en `localStorage`** (`changuito.compra-online.v1`), con `{ cadena, cadenas_sepa, sitio, items: [{id_producto, nombre, cantidad, precio_unitario, categoria}], total, llevada }`.
- Se escribe en el `onClick` del link, antes de que el navegador abra la pestaña nueva.
- Solo van los productos que el súper tenía online, es decir, la respuesta de `/api/carrito` sin `faltan`.
- El precio de cada producto es el de SEPA para esa cadena. El total estimado es la suma de precio por cantidad de esos productos.

**Vence a los 3 días.** La compra online suele pagarse el mismo día o al siguiente. Pasado ese plazo, preguntar molesta más de lo que suma. Al leer la pendiente se descarta si venció.

**Tarjeta `ConfirmarCompraOnline`**, arriba de Mi compra y de Mis gastos:
- **Primer paso:** "¿Hiciste la compra en {súper}? · {N} productos · $ {total estimado}", con "Sí" y "No la hice".
- **Al tocar "Sí":** total (precargado), fecha (hoy) y `ConQuePagaste`, y "Guardar".
- **Al guardar:** se usa `pagoDelGasto` (diseno-v2), como al anotar un gasto, para congelar el ahorro del banco.

**`origen: "online"` y un ayudante `conProductos(g)`**, que vale para `"foto"` o `"online"`. Los lugares que usaban `g.origen === "foto"` para "tiene líneas" pasan a `conProductos(g)`. Las líneas se arman con:
- `vinculo: "codigo"` y `codigo = id_producto`;
- `importe = precio × cantidad`;
- la categoría de la cotización (o "Otros").

Los descuentos quedan vacíos: no se conocen. El ahorro de góndola de `ahorroDelMes` solo suma descuentos de tickets, así que no cambia.

**Etiquetas.** En los movimientos, "🛒 Compra online en {súper}". En el Excel, "Compra online".

## Risks / Trade-offs

- **[El total real difiere del estimado (sustituciones, faltantes, otros precios online)]** → El total es editable. Las líneas quedan como se llevaron; se acepta esa diferencia.
- **[Se confirma una compra que no se hizo]** → Es un dato de la persona en su teléfono. Se puede borrar el gasto como cualquier otro.
- **[Gastos viejos con origen desconocido para el código nuevo]** → No hay migración: `"online"` solo aparece en gastos nuevos, y el resto del código trata cualquier origen distinto de "mano" como con productos solo si tiene líneas.

## Migration Plan

Solo frontend, sin datos que migrar. Para volver atrás alcanza con revertir el commit. Los gastos "online" que ya estén guardados se seguirían mostrando como gastos con total.
