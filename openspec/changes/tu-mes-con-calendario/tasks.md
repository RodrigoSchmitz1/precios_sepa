# Tasks

Antes de empezar: `terminar-la-compra` tiene que estar en `main`, porque cambia la barra. Trabajar en un worktree propio desde `main`. Mirar la maqueta `docs/maquetas/mes-estilo/index.html` a 390 px en sus cuatro casos, claro y oscuro. La maqueta manda en el aspecto; en los datos, los textos y lo que no dibuja mandan las especificaciones y `design.md`.

## 1. Cálculos

- [ ] 1.1 Ahorro de un mes con sus partes y lo pendiente. Verificar con tests: sin ejemplos, reintegro no recibido, partes en cero y que la suma de las partes es el total
- [ ] 1.2 `mesCompleto` con el monto y las compras de cada día. Verificar con tests: dos compras el mismo día, febrero, un mes que empieza en domingo y gastos que no son del súper
- [ ] 1.3 Agrupar la agenda en renglones. Verificar con tests: promo de días seguidos y salteados, tope distinto entre días, reintegro vencido y cambio de año
- [ ] 1.4 Juntar las comparaciones sin repetir productos. Verificar con tests: grupo y rubro con los mismos productos, solo rubro, sin zona y tope de 3

## 2. Tu mes

- [ ] 2.1 El ahorro, sus partes y mes o acumulado. Verificar con tests: un solo mes de uso, mes en cero con acumulado, año anterior, pendiente y ahorro menor al mínimo
- [ ] 2.2 La imagen con el dibujo nuevo y los textos de hoy. Verificar con el test que compara el total con la pantalla, y mirando la imagen con $ 1.234.567
- [ ] 2.3 El presupuesto y su hoja. Verificar con tests: ponerlo, cambiarlo, sacarlo, pasado, antes del día 7 y sin espacio para guardar
- [ ] 2.4 El calendario y el detalle del día. Verificar con tests y con teclado: hoy con compra y promo, día vacío, día futuro y volver
- [ ] 2.5 "Lo que viene", la pregunta de la semana y la invitación. Verificar con tests: 7 renglones, sin nada, error al traer las promos y "No falta"
- [ ] 2.6 Las dos comparaciones, "Cómo se calcula" y el distintivo al pie. Verificar con tests
- [ ] 2.7 Sin gastos y con gastos sin ahorro. Verificar con tests, también con el mes de ejemplo y con las fotos apagadas
- [ ] 2.8 Conservar la oferta del cierre del día 1 al 5, con el estilo nuevo. Verificar que sus tests pasan
- [ ] 2.9 `/gastos?fecha=` abre la hoja con esa fecha. Verificar con tests: válida, inválida, futura, con fotos prendidas y que "atrás" vuelve a Tu mes

## 3. El menú "Más"

- [ ] 3.1 La hoja con bloques, renglones y pie. Verificar con tests: con todo, recién llegado, sin hogar, cuentas apagadas y datos anónimos inactivos
- [ ] 3.2 Que cada bloque diga lo mismo que su pantalla. Verificar con un test que compara el ahorro y el monto de la tarjeta en los dos lugares
- [ ] 3.3 Cerrar con atrás, Escape, la cruz y afuera, y devolver el foco. Verificar en WebKit y Chromium
- [ ] 3.4 En la computadora, el mismo contenido en el panel de hoy. Verificar a 1280 px que no se corta

## 4. Cierre

- [ ] 4.1 Correr en paralelo `npm test`, `npm run lint` y `npm run build` en `frontend`, y los recorridos `e2e`. Verificar que terminan sin errores
- [ ] 4.2 Comparar con la maqueta a 360 × 640, 375, 390 y 414 px, claro y oscuro, con axe, WebKit y "Reducir movimiento". Verificar que no hay desplazamiento horizontal, que los botones miden 44 px o más y que no quedan emojis
- [ ] 4.3 Verificar que la portada no descarga el código de Tu mes y cuánto creció, y medir abrir el menú y bajar Tu mes con la CPU frenada 6 veces. Anotar los números
- [ ] 4.4 Registrar en `docs/DECISIONES.md` por qué el ahorro va primero y se fue el gráfico acumulado. Verificar que la entrada nombra este change

## Workflow follow-up

- Commit, push y deploy, solo con el OK de Rodrigo. Es un deploy solo de frontend.
- Antes del deploy, probar en un teléfono real compartir la imagen y la fluidez.
- Archivar después de `mi-compra-con-buscar` y `terminar-la-compra`, que cambian los mismos requisitos del menú.
