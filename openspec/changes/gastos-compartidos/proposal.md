# Proposal

## Why

Los gastos de un hogar se comparten: una pareja que convive hoy lleva un Excel a mano con lo que gasta y con quién pagó qué. Mis gastos ya lee tickets y arma el mes, pero vive en el navegador de un solo teléfono. No sirve para dos personas ni para gastos que no son del súper.

Si dos teléfonos ven los mismos gastos, saben quién pagó y calculan cuánto le debe uno al otro, ese Excel deja de hacer falta. Es el primer motivo claro para bajar Changuito como app.

La cuenta además arma la base de Changuito Empresas:
- los mismos hogares a lo largo del tiempo;
- un consentimiento registrado por cuenta;
- un canal para llegarles con cupones o encuestas.

## What Changes

- **Cuenta con Google o con Apple.**
  - Se pide solo para lo que la necesita: guardar los gastos en la nube, el hogar compartido y, más adelante, los avisos de la app.
  - Buscar precios, las promos y la lista siguen sin cuenta.
  - Sin cuenta, Mis gastos funciona igual que hoy, solo en el teléfono.
  - Al iniciar sesión, la persona elige si sube los gastos que ya tenía.
- **Hogar compartido.**
  - Quien tiene cuenta crea un hogar e invita con un link o un QR.
  - La invitación es un código de un solo uso que vence. Quien la abre inicia sesión y se suma.
  - Cada teléfono guarda su copia: la app funciona sin conexión y sincroniza al volver.
  - Cualquier miembro puede sacar a otro. Cualquier miembro puede borrar el hogar.
- **Quién pagó y cómo se reparte.**
  - Cada gasto del hogar dice quién lo pagó y cómo se reparte: en partes iguales por defecto, o con otro porcentaje.
  - El saldo acumulado se muestra así: "Sofía le debe $ 12.300 a Rodrigo".
  - También el saldo de cada mes, con lo que puso cada uno y lo que le tocaba.
  - "Saldamos" anota un pago entre miembros, que no cuenta como gasto.
- **Gastos que no son del súper.**
  - Alquiler y expensas, servicios, delivery y comida, salidas, transporte, salud, hogar, mascotas y otros.
  - Suman al total, al saldo y al Excel.
  - Vienen 9 rubros por defecto; el usuario los puede renombrar, agregar y sacar.
  - No entran en los análisis de súper.
- **Borrar mi cuenta** desde la app. Borra los datos del servidor, como piden las tiendas y la Ley 25.326.
- **Consentimiento para los estudios.**
  - "Sumar mis gastos a los estudios de Changuito" va aparte: es opcional, sin casilla premarcada y no es condición para usar la app.
  - Se puede retirar cuando se quiera.
  - Queda registrado con la fecha y la versión del texto aceptado.
  - Solo esos gastos podrán usarse en Changuito Empresas, siempre agregados y con un mínimo de hogares por cada número publicado.
  - Este change deja el consentimiento y el registro. Los estudios en sí son otro change.
- **Privacidad.**
  - La promesa pasa de "los gastos no salen del teléfono" a "con cuenta, tus gastos se guardan en nuestro servidor y solo los ve tu hogar".
  - La página `/privacidad` lo explica.
  - Registrar la base de datos ante la AAIP es requisito antes del encendido.
- **Costo cero:**
  - Firebase Authentication para las cuentas de Google y Apple, y Firestore en su capa gratis, siempre a través de la API. Nunca BigQuery.
  - Topes por día para no salir de la capa gratis, y un interruptor del servicio.

**Fuera de alcance:**
- empaquetar como app de Android e iPhone (Capacitor, permisos, fichas de las tiendas): es otro change;
- avisos de la app;
- los estudios de Changuito Empresas;
- importar el Excel histórico;
- iniciar sesión con mail y contraseña;
- monedas que no sean el peso.

## Capabilities

### New Capabilities
- `cuenta-de-usuario`: iniciar sesión con Google o con Apple, qué funciones la piden y cuáles no, cerrar sesión, borrar la cuenta y el consentimiento para los estudios con su registro.
- `hogar-compartido`: crear un hogar, invitar con un código de un solo uso, sumarse, sincronizar los gastos entre teléfonos, quién pagó y el reparto, el saldo y "Saldamos", y sacar miembros, salir o borrar el hogar.

### Modified Capabilities
- `mis-gastos`:
  - "Anotar un monto a mano" suma rubros que no son del súper.
  - "Resumen de gastos" separa súper de otros gastos.
  - "Bajar a Excel" suma quién pagó, el reparto y el rubro.
  - "Los gastos se guardan en el teléfono" admite la copia en la nube con cuenta.
  - "Borrar gastos" dice qué pasa con un gasto del hogar.
- `privacidad`: la página explica la cuenta, el hogar, qué guarda el servidor, el borrado de la cuenta y el consentimiento para los estudios.

## Impact

- **Frontend:**
  - el SDK web de Firebase Auth para iniciar sesión con Google y con Apple;
  - `frontend/src/utils/gastos.ts`, para guardar y sincronizar;
  - `frontend/src/types/index.ts`: `Gasto` suma `pago_de`, `reparto`, `rubro` y `actualizado`;
  - `GastosPage.tsx` y sus tarjetas, el formulario de anotar a mano, el Excel, una pantalla de cuenta y `/privacidad`.
- **API:**
  - endpoints nuevos `/api/cuenta/*` y `/api/hogar/*`, que verifican el token de Firebase;
  - topes e interruptor `CUENTAS_ACTIVAS`;
  - dependencias `firebase-admin` (o `google-auth` para verificar el token) y `google-cloud-firestore`.
- **Infraestructura,** con el OK de Rodrigo:
  - un proyecto de Firebase sobre `proyecto-precios-504221`, con los proveedores de Google y Apple;
  - para Apple, un Services ID y una clave, que requieren la cuenta paga de Apple Developer;
  - Firestore nativo en `us-central1` y el rol para la cuenta de servicio de Cloud Run.
- **Legal:** registrar la base ante la AAIP y revisar las reglas de las tiendas sobre compartir datos con terceros, antes de los estudios.
- **BigQuery:** ningún cambio y ninguna consulta nueva.
- **Documentación:** `docs/DECISIONES.md`.
