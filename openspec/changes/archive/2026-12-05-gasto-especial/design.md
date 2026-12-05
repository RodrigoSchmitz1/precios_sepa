# Design

## Context

- **Cuentas y hogar** (`api/cuenta.py`, `api/espacio.py`): Firestore a través de la API, con el almacén en memoria para los tests (`almacen.py`), `UsoDiario` para no pasar la capa gratis (15.000 escrituras y 40.000 lecturas por día en todo el servicio), topes con motivo legible (`TOPES`), `purgar_vencidos` con `purgar_en` y una `Limpieza` diaria que se dispara con el uso. Interruptor `CUENTAS_ACTIVAS`.
- **El saldo del hogar** (`frontend/src/utils/saldoHogar.ts`): neto por persona en centavos, redondeo a cargo de quien pagó, simplificación golosa de pagos y pagos entre miembros. Recibe `Gasto` con `pago_de` y `reparto` en porcentajes.
- **Mis gastos** vive en el teléfono y, con cuenta, en el espacio del hogar. El gasto especial no entra en ninguno de los dos.
- **Restricciones:** costo cero; celular primero; sin cuenta para sumarse (decisión de Rodrigo del 05-12).

## Goals / Non-Goals

**Goals:**
- Un grupo de gastos compartido por link, sin cuenta, con saldo y pagos para quedar a mano.
- Una lectura de Firestore por apertura; topes y un interruptor.
- Nada de esto toca Mis gastos ni el hogar.

**Non-Goals:**
- Tiempo real, sin conexión, monedas, fotos.
- Permisos por persona: el link es la llave.

## Decisions

### 1. Un documento por gasto especial

`especiales/{id}`:
```
{ clave_hash, nombre, cerrado, creado, actualizado, version, purgar_en,
  participantes: [{id, nombre}],
  gastos: { <id>: {descripcion, monto, fecha, pago_de, entre: [ids], creado, actualizado} },
  pagos:  { <id>: {de, a, monto, fecha, creado} } }
```
Con 500 gastos de ~250 bytes son ~125 KB, lejos del MiB de Firestore. Abrir es **una lectura**; cada cambio, una transacción de una lectura y una escritura.

Alternativa descartada: un documento por gasto, como en el hogar. Abrir un viaje de 300 gastos costaría 300 lecturas: 130 aperturas por día agotan la capa gratis. El hogar lo necesita porque sincroniza por versión y sin conexión; acá no.

**Varios a la vez.** La app no manda el documento entero: manda operaciones (`anotar`, `editar`, `borrar`, `saldar`, `sumarme`, `cerrar`, `reabrir`) que la API aplica dentro de una transacción sobre la versión actual. Dos gastos nuevos a la vez no se pisan; dos ediciones del mismo gasto dejan la última. La respuesta trae el documento actualizado (sin `clave_hash`).

### 2. Reparto: "entre quiénes", en partes iguales

En vez de porcentajes, cada gasto guarda `entre` (ids de participantes). Para el saldo, el frontend lo convierte en `reparto` de partes iguales y llama a `saldoDelHogar` con los participantes como miembros: misma regla de centavos y redondeo, sin duplicar la lógica. Porcentajes distintos quedan fuera (es lo que pide un viaje en el 95 % de los casos).

### 3. La clave del link

- `id`: 12 caracteres al azar (base62). `clave`: 22 caracteres base64url (132 bits) de `secrets`.
- Link: `https://…/especial/<id>#<clave>`. El fragmento no viaja en el pedido de la página, así que no queda en los registros de Cloud Run.
- La app manda `X-Clave-Especial: <clave>`. La API compara `sha256(clave)` con `clave_hash` usando `hmac.compare_digest`. Clave equivocada o id inexistente → el mismo 404 con el mismo texto.
- El teléfono guarda `changuito.especiales.v1`: `[{id, clave, nombre, yo, abierto_en}]`.

### 4. Rutas

`POST /api/especiales` (crear: nombre, participantes, devuelve id, clave y documento); `GET /api/especiales/{id}` (leer); `POST /api/especiales/{id}/cambios` (una operación); `GET /api/especiales/estado` (`{"activo": bool}`). Validación con límites de largo y de tipo, montos de 0,01 a 1e9, fechas `AAAA-MM-DD`.

### 5. Topes y abuso

En `TOPES` de `cuenta.py` (una sola fuente): `participantes_por_especial` 30, `gastos_por_especial` 500, `especiales_por_ip_por_dia` 20, y el `UsoDiario` compartido con las cuentas. Contador por IP en memoria por instancia (como `senales.py`), con la IP de `X-Forwarded-For` que pone Cloud Run. Tamaño máximo del cuerpo: 8 KB por operación.

### 6. Borrado a los 180 días sin uso

`purgar_en = ahora + 180 días`, renovado al escribir y al abrir solo si faltan menos de 170 días (así abrirlo no escribe cada vez). `Limpieza` llama una vez por día a `purgar_vencidos(al, "especiales")`, también desde las rutas de especiales.

### 7. Frontend

- `pages/EspecialPage.tsx`, perezosa, en `/especial/:id`. Lee la clave del `#`. Arriba: nombre, link para compartir, "Actualizar". Después: quién sos (si falta), saldo y pagos sugeridos con "Saldado", gastos por fecha, "Anotar gasto" y cerrar/reabrir.
- Crear: desde la tarjeta "Gastos especiales" de Mis gastos, un formulario con nombre y participantes (empieza con tu nombre de la cuenta si hay).
- `utils/especial.ts`: cliente de la API, la lista del teléfono, `saldoDelEspecial` (convierte a `Gasto` y llama a `saldoDelHogar`).
- Se actualiza al abrir, con `visibilitychange` y con el botón. Los errores de tope muestran el motivo de la API.

## Risks / Trade-offs

- **Quien tenga el link puede borrar todo** → se avisa al crear y al compartir; cada borrado pide confirmación; la lista de cambios recientes queda fuera de este change. Si pasa, se crea otro.
- **Un link reenviado a desconocidos** → mismo aviso; la clave no se puede adivinar.
- **Documento grande** → el tope de 500 gastos lo mantiene muy por debajo del límite.
- **Capa gratis** → comparte el tope diario con las cuentas: en el peor caso se frena todo el día, nunca se cobra.
- **Registro ante la AAIP** → es otra base con datos personales (nombres y gastos). Se suma al registro pendiente de las cuentas antes de prender el interruptor.

## Migration Plan

Datos nuevos en una colección nueva. Se despliega con `ESPECIALES_ACTIVOS` apagado; para prender, `gcloud run services update … --update-env-vars ESPECIALES_ACTIVOS=1` (sin `--set-env-vars`, que pisa las variables de cuentas). Apagar es volver a sacar la variable.

## Open Questions

- Ninguna que bloquee.
