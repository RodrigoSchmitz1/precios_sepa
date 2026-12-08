# Tasks

## 1. Tachar y "Terminé la compra" (sin cuenta)

- [x] 1.1 `ItemLista.tachado?: boolean` en `types/index.ts`. `leerLista` lo acepta solo si es `true` y `sumarListas` no lo copia de la lista recibida. Funciones puras `tacharEnLista(lista, id)` y `sacarTachados(lista)` en `utils/lista.ts`. Se verifica con tests en `utils/lista.test.ts`: una lista vieja sin el campo, ida y vuelta de tachar, `listaALink` igual con o sin tachados, y `sumarListas` que no copia lo tachado.
- [x] 1.2 En `TuLista.tsx` / `ListaPage.tsx`: una casilla por producto (`aria-label` "<nombre>, en el changuito", de 24 px o más) y el estilo tachado y atenuado. "Terminé la compra" aparece solo con tachados y tiene "Deshacer" (`SEGUNDOS_PARA_DESHACER`) en `ProveedorLista`. Se verifica con un test de componente: tachar no cambia el total de Mi compra, "Terminé la compra" deja los no tachados y "Deshacer" los devuelve.
- [x] 1.3 Recorrido a 375 y 414 px (Playwright WebKit, `reference_probar_en_iphone`), sin desplazamiento horizontal: tachar, recargar, que siga tachado, y terminar la compra. Se verifica con una captura.

## 2. API: `item_lista`, `editado_por` y el tope

- [x] 2.1 En `api/espacio.py`: `item_lista` en `TIPOS_DEL_TELEFONO` y `_item_lista_valido`, que exige id `l-<id_producto>`, `id_producto` de 4 a 14 dígitos, `nombre` ≤ 120, `cantidad` entera de 1 a 99, `categoria` opcional ≤ 80, `pedido` opcional ≤ 60, `tachado` bool y `orden` numérico. Se verifica con tests en `api/test_cuentas.py`: uno válido, uno con id que no coincide y uno con cantidad 0 o 100.
- [x] 2.2 `escribir` guarda `editado_por` (también en las lápidas) y `cambios` lo devuelve. `autor` no cambia. Se verifica con un test: Sofía edita un gasto de Rodrigo, y queda `autor` Rodrigo y `editado_por` Sofía.
- [x] 2.3 Tope `items_lista_por_espacio` (50) en `TOPES`, con el mensaje "La lista del hogar llegó a 50 productos.". Hay un contador `items_lista` en el espacio. Las altas que pasan el tope no se escriben y vuelven en `rechazados`, y el resto de la tanda se escribe. Se verifica con tests: 49 más 2 altas da 1 aceptada y 1 rechazada, y un gasto en la misma tanda se escribe igual. Otro test lee `frontend/src/utils/lista.ts` y verifica `MAXIMO_PRODUCTOS = 50`, como el de `MAXIMO_FIJOS`.
- [x] 2.4 Respuesta corta de `cambios`: con `desde > 0`, `version <= desde` y sin traer todo de nuevo, contesta sin consultar los registros. Se verifica con un test que cuenta las lecturas del almacén en memoria (1 sin novedades, más de 1 con novedades) y otro que confirma que traer todo de nuevo sigue andando.
- [x] 2.5 Un no miembro que pide `cambios` o sube `item_lista` recibe 403, y ningún camino toca BigQuery. Se verifica con tests, y `pytest api/test_cuentas.py` pasa entero.

## 3. Sincronización en toda la app

- [x] 3.1 En `Layout.tsx`, el orden pasa a `ProveedorCuenta` › `ProveedorLista` › `ProveedorSincronizar` (nuevo, en `contexto/`), que reemplaza a `useSincronizar` de `GastosPage`: `cambio()`, `aviso` y `sinSubir` van por contexto. Se verifica con los tests de `GastosPage` y `sincronizar.test.ts`, que siguen pasando.
- [x] 3.2 La cadencia: 10 s en `/lista` y 60 s en las demás páginas, solo a la vista. Se suman el arranque, `visibilitychange` y 2 s después de un cambio, y nunca hay dos vueltas a la vez. Se verifica con un test con relojes falsos: el intervalo cambia al navegar a `/lista`, y en segundo plano no hay pedidos.

## 4. La lista en el espacio

- [x] 4.1 `pendientesDeLista(antes, despues, espacio)` en `utils/sincronizar.ts`: altas por producto nuevo o cambiado y borrados por producto que falta. Cambiar un producto por otro da el borrado del viejo y el alta del nuevo con el mismo `orden`. Se verifica con tests puros.
- [x] 4.2 `ProveedorLista` marca los pendientes en el mismo `setLista` y llama a `cambio()`, solo con la cuenta habilitada y sin el ejemplo `activo`. Al pasar el ejemplo a propio, sube todo. Se verifica con un test: con el ejemplo no hay pendientes; al tocarlo, aparecen tantos como productos.
- [x] 4.3 `aplicarRegistros` con `item_lista`: saltea lo pendiente, aplica altas y lápidas, ordena por `orden`, guarda y avisa con `changuito:lista-remota`. `ProveedorLista` lo escucha. Se verifica con tests: un registro pendiente no se pisa, Leche y Pan tachados por dos personas quedan los dos, y el encabezado cambia sin recargar.
- [x] 4.4 Rechazados por el tope: salen de los pendientes y de la lista local, y queda el aviso con el mensaje del servidor. Se verifica con un test con la API falsa.
- [x] 4.5 Entrar al hogar: la lista entera del hogar más `sumarListas` con la guardada, los pendientes de lo que difiere y el aviso "N de tus productos no entraron". Volver a lo personal: gana el teléfono (altas de todo más borrados de lo que había en el servidor personal). Cerrar sesión: la lista queda y se descartan los pendientes de lista. Se verifica con tests de los tres caminos (incluido 48 + 5 → 50 con 3 afuera).

## 5. Aviso del hogar

- [x] 5.1 `avisosDeLista(antes, registros, uidPropio, miembros)`, una función pura: "tachó", "sumó" y "sacó", agrupado por miembro ("Sofía tachó Leche y 2 más"), sin aviso por los cambios propios, al traer todo, con `ultima_version === 0` ni por cambios de cantidad. Se verifica con tests puros de cada caso de la spec.
- [x] 5.2 Componente `AvisoDelHogar` en `Layout`: `role="status"` y `aria-live="polite"`, 6 s, botón "Cerrar" de 24 px o más, arriba de la barra de abajo sin taparla, y uno nuevo reemplaza al anterior. Se verifica con un test de componente y la captura a 375 px.

## 6. Privacidad, decisiones y prueba real

- [x] 6.1 `PrivacidadPage.tsx`: en la sección de la cuenta y el hogar, qué se guarda de la lista, quién la ve, y que sin cuenta queda en el navegador. Se verifica con un test en `PrivacidadPage.test.tsx`.
- [x] 6.2 Recorrido local con 2 teléfonos (`api-cuentas` en el 8010 y `frontend-cuentas` en el 5190): sumar, tachar, terminar la compra, sin conexión, entrar y salir del hogar, y los avisos. Se cuentan las lecturas de una hora con `/lista` abierta, para confirmar unas 360 por teléfono. Se verifica con capturas y el número medido.
- [x] 6.3 `docs/DECISIONES.md`: una sección "Lista compartida en vivo" con el registro por producto, sondeo cada 10 s frente a escuchas de Firestore, la respuesta corta y lo medido en 6.2. Se verifica con la sección escrita.
- [x] 6.4 `npm run test`, `npm run build` y `pytest` pasan enteros. Se verifica con la salida de los tres.

## Workflow follow-up

- Commit, push y deploy, cada uno con el OK de Rodrigo (deploy con `--source`, sin `--set-env-vars`).
- Probarlo en producción con los dos uids permitidos y medir las lecturas y escrituras de un día de compra.
- Archivar después de `gastos-compartidos`, que todavía no está archivado.
