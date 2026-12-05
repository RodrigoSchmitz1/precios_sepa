# Proposal

## Why

Con la tarjeta de crédito la gente compra en cuotas y pierde la cuenta de lo que ya tiene comprometido: el resumen de este mes llega con cuotas de hace cuatro meses, y nadie sabe cuánto va a pagar en marzo hasta que llega marzo. Mis gastos cuenta lo que se gastó; no dice lo que viene.

Rodrigo pidió el 05-12 una sección de tarjeta en la barra del celular, en el lugar de Buscar (que pasa a "Más"). Ahí cada persona anota sus consumos con tarjeta y ve mes a mes cuánto le toca pagar. Se anota a mano: no son tantos movimientos, y una compra en 12 cuotas se anota una sola vez.

## What Changes

- **La barra del celular cambia.** "Buscar" (Mismo producto) pasa a la hoja "Más", primera de la lista. En su lugar va "Tarjeta" (💳, `/tarjeta`). La computadora suma "Tarjeta" a su menú.
- **Sección Tarjeta.**
  - Tus tarjetas: un nombre ("Visa Galicia") y el día de cierre, para saber en qué resumen cae cada compra.
  - Anotar un consumo a mano: tarjeta, fecha, comercio, monto, cuotas (1 a 24) y moneda (pesos o dólares).
  - **Lo que viene:** cuánto pagás en cada uno de los próximos meses, por tarjeta, y qué cuotas terminan cada mes ("en marzo terminás la heladera").
  - Editar y borrar cada consumo.
- **Aparte de Mis gastos, con opción de pasar.** Los consumos no suman solos a Mis gastos. Cada uno tiene "Sumar a Mis gastos", que lo anota una sola vez (súper o rubro) y queda marcado para no contarlo dos veces.
- **Privacidad.** `/privacidad` explica que los consumos quedan solo en el teléfono y que no se pide el número de la tarjeta.
- **Costo cero.** Todo en el navegador y en `localStorage`; ninguna consulta nueva ni servidor.

**Fuera de alcance:**
- guardar los consumos en la cuenta o compartirlos con el hogar;
- intereses, pago mínimo, saldo financiado e impuestos del resumen;
- avisos antes del vencimiento;
- tarjetas de débito y billeteras virtuales;
- cargar el PDF del resumen, en el teléfono o en el servidor. Rodrigo lo descartó el 05-12: un PDF mal leído deja consumos sin registrar, y uno renombrado a mano vuelve como nuevo al cargar el resumen siguiente y se duplica.

## Capabilities

### New Capabilities
- `tarjeta-de-credito`: consumos con tarjeta anotados a mano, lo que viene mes a mes y el paso a Mis gastos.

### Modified Capabilities
- `navegacion`: Tarjeta en la barra del celular en lugar de Buscar; Buscar en "Más".
- `privacidad`: dónde quedan los consumos con tarjeta.

## Impact

- Frontend: `utils/secciones.ts`, `BarraCelular`, `MenuMas`, rutas; página nueva `pages/TarjetaPage.tsx`, `utils/tarjetaCredito.ts` (modelo, cuotas, proyección), componentes en `components/tarjeta/`.
- Sin dependencias nuevas.
- Mis gastos: un gasto que viene de la tarjeta guarda de qué consumo salió.
- API, dbt y BigQuery: sin cambios.
