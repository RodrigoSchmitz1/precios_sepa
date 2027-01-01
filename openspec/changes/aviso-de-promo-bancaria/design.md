## Context
La maqueta aprobada es `docs/maquetas/avisos-estilo/index.html`. Tiene el lunes en la app, el martes con el aviso y cuatro casos: ya marcó bancos, no los marcó, entra sin el ícono, no dio permiso.

Hoy no hay service worker ni avisos del teléfono. `utils/promosBancarias.ts` ya filtra por día, zona y tarjetas, `BancoDeHoy` muestra con qué pagar hoy en el súper elegido, y `api/promos_bancarias.py` sirve las vigentes desde un archivo. `almacen.py` ya maneja Firestore, con una versión en memoria para las pruebas.

En iPhone los avisos web existen desde iOS 16.4, solo desde el ícono del inicio, y el permiso se puede pedir solo en respuesta a un toque. Tras un "No permitir", el teléfono no vuelve a preguntar ([WebKit](https://webkit.org/?p=13878)). Por eso la hoja explica primero.

## Goals / Non-Goals

**Goals:**
- Enterarse del mejor día sin abrir la app, con tres toques y una sola vez.
- Que nunca llegue un aviso de una promo que ese día no vale.
- Guardar lo mínimo y poder borrarlo en un toque.

**Non-Goals:**
- Otros tipos de aviso, más de uno por semana y la app de Android.
- Saber en el servidor cuánto tope se usó: sale de los gastos, que no viajan. Lo dice la app al abrir la promo.

## Decisions

**La regla va en los dos lados, con un solo archivo de casos.** La app no puede preguntarle al servidor antes de activar, porque mandaría los bancos sin permiso. Queda en `utils/avisoDePromo.ts` y en `api/avisos_promos.py`, y las dos pruebas leen `api/fixtures/aviso_de_promo.json`. Los casos incluyen cómo se escribe cada súper en pantalla ("Día", no "Dia").

**Una ventana de siete días que se corre, no la semana del calendario.** La ventana empieza hoy o, si ya hubo un aviso, a los seis días de ese aviso. Se avisa si la elegida cae hoy. Así la línea y el envío siempre coinciden, aunque alguien lo active un miércoles. Seis y no siete para que pasar del martes al lunes no deje una semana vacía. La línea necesita la fecha del último aviso: la trae el servidor al abrir la app.

**Porcentaje primero, tope para desempatar.** No se sabe cuánto va a gastar cada uno, así que no se inventa un ahorro en pesos. El tope se muestra siempre.

**31 días de revisión.** Hay promos con vigencia de tres meses cargadas una sola vez. Un aviso equivocado en la caja cuesta más que uno que no llega. Vale la fecha del archivo o la del vigilante, la más nueva.

**Cloud Scheduler dispara `POST /api/avisos/enviar` a las 9, y de nuevo a las 9:30.** Una tarea con dos horarios si el formato lo permite (`0,30 9 * * *`, hora de Buenos Aires). Son gratis tres tareas por cuenta de facturación ([precios](https://cloud.google.com/scheduler/pricing)); hay que confirmar que no estén usadas. Se descartó GitHub Actions, que se demora horas, y la PC de Rodrigo, que puede estar apagada.

**Quién puede disparar.** El servicio es público, así que la ruta verifica el token de Google: firma, audiencia y que el mail sea el de la identidad creada para esto, que no tiene ningún permiso.

**Marcar antes de mandar.** En una transacción se anota la fecha del aviso y después se manda. Si el servicio de avisos falla por un rato, se vuelve atrás y lo intenta la corrida de las 9:30. Si el servidor se cae en el medio, se pierde un aviso: es mejor que mandarlo dos veces. Con 404 o 410 se borra lo guardado. El aviso vence a la noche.

**La dirección de avisos es la llave.** Es larga y al azar, y quien la tiene puede cambiar o borrar ese aviso; no hace falta cuenta. Viaja en el cuerpo y el documento se llama con su resumen SHA-256. Como el servidor le manda un pedido a esa dirección, se aceptan solo `https` y los dominios de Apple, Google, Mozilla y Microsoft, sin seguir redirecciones. La lista se confirma con la documentación de cada uno al implementar.

**Rutas.** `GET /avisos/estado` (interruptor y clave pública), `POST /avisos/guardar`, `POST /avisos/mio` (último aviso, y renueva la fecha como mucho una vez por semana), `POST /avisos/borrar` y `POST /avisos/enviar`. Topes: 2.000 teléfonos (10 en prueba) y 20 pedidos de guardar por conexión y por hora, contados en memoria sin guardar la IP.

**Un service worker que solo avisa.** `public/sw-avisos.js` atiende `push` y `notificationclick`, sin `fetch` ni caché: no puede dejar a nadie con una versión vieja de la app. Se registra al activar, no al entrar. Todo `push` muestra un aviso, porque Safari saca el permiso si no.

**Al abrir la app con el aviso activo** se revisa que el teléfono siga anotado. Si se perdió y el permiso sigue, se anota de nuevo sin molestar. Si cambiaron los bancos o los súper de la zona, se mandan. Se guardan los súper y no la zona; los que la persona sacó se recuerdan en el teléfono, para no volver a sumarlos al cambiar de zona.

**El aviso abre `/?aviso=<id de la promo>&dia=<fecha>`.** La fecha permite decir "era del martes". "Armar la compra" abre `/lista?cadena=<súper>`, que es nuevo: pone ese súper primero sin cambiar los totales.

**Una línea, no dos.** `BancoDeHoy` contesta por el súper elegido y la línea nueva por la semana. Si es la misma promo, queda la nueva.

**Claves.** El par VAPID se crea una vez con un script que manda la privada directo a Secret Manager, sin mostrarla. Si se pierde o se cambia, todos tienen que activar de nuevo.

**`pywebpush`, importada al enviar.** El cifrado no se escribe a mano. Se mide la memoria del servicio antes y después; si pasa del margen, se busca otra más chica.

## Risks / Trade-offs

- **No se cargan las promos del mes** → no llega ningún aviso. El envío deja en los registros cuántos no tuvieron promo, y `/health` ya avisa de la revisión vieja.
- **El iPhone puede perder la anotación** → se revisa al abrir la app. Quien no la abre no se entera: se acepta.
- **El service worker sería el primero del sitio** → sin `fetch` no toca la carga. Para sacarlo, alcanza con publicar uno que se desinstale.
- **Se guardan datos en el servidor sin cuenta** → empieza en prueba y se abre a todos después de la AAIP.
- **La promo cambia después del aviso** → se muestra la fecha de revisión y "confirmá en la app del banco".

## Migration Plan
1. Publicar con `AVISOS_PROMOS` apagado: Inicio queda igual.
2. Con OK de Rodrigo: habilitar Cloud Scheduler y Secret Manager si falta, crear la identidad, las claves y la tarea, pausada.
3. Pasar a `prueba`, activar en su iPhone y disparar un envío a mano.
4. Prender la tarea y mirar dos semanas.
5. Abrir a todos, con otro OK.

Volver atrás: `AVISOS_PROMOS` apagado y la tarea en pausa. Lo guardado se puede borrar igual.

## Open Questions
- ¿Queda alguna tarea gratis de Cloud Scheduler en la cuenta? Se mira en 5.1; una paga sale USD 0,10 por mes y necesita OK.
