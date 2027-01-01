## Why
La promo del banco o de la billetera es lo que más baja una compra, pero hoy hay que acordarse de abrir la app el día justo. Un aviso en el teléfono saca ese paso. Con dos o tres billeteras hay alguna promo casi todos los días, así que avisar cada una terminaría con el aviso apagado: va uno por semana, el día que más conviene.

## What Changes
- Inicio suma una línea, debajo de la oferta, con el mejor día de los próximos siete según los bancos marcados y los súper de la zona ("martes 25 % · En Coto con MODO") y el botón "Avisame".
- Activarlo son tres toques, una sola vez: "Avisame", "Activar el aviso" y el permiso del teléfono. Sin cuenta.
- Ese día a las 9 llega el aviso, con la app cerrada. Al tocarlo se abre la promo, con "Armar la compra en Coto" y "No compro en Coto".
- La campana de la línea abre los ajustes: qué día, con qué se paga, dónde se compra, y apagarlo.
- **Cambia la privacidad:** con el aviso prendido, los bancos y los súper de la zona se guardan en el servidor. Se dice antes de pedir el permiso y se borra al apagarlo.
- Una tarea gratis de Google Cloud Scheduler dispara el envío una vez por día.
- Nace apagado. Se prende primero en modo prueba, solo para el teléfono de Rodrigo.

La maqueta aprobada es `docs/maquetas/avisos-estilo/index.html`.

Fuera de esto: avisos de ofertas de productos, de la lista o de Comunidad; más de un aviso por semana; la app de Android (usa otro sistema de avisos); cargar las promos del mes, que sigue a mano; y abrirlo a todos, que espera lo mismo que las cuentas (AAIP).

## Capabilities

### New Capabilities
- `aviso-de-promo-bancaria`: la línea del mejor día, activar y cambiar el aviso, qué promo se elige, cómo se envía y qué se guarda.

### Modified Capabilities
- `promos-bancarias`: lo marcado en Mis tarjetas deja de quedar siempre solo en el teléfono.
- `privacidad`: qué se guarda para avisar, dónde, por cuánto tiempo y cómo se borra.

## Impact
- API: módulo nuevo `avisos_promos.py`, sus rutas en `main.py` y una colección nueva en Firestore. Ninguna consulta a BigQuery.
- Dependencia nueva: `pywebpush`, que se importa solo al enviar.
- Frontend: `frontend/public/sw-avisos.js` (el primer service worker, solo para avisos), `PortadaCelular`, `MisTarjetas`, `ListaPage`, `PrivacidadPage` y componentes nuevos en `components/avisos/`.
- Google Cloud, todo con OK de Rodrigo antes: habilitar Cloud Scheduler, una identidad sin permisos para el envío y un par de claves.
- Depende de la carga mensual: al 1/1/2027, de 70 promos cargadas hay una vigente. Sin promos no hay aviso.
