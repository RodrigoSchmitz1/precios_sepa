# Tasks

## 1. Maqueta

- [x] 1.1 Buscar en 21st.dev piezas para la cifra, las barras y la entrada por partes, y armar `docs/maquetas/resultado-del-ticket.html` a 375 px con cuatro casos: con comparación, sin zona, sin ahorro y con puntos. Verificar que abre en el panel sin errores de consola
- [x] 1.2 Mostrarle la maqueta a Rodrigo y anotar en `design.md` lo que apruebe o cambie. No seguir con el grupo 3 sin su OK

## 2. Los puntos llegan a la página

- [x] 2.1 `CargarTicket` avisa `{ idGasto, texto, suma }` en lugar de guardar el texto, y `GastosPage` lo muestra en el renglón de siempre. Verificar que los tests de puntos de `GastosPage.test.tsx` pasan con los mismos mensajes
- [x] 2.2 Decidir en `GastosPage` el único lugar del mensaje según el gasto abierto en el resultado. Verificar con tests: suma, no suma, apagados, cierre antes de la respuesta y dos tickets seguidos

## 3. La pantalla del resultado

- [x] 3.1 Función pura que arma las filas del gráfico (dos o tres cadenas, largo desde cero). Verificar con tests los casos de Carrefour en el medio, ticket en la más barata, ticket en la más cara y sin comparación
- [x] 3.2 Convertir `TicketRecienLeido` en una capa a pantalla completa (portal, `z-[1300]`, `role="dialog"`, foco, Escape, fondo quieto, "Listo" fijo abajo). Verificar con tests que cierra con "Listo" y con Escape, y que devuelve el foco
- [x] 3.3 Etapas `leyendo → esperando → resultado`, con la lectura en 2 s como máximo y la espera en 3 s. Verificar con relojes falsos: 60 líneas, saltear, comparación a tiempo, comparación tardía sin segundo brillo ni segunda vibración, y "Reducir movimiento"
- [x] 3.4 Parte del ahorro: cifra, frase de la más barata, barras y desglose a un toque con "¿Cómo se calcula?". Verificar con tests los escenarios de la spec, incluido "sin ahorro" sin "Ahorraste $ 0"
- [x] 3.5 Parte de los puntos y parte de gastos y comidas, con el enlace que cierra y lleva al movimiento. Verificar con tests que, con los puntos apagados, no aparece la palabra "puntos"
- [x] 3.6 Botón para elegir la zona desde el resultado. Verificar con un test que dispara el evento y no cierra la pantalla, y en el panel que el selector queda arriba y que al elegir se completa la comparación
- [x] 3.7 Sacar la oferta de compartir, `ticketDescartado` y `descartarTicket`, y conservar lo de los meses. Verificar que los tests de Tu mes pasan y que no quedan usos con una búsqueda
- [x] 3.8 Actualizar `e2e/ticket.spec.ts` (el `dialog`, cerrar antes de ir a Tu mes). Verificar que pasa en local, con la revisión de accesibilidad incluida (22-12: 6/6 en la nube con datos de ejemplo en lugar de los marts y el perfil iphone en Chromium; no probado en WebKit)

## 4. Integración

- [x] 4.1 Registrar la decisión en `docs/DECISIONES.md` (pantalla completa, 2 s, sin compartir, puntos sin contar). Verificar que la entrada nombra este change
- [x] 4.2 Correr `npm test`, `npm run lint` y `npm run build` en `frontend`, en paralelo. Verificar que los tres terminan sin errores
- [x] 4.3 Revisar en el panel a 375 y 414 px, en modo claro y oscuro, y con "Reducir movimiento": sin desplazamiento horizontal y con "Listo" visible sin desplazarse. Guardar las capturas para Rodrigo
- [ ] 4.4 Medir la animación con la CPU frenada 6 veces en Chrome. Verificar que no hay cuadros de más de 50 ms, o simplificar el efecto que los cause

## Workflow follow-up

- Commit, push y deploy, solo con el OK de Rodrigo.
- Probarlo en un teléfono Android de gama baja cuando haya uno.
- Archivar después de `puntos-changuito` o sin depender de él: este change no modifica su spec.
