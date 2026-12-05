# Tasks

## 1. Gastos que no son del súper (sin cuenta)

- [x] 1.1 `types/index.ts` y `utils/gastos.ts`: sumar a `Gasto` los campos opcionales `rubro`, `pago_de`, `reparto` y `actualizado`; crear la constante `RUBROS_NO_SUPER` y el filtro `soloSuper`; `esGasto` sigue aceptando los gastos viejos (test)
- [x] 1.2 `AnotarMonto`: selector "Súper | rubro"; con un rubro, oculta la cadena y pide una descripción opcional (tests)
- [x] 1.3 Pasar por `soloSuper` todas las tarjetas de súper: cadena más barata, mezclar dos cadenas, promos, tu inflación, compra habitual, avisos, próxima compra, con qué pagaste, lo que más compraste y presupuesto. Tests con un mes que tiene alquiler
- [x] 1.4 Resumen: el total dividido en "Súper" y "Otros gastos", "En qué gastaste" con los rubros que no son de súper y los movimientos con el rubro (tests)
- [x] 1.5 Excel: columna "súper o rubro" (tests)

- [x] 1.6 Rubros propios: `utils/rubrosNoSuper.ts` con la lista guardada (`changuito.rubros.v1`, los 9 por defecto si no hay), validación de nombres y topes, renombrar, agregar y sacar (pasa los gastos a `otros`); nombres e íconos leídos de la lista en todas las pantallas y el Excel (tests)
- [x] 1.7 Pantalla "Tus rubros" en Mis gastos: renombrar, ícono, agregar y sacar con confirmación que dice cuántos gastos pasan a "Otros gastos" (tests)

## 2. Saldo (función pura)

- [x] 2.1 `utils/saldoHogar.ts`: neto por miembro en centavos, redondeo a cargo de quien pagó, simplificación golosa, pagos entre miembros y ex miembros; por miembro, lo que puso, lo que le tocaba y el neto. El saldo del mes es la misma función con los gastos del mes y sin pagos. Tests con los escenarios de la spec (dos, tres, "Están a mano", el mes con deuda anterior y saldar sin cambiar el mes)

## 3. API de cuentas y espacios

- [x] 3.1 `api/cuenta.py`: interruptor `CUENTAS_ACTIVAS`, lista de uids permitidos para la prueba, verificación del token con `google-auth`, `GET /api/cuenta/estado` y `POST /api/cuenta/entrar`; agregar `google-cloud-firestore`
- [x] 3.2 `api/espacio.py` (gastos, pagos y la lista de rubros del hogar): `subir` (con la versión asignada en una transacción y los datos validados con un modelo acotado) y `cambios` (paginado), con control de membresía
- [x] 3.3 Hogar: `crear` (sumar los gastos anteriores), `invitar`, `anular-invitacion`, `ver-invitacion`, `unirse` (código de un solo uso, que vence a los 7 días y se guarda hasheado), `sacar`, `salir` y `borrar`, con las copias entre espacios
- [x] 3.4 `cuenta/estudios`: registro de solo agregado, con fecha, versión y decisión; `VERSION_TEXTO_ESTUDIOS` en un solo lugar
- [x] 3.5 `cuenta/borrar`: borrado completo por tandas, con los ex miembros en el hogar, el estado `borrando` reanudable y el borrado del usuario de Firebase por Identity Toolkit
- [x] 3.6 Topes en `TOPES` (miembros, gastos, tamaño, tanda, invitaciones, pedidos por hora y uso diario), cada uno con su motivo legible
- [x] 3.7 Tests con un Firestore falso y tokens falsos:
  - un token inválido o vencido;
  - una cuenta que no es miembro;
  - un miembro sacado;
  - una invitación usada, vencida o anulada;
  - las versiones en orden y las lápidas;
  - borrar la cuenta con un hogar y que el saldo siga cerrando;
  - el registro del consentimiento;
  - cada tope;
  - el interruptor apagado;
  - que no se registre ni el cuerpo ni el token;
  - que no haya ningún trabajo de BigQuery.
- [x] 3.8 Medir la memoria de la API al arrancar con la dependencia nueva

## 4. Frontend: cuenta, sincronización y hogar

- [x] 4.1 Firebase Auth web: Google ahora y Apple con su botón listo (oculto mientras falte configurarlo); ventana emergente en la computadora y en el celular (la redirección no anda con firebaseapp.com en otro dominio); cancelar no rompe nada (tests con el SDK simulado)
- [x] 4.2 Sección Cuenta (menú Más y Mis gastos): entrar, el nombre, los estudios apagados con su texto y versión, cerrar sesión (con copia o sin copia) y borrar la cuenta con su confirmación (tests)
- [x] 4.3 Subir los gastos del teléfono al iniciar sesión por primera vez, y "solo en este teléfono" si dice que no (tests)
- [x] 4.4 `utils/sincronizar.ts`: pendientes, subir en tandas, traer y aplicar, y los casos 401, 403, 404, 429 y sin red. Tests: sin conexión se sube una vez; un borrado llega al otro teléfono; sacado del hogar pasa al espacio personal
- [x] 4.5 Hogar: crear (sumar los gastos anteriores), invitar (link, QR, compartir y las invitaciones activas), `…/gastos/unirse#c=` con el inicio de sesión si hace falta, sacar, salir y borrar (tests)
- [x] 4.6 Quién pagó y el reparto en el formulario y en la edición; "Pagó X" en los movimientos (tests)
- [x] 4.7 Tarjeta del saldo: el acumulado con "Saldamos" y el del mes elegido, con lo que puso cada uno y lo que le tocaba (tests)
- [x] 4.8 Excel con hogar: quién pagó, la parte de cada miembro y la hoja de pagos (tests)
- [x] 4.9 `/privacidad`: secciones "Tu cuenta y tu hogar" y "Estudios de Changuito", con "todavía no está activo" mientras el interruptor esté apagado (tests)
- [x] 4.10 Recorrido en iPhone (WebKit, 414 px), con dos contextos como dos teléfonos y la API local con el Firestore y el token falsos: entrar, crear el hogar, sumarse, cargar sin conexión, saldar, sacar, salir y borrar la cuenta, sin desborde

## 5. Puesta en marcha y documentación

- [x] 5.1 Con el OK de Rodrigo: Firebase sobre el proyecto con el proveedor de Google, y Firestore nativo en `us-central1`, con los roles para la cuenta de servicio (`datastore.user` y `firebaseauth.admin`); sin TTL, porque sus borrados no tienen capa gratis
- [x] 5.2 Prueba en el sitio desplegado con uids permitidos, entre dos teléfonos reales; medir las lecturas y escrituras por día de un hogar (05-12: todo anduvo, sin conexión incluido; 138 lecturas y 53 escrituras en el día de prueba)
- [x] 5.3 `docs/DECISIONES.md`: por qué cuenta y no el hogar cifrado, por qué Firebase y Firestore, los topes, lo medido y las reglas de las tiendas
- [ ] 5.4 Antes de abrirlo a todos (Rodrigo): registrar la base ante la AAIP; configurar Apple cuando se pague Apple Developer; confirmar las reglas 4.8, 5.1.1 y 5.1.2 en la página vigente de Apple

## Workflow follow-up

- Desplegar en el orden del diseño: frontend con rubros → API apagada → Firebase y Firestore → prueba con uids permitidos → encendido junto con la publicación de la app. Cada paso con el OK de Rodrigo
- Archivar el change después de verificarlo en producción
- Changes siguientes: la app con Capacitor (con el inicio de sesión nativo), los estudios de Changuito Empresas (con revisión legal) e importar el Excel histórico
