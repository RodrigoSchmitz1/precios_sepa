## 1. Elegir la promo

- [x] 1.1 Escribir los casos en `api/fixtures/aviso_de_promo.json`: vencida ese día, revisada hace 32 días, solo online, algunos rubros, segmento, empate por tope, día fijo, sin promos, seis días desde el último aviso y cambio de mes. Verificar: cada escenario de "Qué promo se elige" tiene su caso.
- [x] 1.2 `utils/avisoDePromo.ts` y la función en `api/avisos_promos.py`. Verificar: las dos pruebas leen ese archivo y pasan; cambiar un desempate en una sola hace fallar su prueba.

## 2. El servidor

- [x] 2.1 Interruptor `AVISOS_PROMOS` y rutas de estado, guardar, mío y borrar, con topes y la lista de servicios de avisos confirmada en su documentación. Verificar: pruebas con dirección ajena, `http`, banco inventado, tope lleno, modo prueba y apagado, donde borrar sigue andando.
- [x] 2.2 Guardar lo mínimo. Verificar: una prueba recorre todo lo guardado y no encuentra zona, IP ni cuenta; los registros no muestran dirección, claves ni bancos.
- [x] 2.3 Envío: token de Google, marcar antes de mandar, vencimiento a la noche, 404/410 borra, 180 días borra. Verificar: pruebas con dos corridas iguales, dos a la vez, falla pasajera y reintento, token ajeno y sin token. Ninguna toca BigQuery ni la red.
- [x] 2.4 Sumar `pywebpush` con versión fija, importada solo al enviar. Verificar: el arranque no la importa y la memoria antes y después queda en `docs/DECISIONES.md`.

## 3. Activar y cambiar

- [x] 3.1 `sw-avisos.js`, servido desde la raíz sin caché larga. Verificar: no tiene `fetch`; con la app abierta o cerrada, tocar el aviso abre la promo una sola vez.
- [x] 3.2 La línea en Inicio con todos sus estados, y una sola si coincide con la de hoy. Verificar: una prueba por estado; con la función apagada, las pruebas y capturas de Inicio son iguales a las de antes.
- [x] 3.3 La hoja para activar, el permiso y el guardado. Verificar: el permiso se pide solo con el toque; sin conexión no queda activo y "Reintentar" anda.
- [x] 3.4 iPhone sin ícono, iOS anterior a 16.4, permiso negado, navegador sin avisos y app de Android. Verificar: una prueba por caso; ninguno pide permiso de más.
- [x] 3.5 Los ajustes, "No compro en…" y apagar. Verificar: el día se recalcula al tocar; apagar sin conexión corta los avisos y borra al volver la señal.
- [x] 3.6 Al abrir la app: renovar, anotar de nuevo si se perdió y mandar cambios de bancos o zona. Verificar: sin el aviso activo no sale ningún pedido con los bancos.

## 4. La promo y la privacidad

- [x] 4.1 La promo que abre el aviso, con tope usado según los gastos, fuente y fecha de revisión. Verificar: pruebas de hoy, de otro día, de una promo que ya no está y de un súper sin precios.
- [x] 4.2 `/lista?cadena=`: ese súper primero. Verificar: los totales no cambian y una cadena desconocida no rompe la pantalla.
- [x] 4.3 Textos de `/privacidad`, de la hoja y de Mis tarjetas. Verificar: "solo en este teléfono" no aparece con el aviso activo, y un segmento marcado se nombra antes del permiso.

## 5. Ponerlo en marcha (cada paso con OK de Rodrigo)

- [x] 5.1 Ver si hay tareas de Cloud Scheduler en la cuenta y mostrarle qué se va a crear y cuánto cuesta. Verificar: dio el OK antes de crear algo.
- [x] 5.2 Crear claves, identidad sin permisos y tarea pausada, con los comandos en `docs/promos-bancarias.md`. Verificar: la clave privada no aparece en pantalla, en el repo ni en los registros.
- [x] 5.3 Publicar apagado y pasar a prueba. Verificar: otro teléfono ve Inicio igual que antes.

## 6. Revisión completa

- [x] 6.1 Recorrido con un servicio de avisos simulado: marcar bancos, activar, recibir, abrir la promo, sacar un súper y apagar. Verificar: pasa en todos los navegadores configurados.
- [x] 6.2 Mirar todos los casos en WebKit y Chromium a 320, 390 y 414 px, claro y oscuro, al lado de la maqueta, con letra agrandada, lector de pantalla y "Reducir movimiento". Verificar: capturas mostradas a Rodrigo.
- [x] 6.3 Correr todas las pruebas del frontend y de la API, `tsc`, `eslint` y la compilación. Verificar: todo pasa.
- [ ] 6.4 En el iPhone de Rodrigo, desde el ícono: activar, recibir un envío a mano con la app cerrada, tocarlo y apagarlo. Verificar: llega una vez, abre la promo y en el servidor no queda nada.
- [ ] 6.5 Anotar lo decidido y lo medido en `docs/DECISIONES.md`. Verificar: están la regla, los seis días, los 31 días y la memoria.
