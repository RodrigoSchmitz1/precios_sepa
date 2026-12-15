## Why

Mis comidas guarda todo solo en el teléfono. Quien anota todos los días junta meses de registro, y si cambia de teléfono o el navegador borra los datos, lo pierde todo. Esa es la forma más rápida de que alguien deje la app para siempre. Las cuentas ya existen y Mis gastos ya se respalda con ellas, así que se puede usar el mismo mecanismo.

## What Changes

- Con una sesión iniciada, las comidas se copian al espacio personal de la cuenta y vuelven a bajar en otro teléfono. Se copian los días, las metas, los productos propios y las comidas guardadas.
- Las comidas van solo al espacio personal, nunca al del hogar: lo que come cada uno es de cada uno.
- Sin sesión, todo sigue como hoy: solo en el teléfono.
- "Borrar todo lo de Mis comidas" borra también la copia en la cuenta, y borrar la cuenta la borra.
- Topes nuevos para que el respaldo no se coma la cuota gratis de Firestore.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `registro-de-comidas`: "Todo queda en el teléfono" pasa a permitir una copia en la cuenta, solo en el espacio personal.

## Impact

- API: `espacio.py`, con tipos nuevos en `TIPOS_DEL_TELEFONO`, su validación y el rechazo en un hogar; topes en `cuenta.py`; tests con `AlmacenMemoria`.
- Frontend: `utils/sincronizar.ts` (los tipos de comidas, siempre contra el espacio personal), `utils/comidasGuardadas.ts` (marcar pendientes) y `ComidasPage.tsx` (el estado del respaldo).
- Va detrás de `CUENTAS_ACTIVAS`, igual que el resto de las cuentas. Hoy está en modo prueba.
- Depende de `comidas-de-todos-los-dias` solo para las comidas guardadas: si se implementa antes, ese tipo se suma después.
- Sin BigQuery. Usa Firestore dentro de la cuota gratis, con los topes de siempre.
