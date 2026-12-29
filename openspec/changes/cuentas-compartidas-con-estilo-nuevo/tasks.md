# Tasks

Trabajar en un worktree propio desde `origin/main`. Mirar la maqueta `docs/maquetas/compartir-estilo/index.html` a 390 px en sus nueve casos, claro y oscuro. Las diferencias con la maqueta están en `design.md`, decisión 1.

## 1. Servidor y cálculos

- [ ] 1.1 Crear con un participante y `sumarme` con `a_los_anteriores` en `api/especial.py`. Verificar en `test_especiales.py`: uno solo, ninguno, sin el dato, con gastos entre todos y entre algunos, terminado, dos que se suman seguidos y el tope de 30
- [ ] 1.2 `utils/especialEnPantalla.ts`: respuesta, columnas, pagos con el propio primero y texto de las cuentas. Verificar con tests: te deben, debés a uno, debés a varios, vos a mano, todos a mano, una sola persona, sin gastos, sin saber quién sos, 8 personas y más de un millón
- [ ] 1.3 El monto dictado. Verificar con tests al menos 15 frases: "42 mil", "$ 42.000", "cuarenta y dos mil", "un millón doscientos mil", "mil quinientos de hielo", sin monto y sin descripción

## 2. Gasto especial

- [ ] 2.1 `/especial/nuevo` y el botón de Mis gastos que la abre. Verificar con tests: nombre propio puesto, sin conexión no pierde lo escrito, doble toque crea uno solo, compartir rechazado y servicio apagado
- [ ] 2.2 Quién sos, sumarse y los gastos anteriores. Verificar con tests: en la lista, nombre repetido, con y sin gastos entre todos, y "Sumar a alguien" sin cambiar quién soy
- [ ] 2.3 La respuesta, las columnas y los pagos con "Deshacer". Verificar con tests y con "Reducir movimiento"
- [ ] 2.4 La hoja de anotar y editar, con dictado. Verificar con tests: por defecto, otra persona pagó, entre algunos, editar uno viejo, borrar con confirmación, falla sin perder lo escrito y sin reconocimiento de voz
- [ ] 2.5 La lista de gastos, cuánto puso cada uno, los pagos hechos, las opciones y terminado. Verificar con tests: cambiar quién soy, actualizar, terminar y reabrir

## 3. Hogar

- [ ] 3.1 La casa. Verificar con tests: 0, 1, 4, 5 y 8 personas, y lo que lee un lector de pantalla
- [ ] 3.2 La invitación: sin sesión, preguntar, otro hogar, gastos anteriores y ya sumado. Verificar que los tests de "Sumarse con una invitación" siguen pasando
- [ ] 3.3 La invitación que no sirve. Verificar con tests: usada, vencida, anulada, inexistente, hogar lleno, ya sos miembro, sin código y sin conexión
- [ ] 3.4 `/gastos/hogar`: miembros, invitar con QR, anular, sacar, salir y borrar. Verificar que los tests de "Tu hogar" siguen pasando en la pantalla nueva

## 4. Cierre

- [ ] 4.1 `/privacidad` con el dictado de un gasto. Verificar con su test
- [ ] 4.2 Correr en paralelo las pruebas de la API, `npm test`, `npm run lint` y `npm run build` en `frontend`, y los recorridos `e2e`. Verificar que terminan sin errores
- [ ] 4.3 Comparar con la maqueta a 360 × 640, 375, 390 y 414 px, claro y oscuro, con axe, WebKit y "Reducir movimiento". Verificar que no hay desplazamiento horizontal, que los botones miden 44 px o más y que no quedan emojis
- [ ] 4.4 Recorrer con dos navegadores a la vez y la API local: crear, sumarse, anotar en los dos, pagar y terminar; e invitar a un hogar y sumarse. Verificar que los dos ven lo mismo
- [ ] 4.5 Medir las columnas y la ventana con la CPU frenada 6 veces. Anotar los números
- [ ] 4.6 Registrar en `docs/DECISIONES.md` por qué se crea con una persona y cómo entra quien llega tarde. Verificar que la entrada nombra este change

## Workflow follow-up

- Commit, push y deploy, solo con el OK de Rodrigo. El deploy lleva API y frontend juntos.
- No prender `ESPECIALES_ACTIVOS` ni cambiar `CUENTAS_ACTIVAS`: esperan el registro ante la AAIP.
- Probar el dictado y compartir en un Android y un iPhone reales.
- Archivar después de `gastos-compartidos` y `dictar-la-lista`.
