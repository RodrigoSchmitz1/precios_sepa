# Proposal

## Why

En la Argentina el ahorro real del súper está en las promos de bancos y billeteras (15 a 30 % casi todos los días), pero casi todas tienen tope por día, semana o mes, y los reintegros llegan días después. Nadie lleva la cuenta: la gente no sabe cuánto tope le queda con Cuenta DNI esta semana ni si el reintegro del martes llegó. En las reseñas de Mercado Pago y MODO es un pedido explícito, y ninguna app lo resuelve (informe "Qué valoran los usuarios y DeYappa", 07-12-2026).

Hoy Changuito ya tiene las piezas: las promos curadas con su tope y período, y cada gasto guarda con qué se pagó. Pero `utils/promosBancarias.ts` toma el tope entero ("no sabemos cuánto usaste"), así que "Con qué pagar" puede prometer $ 10.000 de reintegro cuando ya se usaron $ 8.000 esa semana. Por el mismo motivo, el ahorro guardado con cada gasto (`pagoDelGasto`) puede exagerar: dos compras en la misma semana con tope semanal suman dos veces el tope.

Además, es el primer motivo propio del usuario para cargar el ticket sin que le paguen nada: anotar la compra es lo que hace que la app sepa cuánto tope le queda y qué reintegro esperar. Rodrigo decidió el 06-12 poner todo el esfuerzo en la app y no pagar cashback propio, apoyándose en los reintegros de los bancos.

## What Changes

- **Tope restante.** Con los gastos ya anotados que dicen con qué se pagó, Changuito calcula cuánto tope le queda al usuario en cada promo con tope por día, semana o mes, y lo usa en vez del tope entero:
  - en "Con qué pagar" (Mi compra y portada): "te devuelven $ 2.000 (te quedan $ 2.000 de tope esta semana)";
  - en las promos de hoy: "Te quedan $ 3.000 de $ 10.000 esta semana";
  - si el tope está agotado, la promo lo dice y no se ofrece como mejor opción.
- **El ahorro guardado respeta el tope ya usado.** Al guardar un gasto, el ahorro del banco se calcula con el tope que quedaba ese período, no con el tope entero.
- **Reintegros que te tienen que devolver.** En Mis gastos, una tarjeta con los reintegros del mes: de qué compra, cuánto, con qué entidad y para cuándo se espera ("suele llegar en 10 a 30 días"). El usuario puede marcar "ya me llegó" o "no me llegó"; lo que lleva más del plazo sin marcar se señala para reclamar.
- **El gasto guarda qué promo usó.** `pago` suma el id de la promo y su tipo de tope, para que el cálculo no dependa de que la promo siga vigente. Los gastos viejos se emparejan con la promo por entidad, cadena y día, y si no se puede, no cuentan para el tope.
- **Plazo de acreditación curado.** El archivo de promos suma un campo opcional con el plazo en días; sin él se usa el plazo genérico que hoy está escrito a mano en `TuLista.tsx` ("10 a 30 días"), ahora en un solo lugar.
- **Costo cero.** Todo se calcula en el navegador con los gastos y las promos que la app ya tiene; ninguna consulta nueva.

**Fuera de alcance:**
- topes compartidos entre promos distintas de una misma entidad (por ejemplo, un tope mensual de Cuenta DNI que abarca súper y comercios de cercanía);
- leer el reintegro desde el banco o la billetera, o desde el resumen;
- notificaciones ("te quedan $ 3.000 y vence el domingo");
- promos online y de rubros, que ya quedan "a confirmar".

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `promos-bancarias`: tope restante en "Con qué pagar" y en las promos de hoy; plazo de acreditación curado.
- `mis-gastos`: el ahorro de "Con qué pagaste" respeta el tope usado; nueva tarjeta de reintegros esperados.

## Impact

- `frontend/src/utils/promosBancarias.ts` (cálculo con tope restante), `utils/ahorroDelMes.ts` (`pagoDelGasto`), un módulo nuevo `utils/topes.ts` con el uso del tope por período.
- `components/TuLista.tsx`, `PromosBancariasHoy.tsx`, `OtrasOpcionesHoy.tsx`; en Mis gastos una tarjeta nueva y `TicketGuardado.tsx`.
- Tipo `Gasto["pago"]` (campos opcionales nuevos) y `PromoBancaria` (`acreditacion_dias` opcional); `api/datos/promos_bancarias.json`, su validación en `api/promos_bancarias.py` y `docs/promos-bancarias.md`.
- Los gastos con cuenta viajan con los campos nuevos; no hay cambios de servidor más allá de aceptar campos opcionales si la validación los rechaza hoy.
