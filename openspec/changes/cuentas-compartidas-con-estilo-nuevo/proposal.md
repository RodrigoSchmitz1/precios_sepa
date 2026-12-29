# Cuentas compartidas con estilo nuevo

## Why

Para armar un viaje hoy hay que cargar los nombres de todos antes de mandar el link, y para saber cuánto debés hay que leer una lista de pagos. Sumarse a un hogar es una tarjeta de texto. Son las últimas pantallas sin el estilo nuevo, y las que ve quien llega a Changuito por un link de otra persona.

## What Changes

La referencia visual es `docs/maquetas/compartir-estilo/index.html`, aprobada el 26-12-2026.

**Gasto especial (un viaje, un asado, un regalo)**

- **Se crea con el nombre y el propio.** Los demás se suman al abrir el link. También se puede sumar a alguien que no va a abrirlo.
- **Lo primero que se lee es cómo quedás vos:** "Te deben $ 125.900" o "Le debés a Caro $ 77.700".
- **Una columna por persona:** hacia arriba lo que puso de más, hacia abajo lo que le falta. Al anotar un pago, vuelven a la línea.
- **Anotar en una hoja**, con el monto primero, sugerencias de qué fue y el resto ya puesto. Se puede dictar.
- **Quien llega tarde elige** si entra en los gastos que ya eran entre todos o solo en los que vengan.
- **"Mandar las cuentas al grupo"**, con los pagos escritos.

**Hogar**

- **Una casa con una ventana prendida por persona.** Al sumarte se prende la tuya.
- **Una invitación que no sirve** dice por qué y ayuda a pedir otra.
- **"Tu hogar" pasa a ser una pantalla**, con quiénes están, invitar y salir.

Fuera de alcance: prender los gastos especiales o abrir las cuentas a todos, que esperan el registro ante la AAIP; los avisos al teléfono; el saldo del hogar dentro de Gastos; otras monedas.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `gasto-especial`: crear con una sola persona, sumarse con los gastos anteriores, dictar, la respuesta de arriba, las columnas y mandar las cuentas.
- `mis-gastos`: crear abre su propia pantalla.
- `hogar-compartido`: la casa, la pantalla "Tu hogar" y la invitación que no sirve.
- `privacidad`: el dictado de un gasto.

## Impact

- **API:** `api/especial.py` acepta un solo participante y suma un dato opcional a `sumarme`. Sin rutas nuevas ni cambios en lo guardado.
- **Frontend:** `EspecialPage`, `UnirsePage`, `TusEspeciales`, `FormGastoEspecial`, `Hogar`, `PrivacidadPage`, `Layout`, las rutas `/especial/nuevo` y `/gastos/hogar`, y componentes nuevos en `components/especial/` y `components/hogar/`.
- **BigQuery:** nada. **Dependencias nuevas:** ninguna.
- **Se archiva después de** `gastos-compartidos`, que define `hogar-compartido`.
