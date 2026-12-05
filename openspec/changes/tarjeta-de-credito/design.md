# Design

## Context

- **La barra del celular** sale de `BARRA_CELULAR` en `frontend/src/utils/secciones.ts`. La hoja "Más" sale de `MENU_MAS`, y `rutaDeMas` decide si "Más" se ve marcado. El menú de la computadora lee `SECCIONES`.
- **Mis gastos** vive en `localStorage` (`changuito.gastos.v1`). Con cuenta, cada cambio se marca como pendiente (`marcarPendientes`) y `useSincronizar` lo sube. Hoy solo `GastosPage` marca pendientes.
- **Bug encontrado al diseñar.** `ConfirmarCompraOnline`, usado sin `onGuardar` desde Mi compra, guarda el gasto con `agregarGasto` + `guardarGastos` y no lo marca pendiente. Con cuenta, ese gasto no se sube nunca y una sincronización que reemplaza todo (`aplicarRegistros(…, true)`) lo saca del teléfono. "Sumar a Mis gastos" desde Tarjeta tendría el mismo problema.
- **Restricciones:** costo cero; celular primero a 375-414 px; formato es-AR; sin `new Date("AAAA-MM-DD")`.

## Goals / Non-Goals

**Goals:**
- Saber cuánto se paga cada mes con la tarjeta, por cuotas, sin servidor.
- Pasar un consumo a Mis gastos una sola vez, también con cuenta.

**Non-Goals:**
- Sincronizar los consumos con la cuenta o el hogar.
- Leer intereses, impuestos, pago mínimo o saldo financiado.
- Cargar el PDF del resumen: Rodrigo lo descartó el 05-12 (lecturas que pierden consumos y duplicados con lo renombrado a mano).

## Decisions

### 1. Modelo: la cuota y el mes de la primera cuota

```ts
type TarjetaCredito = { id: string; nombre: string; cierre: number /* 1-31 */ };
type ConsumoTarjeta = {
  id: string; tarjeta: string; fecha: string /* AAAA-MM-DD */; comercio: string;
  moneda: "ARS" | "USD"; total: number; cuotas: number /* 1-24 */;
  primera_cuota: string /* AAAA-MM: mes en que se paga la cuota 1 */;
  gasto_id?: string; creado: number; actualizado: number;
};
```

Se guarda `primera_cuota`, calculada al anotar con el cierre de la tarjeta, y la persona la puede corregir si su resumen dice otra cosa (el cierre real se mueve unos días de mes a mes). Regla: compra el día de cierre o antes → resumen de ese mes → primera cuota el mes siguiente. Si el cierre es 31 y el mes tiene 30 días, cuenta el último día del mes.

El monto de cada cuota sale de `total / cuotas` en centavos, con el resto en la primera.

Alternativa descartada: guardar cada cuota como un renglón. Duplica datos, y corregir las cuotas obliga a borrar y regenerar.

### 2. Lo que viene: una función pura

`proximosPagos(consumos, tarjetas, mesActual, meses = 12)` devuelve, para cada mes desde el actual con alguna cuota: total en pesos, total en dólares, por tarjeta, la lista de cuotas (consumo, número de cuota) y los consumos que terminan ese mes. Los meses se manejan como "AAAA-MM" con aritmética de enteros (año × 12 + mes), sin `Date`.

### 3. Repetidos al anotar

Antes de guardar se busca un consumo con la misma tarjeta, fecha y monto. Si hay, se avisa "Ya anotaste un consumo igual" con "Guardar igual" y "Cancelar": dos compras iguales el mismo día son posibles.

### 4. Sumar a Mis gastos: una función compartida que respeta la cuenta

`sumarGastoDesdeAfuera(gasto)` en `utils/gastos.ts` (o un módulo propio si la dependencia con `sincronizar` lo pide):
- con un hogar, pone por defecto "pagó quien lo carga" y partes iguales, como `GastosPage`;
- agrega con `agregarGasto`, guarda y, con cuenta, marca el gasto pendiente en el espacio actual;
- devuelve el gasto o el motivo por el que no entró (lleno, sin almacenamiento).

La usan `ConfirmarCompraOnline` (arregla el bug) y Tarjeta. El gasto nuevo es `origen: "mano"`, con `de_tarjeta: <id del consumo>`; el consumo guarda `gasto_id`. "En Mis gastos" se decide mirando si ese gasto sigue existiendo en `leerGastos()`, así borrar el gasto vuelve a ofrecer sumarlo.

### 5. Navegación

`BARRA_CELULAR` cambia Buscar por `{ ruta: "/tarjeta", nombre: "Tarjeta", corto: "Tarjeta", icono: "💳" }`. `MENU_MAS` suma Buscar primero, con lo que `rutaDeMas` marca "Más" en `/mismo-producto`. `SECCIONES` suma Tarjeta después de Mis gastos. La página de Tarjeta se carga perezosa como las de "Más".

## Risks / Trade-offs

- **Anotar a mano cansa** → se anota una vez por compra (las cuotas salen solas) y el formulario recuerda la última tarjeta usada.
- **El cierre real cambia de mes a mes** → se usa el cierre de la tarjeta, y el mes de la primera cuota se puede corregir en cada consumo.
- **Datos de la tarjeta** → no se pide el número; todo queda en el teléfono.

## Migration Plan

Sin migración: datos nuevos en `changuito.tarjeta.v1`. `de_tarjeta` en `Gasto` es opcional y viaja con el gasto (la API acepta campos extra en `datos`). Volver atrás es sacar la ruta y la barra.

## Open Questions

- Ninguna que bloquee.
