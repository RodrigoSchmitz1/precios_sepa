# Design

## Context

- **La lista hoy.** Tu lista es un arreglo de `ItemLista` en `localStorage` (`changuito.lista.v1`, hasta 50 productos). La maneja `components/ProveedorLista.tsx`, que también resuelve la lista de ejemplo (marca `activo`/`hecho`) y escucha el evento `storage` de otras pestañas. Para compartirla solo hay un link (`listaALink` / `listaDelLink`), que no guarda nada en el servidor.
- **El hogar** (change `gastos-compartidos`, desplegado en el modo prueba) tiene:
  - cuentas de Firebase Auth;
  - espacios en Firestore (`espacios/{id}/registros/{id}`), siempre a través de la API;
  - versiones por espacio, y `POST /api/espacio/subir` y `/cambios`;
  - en el teléfono, pendientes en `changuito.pendientes.v1` y `aplicarRegistros`.

  Los tipos de registro son `gasto`, `pago_entre_miembros`, `rubros` y `fijos`.
- **La sincronización** solo corre en `GastosPage` (`useSincronizar`): al abrir, 2 s después de un cambio, en `visibilitychange` y cada 60 s.
- **El orden de los proveedores.** En `Layout.tsx`, `ProveedorLista` envuelve a `ProveedorCuenta`, así que la lista no puede saber si hay cuenta.
- **Lo que ya mide el servidor.** Los topes diarios de `api/cuenta.py` son de todo el servicio: 40.000 lecturas y 15.000 escrituras. Por cuenta, el tope es de 600 pedidos por hora.
- **Lo que cuesta un pedido.** Hoy, `cambios` sin novedades lee 2 documentos: el espacio y una consulta vacía, que Firestore cobra como 1 lectura.
- **El registro.** `escribir` guarda en cada registro el `autor` original (quien lo cargó primero), no quién lo cambió por última vez.

## Goals / Non-Goals

**Goals:**
- Una lista por espacio, con los cambios de distintos productos que no se pisan.
- Que se sienta "en vivo" en el súper (unos 10 s) sin costo y sin abrir el navegador a Firestore.
- Un aviso de lo que hizo el otro, dentro de la app.
- Tachar y "Terminé la compra" para todos, con cuenta o sin ella.

**Non-Goals:**
- Notificaciones push o avisos con la app cerrada. Son el punto 5 de las prioridades y necesitan un service worker y claves VAPID.
- Varias listas por hogar o listas con nombre.
- Escuchas en tiempo real de Firestore desde el navegador.
- Cambiar el link para compartir la lista o `ListaRecibida`.
- Anotar en Mis gastos lo tachado, que puede ser otro change.

## Decisions

### 1. Un registro por producto, no uno por lista

- **El registro.** Cada producto es un registro `item_lista` con id `l-<id_producto>` (el id de producto tiene de 4 a 14 dígitos, así que entra en `_ID`).
- **Los datos:**
  - `id_producto`, `nombre` (≤ 120) y `cantidad` (de 1 a 99);
  - `categoria` (opcional, ≤ 80) y `pedido` (opcional, ≤ 60);
  - `tachado` (bool);
  - `orden`, en ms desde que se sumó, para ordenar.
- **Por qué no un registro por lista.** Un solo registro `lista`, como `rubros` y `fijos`, haría que gane el último que escribe la lista entera. Si Rodrigo tacha Leche y Sofía tacha Pan a la vez, se perdería uno de los dos, y ese es justo el caso del súper. Con un registro por producto, gana el último solo dentro del mismo producto, que es lo que pide la spec.
- **Cambiar un producto por otro** (`cambiarEnLista`) sube el borrado de `l-<viejo>` y el alta de `l-<nuevo>`, con el `orden` del viejo para que quede en el mismo lugar.
- **"Terminé la compra"** sube un borrado por cada tachado. Con 50 como tope, entra en una tanda.
- **Lo que no sube.** `grupo` es solo de la lista de ejemplo, que no se sube.

### 2. `editado_por` en cada registro

- `escribir` guarda `editado_por` (el uid de quien hizo esa escritura) y `cambios` lo devuelve.
- `autor` sigue igual: lo usan los gastos para saber quién cargó, y la copia al salir del hogar.
- El aviso usa `editado_por`. Los registros viejos no lo tienen, así que no generan aviso.
- Una lápida también guarda `editado_por`, para poder decir "Sofía sacó Pan".

### 3. El tope de 50 lo cumple el servidor, sin frenar la tanda

- **El contador.** El espacio suma un contador `items_lista`, calculado en la misma transacción que `registros`.
- **Lo que pasa del tope.** Un alta de `item_lista` que lo pasa no se escribe: el servidor la devuelve en `rechazados: [ids]`, con el mensaje del tope `items_lista_por_espacio` en `TOPES`. El resto de la tanda, incluidos los gastos, se escribe igual.
- **En el teléfono,** los rechazados salen de los pendientes y de la lista local, y la persona lee el mensaje.
- **Una sola fuente.** El 50 vive en `MAXIMO_PRODUCTOS` (frontend) y en `TOPES` (API). Un test de la API lee `frontend/src/utils/lista.ts` y verifica que coincidan, como ya se hace con `MAXIMO_FIJOS`.
- **Por qué no `falla_tope` como `gastos_por_espacio`.** Haría fallar la tanda entera. El teléfono reintentaría para siempre, y los gastos de esa tanda tampoco subirían.

### 4. La sincronización pasa a toda la app, con la cadencia según la página

- **El orden de los proveedores.** `Layout.tsx` invierte el orden a `ProveedorCuenta` › `ProveedorLista` › `ProveedorSincronizar` (nuevo).
- **El proveedor nuevo** reemplaza al hook de `GastosPage`. Expone `cambio()`, `aviso` y `sinSubir` por contexto, y `GastosPage` los lee de ahí.
- **Cuándo corre:**
  - al montar;
  - 2 s después de un `cambio()`;
  - en `visibilitychange`;
  - con un intervalo de 10 s si `useLocation().pathname === "/lista"`, o de 60 s si no;
  - siempre con `document.visibilityState === "visible"`.
- **Una vuelta por vez.** Se mantiene `unaVuelta`: no hay dos pedidos al mismo tiempo.
- **Cuenta de pedidos por hora.** Con `/lista` abierta: 360 consultas más los envíos (uno por cambio, agrupados a 2 s). Una hora de súper intensa queda en unos 400 pedidos, debajo del tope de 600 por cuenta. El tope no se toca.
- **Descartado: escuchas de Firestore** (`onSnapshot`). Serían instantáneas, pero obligan a:
  - abrir Firestore al navegador con reglas que dupliquen la membresía que hoy valida la API;
  - sumar el SDK de Firestore (unos 90 KB gzip) a la app;
  - perder el lugar único donde se cuentan los topes.

  Una demora de 10 s alcanza para el súper.
- **Descartado: 5 s.** Duplica las lecturas sin cambiar la experiencia de "lo tachó hace un momento".

### 5. `cambios` sin novedades lee un solo documento

Si `desde > 0`, `esp.version <= desde` y no corresponde traer todo de nuevo, `cambios` contesta con `registros: []` sin hacer la consulta. Una consulta sin novedades pasa de 2 lecturas a 1, y eso también beneficia a Mis gastos.

Con `/lista` abierta una hora, un teléfono lee unos 360 documentos. Con el tope de 40.000 por día de todo el servicio, eso da unas 110 horas de lista abierta por día, y alcanza de sobra para el modo prueba. Se mide en la tarea 6.2.

### 6. Pendientes de la lista: los genera `ProveedorLista`

- **Cómo se generan.** Igual que `pendientesDeGastos`, una función pura `pendientesDeLista(antes, despues, espacio)` compara las dos listas por `id_producto`:
  - los productos nuevos o cambiados (`cantidad`, `tachado`, `pedido`, `nombre`) dan un alta;
  - los que faltan dan un borrado.
- **Cuándo.** `ProveedorLista` la llama en cada `setLista` hecho por la persona, solo si:
  - la cuenta está habilitada (`useCuenta`);
  - la marca de ejemplo no está `activo`.

  Después llama a `cambio()`.
- **Cuando el ejemplo pasa a ser propio** (`terminarEjemplo` al tocarlo), se suben todos sus productos.
- **Lo que llega del servidor no genera pendientes,** porque entra por otro camino (decisión 7).

### 7. Aplicar lo que llega y avisar a la lista

- **`aplicarRegistros`** suma el caso `item_lista`:
  1. arma un mapa a partir de la lista local;
  2. saltea los ids con pendientes (como ya hace con los gastos);
  3. aplica altas y lápidas;
  4. ordena por `orden` y la guarda con `guardarLista`.
- **Cómo se entera `ProveedorLista`.** Escucha un evento de ventana `changuito:lista-remota` y vuelve a leer la lista, como ya hace con `storage` en otras pestañas, pero dentro de la misma.
- **Lo que queda en el teléfono.** El `tachado` de un registro se guarda en `ItemLista.tachado` (opcional: las listas viejas no lo tienen y valen como no tachadas).
- **El hueco que queda.** Entre `setLista` y el `useEffect` que guarda hay un instante en que un cambio local todavía no es pendiente. Se cierra marcando el pendiente en el mismo `setLista` (decisión 6), antes de guardar.

### 8. El aviso

- **Cómo se arma.** `aplicarRegistros` compara cada `item_lista` que llega, de otro miembro (`editado_por` ≠ uid propio), con lo que había en el teléfono:
  - si pasó a `tachado: true`, dice "tachó";
  - si es nuevo, dice "sumó";
  - si es una lápida de algo que estaba, dice "sacó";
  - si solo cambió la cantidad, no dice nada.
- **Cómo se agrupa.** Por miembro y por acción: "Sofía tachó Leche y 2 más". Si hubo varias acciones, se muestra la de más productos. El nombre sale de `miembros`; si no está, dice "Alguien del hogar".
- **Cuándo no avisa.** Con `reemplazar`/`completo`, en la primera vuelta después de entrar a un hogar, ni con `ultima_version === 0`.
- **El componente.** `AvisoDelHogar` se monta en `Layout` y dura 6 s:
  - un `role="status"` con `aria-live="polite"`, que no roba el foco;
  - un botón "Cerrar" de 24 px o más;
  - está arriba de la barra de abajo en el celular y no la tapa;
  - un aviso nuevo reemplaza al anterior.

### 9. Entrar y salir del hogar

- **Entrar** (`entrarAlHogar`, crear o unirse):
  1. se guarda la lista local;
  2. se pone `ultima_version: 0`;
  3. en la primera vuelta llega la lista del hogar entera, que la reemplaza;
  4. se le suma lo guardado con `sumarListas`, que da la cantidad mayor en un repetido y respeta el tope de 50;
  5. lo que difiere del hogar se marca como pendiente;
  6. los que no entraron se cuentan para el aviso "N de tus productos no entraron".
- **Salir, ser sacado, que se borre el hogar** (`volverAPersonal`): el teléfono se queda con la lista tal cual. La lista del espacio personal que quedó en el servidor puede estar vieja. Por eso, al volver, la lista del teléfono manda: se suben como pendientes todos sus productos y los borrados de lo que había en el servidor personal. Gana el teléfono, sin sumar.
- **Cerrar sesión** (`olvidarCuenta`): la lista queda en el navegador y los pendientes de lista se descartan.

### 10. Tachar sin cuenta

`tachado` es un campo más de `ItemLista`, guardado en `changuito.lista.v1`:
- `leerLista` lo acepta solo si es `true`;
- `listaALink` no lo lleva;
- `sumarListas` no lo copia de la lista recibida.

"Terminé la compra" usa el mismo "Deshacer" temporal que ya existe para el ejemplo (`SEGUNDOS_PARA_DESHACER`).

## Risks / Trade-offs

- **[Lecturas de todo el servicio]** Cada cuenta con `/lista` abierta suma unas 360 lecturas por hora. → La respuesta corta (decisión 5) y el tope diario ya existente: si se llega al tope, la sincronización para hasta el otro día y la lista sigue en el teléfono. Se mide en el modo prueba antes de abrir las cuentas.
- **[El último gana dentro de un producto]** Si los dos tachan y destachan el mismo producto a la vez, puede quedar el estado de uno solo. → Es poco probable y se ve en la lista, y la spec lo acepta.
- **[Dos que suman a la vez pasan el tope]** → El servidor rechaza el excedente y lo explica (decisión 3).
- **[Mover la sincronización fuera de Mis gastos]** Se puede romper la sincronización de los gastos. → Los tests de `GastosPage` y de `sincronizar` siguen pasando, y se suma un test del proveedor con la cadencia por página.
- **[Cloud Run]** Un pedido cada 10 s mantiene viva una instancia mientras alguien tiene la lista abierta. → Se cobra por pedido y está dentro de la capa gratis. Igual se mira el Memory limit después del deploy.
- **[Privacidad y AAIP]** La lista suma datos a la base de las cuentas. → El texto de privacidad se actualiza en este change. El registro ante la AAIP ya era un requisito para salir del modo prueba.
