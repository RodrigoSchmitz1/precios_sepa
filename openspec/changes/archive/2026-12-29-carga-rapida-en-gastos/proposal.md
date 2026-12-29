# Proposal

## Why

El 06-12-2026 Rodrigo decidió poner todo el esfuerzo en la app. El informe "Qué valoran los usuarios y DeYappa" pone la carga rápida de gastos entre lo que falta (punto 11): en las apps de gastos, lo que más hace abandonar es que cargar cuesta. Equivale a la categorización que aprende de Copilot, sin conectarse al banco.

Verificado el 07-12 en `AnotarMonto.tsx` y `utils/gastos.ts`: hoy cada gasto a mano se carga desde cero. Primero se elige el rubro en una lista y después se escribe el súper o el detalle. No hay manera de repetir un gasto, el alquiler y las expensas se anotan a mano todos los meses, y la página no recuerda que "Edenor" fue Servicios la vez pasada.

## What Changes

- **Recuerda el rubro de cada comercio.** "Anotar un gasto" empieza por un solo campo, "¿Dónde o en qué?", que sugiere los súper y lo que la persona ya anotó. Si escribe algo que ya usó ("Edenor", "Coto", "alquiler"), el rubro se pone solo con el de la última vez y el monto de la última vez aparece de guía. El rubro se puede cambiar igual. Esa memoria sale de los gastos ya guardados, sin guardar nada aparte, así que en un hogar compartido llega sola al otro teléfono.
- **Repetir un gasto.** Arriba del formulario aparecen hasta 3 botones con lo último que se anotó a mano ("🛵 Delivery · Pedidos Ya · $ 12.000"). Tocar uno completa el formulario con la fecha de hoy, y se guarda con "Guardar". Cada gasto anotado a mano también tiene "Repetir hoy" en su detalle.
- **Gastos fijos de cada mes.** Al anotar un gasto que no es del súper, una casilla "Se repite todos los meses" lo vuelve fijo: Changuito lo anota solo cada mes, el mismo día (si el mes es más corto, el último día), con el último monto. Una tarjeta "Tus gastos fijos" lista los fijos y deja cambiar el monto y el día, o dejar de repetir uno. Al corregir el monto de un mes, se puede marcar "Usar este monto de acá en adelante".
  - Un gasto fijo borrado no vuelve ese mes.
  - Si la persona no entra por un tiempo, al volver se anotan los meses que faltan, con un máximo de 12.
  - En un hogar, los fijos se comparten. Aunque los dos teléfonos anoten el mismo mes, queda un solo gasto.
  - Los fijos son solo para gastos que no son del súper, porque "Con qué pagaste" y las promos son del súper.
- **API**: el hogar acepta un registro nuevo, `fijos` (la lista entera, como `rubros`), validado como los demás. Nada de esto consulta BigQuery.

## Capabilities

### New Capabilities

Ninguna: todo vive en Mis gastos.

### Modified Capabilities

- `mis-gastos`: anotar con lo que ya sabe, repetir un gasto y gastos fijos de cada mes.

## Impact

- Frontend: `components/gastos/AnotarMonto.tsx` (campo único, memoria, botones para repetir, casilla de fijo), `TicketGuardado.tsx` ("Repetir hoy" y "de acá en adelante"), una tarjeta nueva `TusGastosFijos.tsx`, `pages/GastosPage.tsx` (anotar los fijos que faltan y borrar sin que vuelvan), `utils/memoriaDeGastos.ts` y `utils/gastosFijos.ts` nuevos, `utils/sincronizar.ts` (registro `fijos`) y `types` (`Gasto.fijo`, `GastoFijo`).
- API: `api/espacio.py` (`fijos` en `TIPOS_DEL_TELEFONO` y su validador) y sus tests.
- Sin cambios en dbt, BigQuery ni el costo.
- Fuera de alcance: fijos del súper, fijos semanales o anuales, avisos antes de un vencimiento y aprender el rubro de los productos de un ticket (eso ya lo hace el lector de tickets).
