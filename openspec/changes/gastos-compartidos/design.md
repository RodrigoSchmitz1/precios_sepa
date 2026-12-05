# Design

## Context

- **Mis gastos hoy.** Vive en `localStorage` (`changuito.gastos.v1`), con un tope de 500 gastos de unos 3 KB. Lo maneja `frontend/src/utils/gastos.ts`. Lo leen `GastosPage.tsx` y sus tarjetas (ahorro, tu inflación, compra habitual, presupuesto, cadena más barata), `ConfirmarCompraOnline` y los bloques de la portada que usan la compra habitual.
- **El modelo `Gasto`.** No tiene quién pagó ni rubro.
- **La API.** FastAPI en Cloud Run, `us-central1`, con la cuenta de servicio `dbt-788@…`, 1 GiB y hasta 3 instancias. No tiene almacenamiento propio en el que se pueda escribir. El precedente de escritura es `senales.py`: tiene topes por id, IP y día, y el interruptor `SENALES_ACTIVAS`.
- **Restricción dura.** Costo cero, y nada que dependa del visitante toca BigQuery.
- **Hacia dónde va.** Rodrigo decidió el 04-12 que Changuito va a ser una app descargable (Capacitor, en otro change) y que la cuenta es la base de Changuito Empresas.
- **Reglas de las tiendas que importan acá.** Las leyó un agente desde la página de Apple, que se cortó, así que hay que confirmarlas antes de publicar:
  - no se puede exigir cuenta para lo que no depende de una cuenta (5.1.1(v));
  - si se ofrece crear cuenta, hay que ofrecer borrarla desde la app (5.1.1(v));
  - si se usa Google, hay que ofrecer también una alternativa equivalente en privacidad, en la práctica "Iniciar sesión con Apple" (4.8);
  - compartir datos personales con terceros necesita permiso y tiene usos limitados (5.1.2).

## Goals / Non-Goals

**Goals:**
- Los gastos sobreviven a cambiar de teléfono y se comparten en el hogar.
- Quién pagó, el reparto y el saldo, para reemplazar el Excel.
- Gastos que no son del súper, sin ensuciar los análisis de súper.
- Borrar la cuenta y el consentimiento para los estudios, bien hechos desde el primer día.
- Sin cuenta, todo sigue igual que hoy.
- Costo cero en capas gratis.

**Non-Goals:**
- Empaquetar la app con Capacitor y publicarla: es otro change.
- Avisos de la app.
- Los estudios de Changuito Empresas: este change deja solo el consentimiento y su registro.
- Iniciar sesión con mail y contraseña o con el teléfono: los SMS cuestan.
- Ver los cambios al instante: no hay websockets.
- Resolver conflictos dentro de un mismo gasto.

## Decisions

### 1. Iniciar sesión: Firebase Authentication con Google y con Apple

**Por qué Firebase Authentication.** Es gratis para estos dos proveedores en el plan sin costo. Se activa sobre el mismo proyecto de Google Cloud y resuelve el inicio de sesión en la web ahora y en Capacitor después, con el plugin nativo. Las alternativas descartadas:
- usar Google Identity Services y Apple por separado: son dos integraciones, y el token lo armaríamos nosotros;
- Auth0 o Clerk: tienen planes gratis con límites y sacan los datos de Google Cloud.

**Web:** `signInWithPopup` en todos lados (cambiado el 05-12). La redirección necesita el almacenamiento de terceros de `firebaseapp.com`, que Safari y Chrome bloquean cuando el sitio está en otro dominio: en el iPhone no terminaría de entrar. La guía de Firebase da la ventana emergente como una de las salidas; las ventanas que abre un toque no se bloquean. Si un navegador dentro de otra app la bloquea (`auth/popup-blocked`), la app pide abrir Changuito en Safari o Chrome. La app de Capacitor usa el inicio de sesión nativo.

**Apple.** Necesita la cuenta de Apple Developer (USD 99 por año) para crear el Services ID y la clave. Se desarrolla y se prueba con Google, con el interruptor apagado. El interruptor se prende recién cuando Apple esté configurado, junto con la publicación en las tiendas. Así se cumple la spec (los dos botones, con el mismo peso) sin gastar antes de tiempo.

**API.** Verifica el token de Firebase en cada pedido con `google.oauth2.id_token.verify_firebase_token`, de `google-auth`, que ya está instalada porque la usa BigQuery. Revisa el emisor, la audiencia, el vencimiento y la firma con las claves públicas de Google, guardadas en caché. No hace falta `firebase-admin` para verificar.

**Borrar el usuario de Firebase.** Se borra con la REST de Identity Toolkit (`accounts:delete`), con la cuenta de servicio. Así se evita sumar `firebase-admin` y su peso en memoria.

**El id de la persona.** Es el `uid` de Firebase. El mail y el nombre se guardan solo para mostrarlos.

### 2. Almacenamiento: Firestore nativo, capa gratis, siempre a través de la API

**La base.** `(default)` en `us-central1`. La capa gratis da, por día, 1 GiB guardado, 50.000 lecturas, 20.000 escrituras y 20.000 borrados.

**Por qué a través de la API.** El navegador nunca habla con Firestore. La API valida la membresía, los datos y los topes en un solo lugar, sin reglas de seguridad duplicadas. Se descartaron:
- Cloud Storage, porque tiene pocas escrituras gratis y dos teléfonos que escriben a la vez se pisan;
- BigQuery, porque está prohibido.

**Dependencia nueva:** `google-cloud-firestore` 2.34.2. Medido el 04-12 (tarea 3.8): con el interruptor apagado no se importa y la API arranca igual (~128 MiB); con el cliente creado suma 4,7 MiB, poco frente al 1 GiB de la instancia.

### 3. Modelo de datos: espacios

Cada gasto vive en un espacio: el personal de cada cuenta, o el de su hogar. Así un solo mecanismo de sincronización sirve para los dos casos.

**`cuentas/{uid}`:**
- `nombre`, `mail`, `creado` y `ultimo_uso`;
- `hogar` (id o null) y `hogares_anteriores` (para anonimizarse también ahí si borra la cuenta);
- `estudios`: `{acepta, version, fecha}`.

**`cuentas/{uid}/consentimientos/{auto}`:** `{fecha, version, decision}`. Solo se agregan registros, nunca se pisan.

**`espacios/{id}`:**
- `tipo`: `personal`, con id `p_{uid}`, u `hogar`, con un UUID;
- `miembros` (uids), `nombres`, `ex` (los que salieron o borraron la cuenta, para el saldo) y `version` (un contador);
- `registros` (cuántos hay).

**`espacios/{id}/registros/{id_registro}`:**
- `tipo`: `gasto`, `pago_entre_miembros` o `ex_miembro`;
- `datos`: el gasto en JSON, validado en la API con un modelo de tamaño acotado;
- `autor` (uid), `version` (entero), `borrado` (bool) y `actualizado`.

**`invitaciones/{sha256(codigo)}`:** `{hogar, creada_por, vence, usada_por}`. El código tiene 16 bytes al azar y va en el link `…/gastos/unirse#c=<codigo>`. Se guarda solo su hash.

**`uso/{fecha}`:** contadores de lecturas y escrituras del día, con la fecha del Pacífico, porque la capa gratis de Firestore se reinicia a medianoche de allá. Cada instancia junta lo suyo en memoria y lo suma cada 50 operaciones o cada minuto.

**Lo que se purga solo.** Las lápidas (a los 90 días) y las invitaciones (37 días después de creadas) llevan el campo `purgar_en`, y las borra la API, no una política TTL, porque los borrados por TTL no tienen capa gratis (cambiado el 05-12): la limpieza diaria se lleva las invitaciones y la primera subida del día de cada espacio, sus lápidas. Las cuentas tampoco usan TTL, porque borrar el documento no borra su espacio ni lo que dejó en un hogar: una limpieza que corre una vez por día y por instancia, cuando alguien entra, borra completas hasta 3 cuentas sin uso hace 2 años y termina los borrados que quedaron a medias. Así no hace falta un programador de tareas.

**Versiones.** Las asigna el servidor en una transacción, igual que en la versión anterior del diseño:
- traer cambios es `version > n`, en páginas de 200. Si el teléfono no sincroniza hace más de 85 días (manda `ultima_vez`), pudo perderse lápidas ya purgadas: se le manda todo (`completo: true`) para que reemplace su copia;
- los borrados son lápidas, que se purgan a los 90 días;
- el `id_registro` es el `id` del gasto, así que una misma subida repetida no duplica.

**Mover gastos entre espacios.** Se copian:
- al crear un hogar y elegir sumar los gastos anteriores, se copian del espacio personal al del hogar con "Pagó" quien los cargó y, si no tenían reparto, todo a su cargo: sumar lo anterior no le crea deudas a nadie, y cada gasto se puede repartir después;
- al salir del hogar, los que cargó la persona se copian al espacio personal y quedan también en el hogar, para que el saldo no cambie;
- al borrar el hogar, cada miembro conserva copia de los suyos.

**El teléfono.** Sincroniza su espacio actual, que es el del hogar si tiene uno y el personal si no. Los gastos personales anteriores a sumarse a un hogar siguen visibles en una pestaña "Solo míos".

**Compatibilidad.** Los campos nuevos del `Gasto` son opcionales:
- `pago_de` (uid), `reparto` (`{uid: porcentaje}`), `rubro` (null si es súper) y `actualizado`;
- un gasto sin `rubro` es de súper.

### 4. Sincronización en el teléfono

- `localStorage` sigue siendo lo que muestra la pantalla.
- **Claves locales nuevas:**
  - `changuito.cuenta.v1`: uid, espacio y `ultima_version`;
  - `changuito.pendientes.v1`: lo que falta subir.
- **El ciclo:**
  1. subir los pendientes, en tandas de hasta 50 (`POST /api/espacio/subir`);
  2. traer los cambios (`POST /api/espacio/cambios`);
  3. aplicar: gana la versión más alta del servidor, y los borrados quitan el gasto;
  4. guardar `ultima_version`.
- **Cuándo corre:**
  - al abrir Mis gastos;
  - 2 s después de cada cambio;
  - en `visibilitychange`;
  - cada 60 s a la vista.

  Nunca en segundo plano.
- **Errores:**
  - sin red: queda pendiente, sin avisar;
  - 401 (token vencido): se renueva el token y se reintenta;
  - 403 (ya no es miembro): pasa al espacio personal, con aviso;
  - 404 (el hogar se borró): pasa al espacio personal, con aviso;
  - 429 (tope): se muestra el motivo.
- **El token.** Lo renueva el SDK de Firebase y va en el encabezado `Authorization: Bearer`. Los datos van en el cuerpo de un `POST`, nunca en la URL.

### 5. Saldo

- **Una función pura**, `saldoDelHogar(gastos, pagos, miembros)`.
- **Montos en centavos enteros.** El redondeo de las partes se le asigna a quien pagó.
- **Simplificación golosa:** el mayor deudor le paga al mayor acreedor, hasta que todos quedan en cero. Da a lo sumo n−1 pagos.
- **Acumulado y del mes** (decidido por Rodrigo el 04-12). El acumulado arrastra la deuda, como el Excel de una pareja, y es el que se salda: "Saldamos" anota un `pago_entre_miembros`. El del mes es la misma función con los gastos de ese mes y sin los pagos, así que saldar no lo cambia y dice siempre cómo se repartió ese mes.
- **Qué devuelve:** por miembro, lo que puso, lo que le tocaba y el neto; y los pagos sugeridos para quedar en cero.
- **Ex miembros.** Un miembro que borró su cuenta queda como un registro `ex_miembro`, para que el saldo siga cerrando.
- **Partes iguales se guarda explícito** (decidido al implementar, 04-12): el reparto por defecto es `{uid: 100/n}` entre los miembros de ese momento, no `null`. Con `null` ("los miembros actuales"), sacar a alguien cambiaba el reparto de los gastos viejos y movía el saldo de los demás, contra la spec. Un `null` heredado se lee como partes iguales entre los miembros activos.
- **Borrar la cuenta y los pagos.** Al borrar su cuenta, los gastos que cargó la persona se borran, pero los pagos que le hicieron quedan a nombre del ex miembro. Por eso el saldo puede quedar "Ex miembro le debe $ X a Rodrigo": la cuenta cierra, y es lo que pide la spec.

### 6. Gastos que no son del súper

- Una constante única, `RUBROS_NO_SUPER`, con los 9 rubros por defecto.
- **Rubros propios** (decidido por Rodrigo el 04-12): el usuario renombra, agrega y saca rubros.
  - Sin cuenta, la lista va en `changuito.rubros.v1`; si no existe, valen los 9 por defecto. En un hogar, va en el espacio como un documento más, que se sincroniza como los gastos (gana la versión más alta).
  - Cada rubro tiene una clave fija: renombrar cambia el nombre y no toca los gastos, que guardan la clave. Los nuevos llevan `propio-<id>`.
  - Sacar un rubro pasa sus gastos a `otros` (con `actualizado` nuevo, para que se sincronice). `otros` no se puede sacar.
  - Una clave que no está en la lista se muestra como "Otros gastos": así un gasto nunca queda sin nombre, aunque llegue de otro teléfono antes que la lista.
  - Topes: 20 rubros y 30 caracteres. Los nombres no repiten otro rubro, "Súper" ni los rubros de los productos del súper, porque en "En qué gastaste" se verían dos filas iguales.
- `AnotarMonto` suma un selector "Súper | rubro".
- Un filtro único, `soloSuper(gastos)`, para toda tarjeta de súper. El total, la comparación con el mes anterior, "En qué gastaste", los movimientos, el saldo y el Excel usan todos los gastos.

### 7. API

**Módulos e interruptor.** Dos módulos nuevos, `api/cuenta.py` y `api/espacio.py`, con el interruptor `CUENTAS_ACTIVAS`. Apagado, responden 404 `{"activo": false}`. `GET /api/cuenta/estado` le dice al frontend si debe ofrecer la cuenta.

**Modo prueba** (agregado el 05-12, antes del primer deploy). `CUENTAS_ACTIVAS=prueba` deja entrar solo a los uids de `CUENTAS_UIDS_PERMITIDOS`; con la lista vacía no entra nadie, para que un olvido no la abra a todos. `/cuenta/estado` responde `prueba: true` y la app ofrece la cuenta solo en el teléfono que abrió un link con `#probar-cuentas` (queda recordado en ese teléfono). Así los demás no ven botones que después los rechazarían. `CUENTAS_ACTIVAS=1` la abre a todos.

**Endpoints.** Todos son `POST` con el token de Firebase:
- `/api/cuenta/entrar`: crea o actualiza `cuentas/{uid}` y su espacio personal; devuelve el espacio actual y el estado del consentimiento;
- `/api/cuenta/nombre` `{nombre}`: el nombre que ven los demás miembros;
- `/api/cuenta/estudios` `{acepta, version}`: agrega un registro de consentimiento y actualiza el actual;
- `/api/cuenta/borrar`: hace el borrado completo (decisión 8);
- `/api/espacio/subir` y `/api/espacio/cambios`;
- `/api/hogar/crear` `{sumar_anteriores}`;
- `/api/hogar/invitar`: devuelve el código, una sola vez;
- `/api/hogar/invitaciones`: las activas, para mostrarlas y anularlas;
- `/api/hogar/anular-invitacion` `{id}`;
- `/api/hogar/ver-invitacion` `{codigo}`: devuelve el nombre de quien invita, o el motivo de rechazo;
- `/api/hogar/unirse` `{codigo, sumar_anteriores}`;
- `/api/hogar/sacar` `{uid}`, `/api/hogar/salir` y `/api/hogar/borrar`.

**Topes.** Viven en un diccionario único, `TOPES`:
- 8 miembros;
- 3.000 gastos por espacio y 16 KB por gasto;
- 50 por tanda;
- 10 invitaciones por cuenta por día;
- 600 pedidos por cuenta por hora;
- 15.000 escrituras y 40.000 lecturas por día para todo el servicio, contadas en `uso/{fecha}`.

**Registros del servidor.** No se registran ni el cuerpo ni el token: solo la ruta, el estado y el uid truncado.

**Almacenamiento y pruebas.** `api/almacen.py` define una interfaz mínima de documentos con dos implementaciones: Firestore y una en memoria. La lógica se escribe una sola vez. Los tests y el recorrido local usan la de memoria (`CUENTAS_ALMACEN=memoria`). Solo con esa, `CUENTAS_TOKENS_DE_PRUEBA=1` acepta tokens `prueba:<uid>:<nombre>`, nunca contra Firestore; el nombre va con `encodeURIComponent`, porque un encabezado HTTP no admite tildes. Con el almacén en memoria tampoco se llama a la API de Firebase para borrar el usuario. `google.cloud.firestore` se importa recién al crear el almacén.

**Texto del consentimiento.** Su versión es una constante única, `VERSION_TEXTO_ESTUDIOS`, que comparten el frontend y la API.

### 8. Borrar la cuenta

En una sola operación de la API, por tandas:
1. borrar el espacio personal y sus registros;
2. en el hogar:
   - borrar los registros que cargó la persona;
   - cambiar `pago_de` y `reparto` de los demás registros a un id `ex_<n>`, con un registro `ex_miembro`, para que el saldo siga;
   - sacar a la persona de `miembros`;
3. borrar las invitaciones que creó o usó, porque guardan su uid y su nombre;
4. borrar los consentimientos y el usuario de Firebase;
5. borrar `cuentas/{uid}`, al final: mientras existe con `borrando`, un reintento sabe que tiene que terminar. Si se borrara antes y fallara Firebase, el próximo inicio de sesión crearía una cuenta nueva.

Las lápidas no guardan quién cargó el gasto, así que tampoco dejan rastro.

Si algo falla a mitad de camino, la cuenta queda marcada `borrando` y un reintento la termina. La app dice "Tu cuenta se está borrando; termina en menos de 30 días".

### 9. Pantallas

- **Sección Cuenta.** En el menú Más y al final de Mis gastos:
  - sin sesión: los botones de Google y de Apple, con el mismo peso;
  - con sesión: el nombre, "Sumar mis gastos a los estudios" (apagado), cerrar sesión y borrar la cuenta.
- **Primera vez que se inicia sesión con gastos en el teléfono:** "¿Subís tus 12 gastos a tu cuenta?".
- **Sin hogar,** una tarjeta "Compartir con mi hogar". Sin sesión es un botón que despliega la explicación y los botones de Google y de Apple, para no mostrarlos dos veces en la misma pantalla. Con hogar:
  - la tarjeta de saldo con "Saldamos";
  - "Pagó X" en cada movimiento;
  - quién pagó y el reparto en el formulario;
  - una sección Hogar plegada, con los miembros, invitar (link, QR y compartir), las invitaciones activas, sacar, salir y borrar.
- **Al abrir `…/gastos/unirse#c=`:** la pregunta "¿Te sumás al hogar de Rodrigo?", con el inicio de sesión si hace falta. El código se guarda en `sessionStorage` (sobrevive a una recarga), y se vuelve a leer si cambia el fragmento (otro link en la misma pestaña).
- **Interruptor en el frontend.** El estado de la cuenta se pide recién al abrir Mis gastos, el menú o un link de invitación, o si ya hay una cuenta guardada; y el SDK de Firebase se carga con `import()`. Apagado, no se descarga ni se pide nada más.
- Todo se diseña a 375–414 px y en formato es-AR.

## Risks / Trade-offs

- **[Datos personales legibles en el servidor]** Son datos personales bajo la Ley 25.326. Mitigaciones:
  - registrar la base ante la AAIP antes del encendido;
  - acceso solo a través de la API con membresía, sin acceso directo desde el navegador;
  - Firestore cifra en reposo;
  - nadie consulta datos de una persona a mano;
  - borrado real de la cuenta.
- **[Se pierde el argumento de "ni nosotros los leemos"]** Es el precio de poder recuperar la cuenta, sacar miembros y, con consentimiento, hacer los estudios. Es una decisión de Rodrigo del 04-12.
- **[Reglas de Apple sobre compartir datos con terceros (5.1.2)]** El texto que se leyó es ambiguo con "sale de la app" frente a "agregados". Antes del change de estudios: leer la página vigente completa y consultar a un abogado. Los informes agregados con mínimo de hogares no son datos personales, pero hay que confirmarlo.
- **[Apple cuesta USD 99 por año]** Se paga recién al publicar. Hasta entonces el interruptor queda apagado en producción.
- **[El inicio de sesión dentro de Capacitor]** El SDK web no sirve dentro de una app nativa. El change de la app suma el plugin nativo, y la API no cambia porque verifica el mismo token.
- **[Dos ediciones del mismo gasto a la vez]** Gana la última. Es raro con dos personas.
- **[Capa gratis superada]** El tope diario frena antes de pagar. Un hogar activo hace unas 10 escrituras y 40 lecturas por día, así que alcanza para unos 1.000 hogares activos. Antes de llegar a eso se decide con Rodrigo.
- **[Memoria de la API]** Se mide en local antes de desplegar.

## Migration Plan

1. Frontend con los rubros que no son de súper, el filtro de análisis y el Excel nuevo. Funciona sin cuenta y se puede desplegar antes.
2. API con `CUENTAS_ACTIVAS` apagado y las dependencias.
3. Con el OK de Rodrigo: Firebase sobre el proyecto, con el proveedor de Google, y Firestore nativo en `us-central1`, con los roles `roles/datastore.user` y `roles/firebaseauth.admin` (para borrar el usuario de Firebase al borrar la cuenta) para la cuenta de servicio. Sin políticas TTL: los borrados por TTL no tienen capa gratis en Firestore ($0,01 cada 100.000), así que la API purga `purgar_en` con borrados comunes, que sí la tienen (20.000 por día).
4. Prueba en el sitio desplegado con el interruptor prendido solo para cuentas de prueba, mediante una lista de uids permitidos, entre dos teléfonos.
5. Antes de abrirlo a todos:
   - registrar la base ante la AAIP;
   - configurar Apple, cuando se pague Apple Developer;
   - prender el interruptor, junto con la publicación de la app.
6. **Vuelta atrás:** apagar el interruptor. Los teléfonos conservan sus copias como gastos locales.

## Open Questions

- El mínimo de hogares por número de los estudios (30 es la referencia) se fija en el change de estudios, no acá.
