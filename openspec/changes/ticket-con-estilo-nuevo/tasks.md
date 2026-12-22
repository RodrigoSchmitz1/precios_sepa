# Tasks

Antes de empezar: `estilo-nuevo-e-inicio` tiene que estar implementado. Abrir `docs/maquetas/estilo/index.html#ticket` a 375 px y probar los tres casos, con puntos prendidos y apagados. Para ver la pantalla real en desarrollo: `api-puntos` y `frontend-cuentas` de `.claude/launch.json`.

## 1. La pantalla

- [ ] 1.1 Dos zonas fijas con un solo papel para las tres etapas, sin cambiar relojes ni condiciones. Verificar que los tests de etapas, espera, puntos, foco y Escape de `TicketRecienLeido.test.tsx` pasan sin tocarlos
- [ ] 1.2 El papel baja al terminar la lectura y los renglones se funden. Verificar en el panel que no hay salto, que se puede saltear a mitad de camino y que con "Reducir movimiento" no se mueve nada
- [ ] 1.3 Cifra con letra de cartel en lima, barras con sus colores y fondo pleno; quitar `luz-de-ahorro`. Verificar con `contraste.test.ts` los pares nuevos, con 4,5:1 o más
- [ ] 1.4 Filas del papel con los iconos nuevos: puntos, gasto con súper, total y productos reconocidos, y Fitness. Verificar con tests que con los puntos apagados no queda un hueco y que cada enlace lleva a donde llevaba
- [ ] 1.5 "Listo" fijo sobre el papel. Verificar a 360 × 640 que se ve sin desplazarse y que no asoma texto detrás

## 2. Cierre

- [ ] 2.1 Correr `e2e/ticket.spec.ts` con la revisión de accesibilidad. Verificar que pasa; cierra también la tarea 3.8 de `resultado-del-ticket`
- [ ] 2.2 Medir la secuencia con la CPU frenada 6 veces en Chrome. Verificar que no hay cuadros de más de 50 ms; cierra también la tarea 4.4 de `resultado-del-ticket`
- [ ] 2.3 Correr en paralelo `npm test`, `npm run lint` y `npm run build` en `frontend`. Verificar que terminan sin errores
- [ ] 2.4 Comparar con la maqueta a 375 y 414 px, claro y oscuro, en los casos con ahorro, sin zona, sin ahorro y esperando la comparación. Dejarla abierta en el panel y avisarle a Rodrigo
- [ ] 2.5 Agregar a la entrada del resultado del ticket en `docs/DECISIONES.md` qué maqueta manda ahora. Verificar que nombra este change

## Workflow follow-up

- Commit, push y deploy, solo con el OK de Rodrigo. Agregar los archivos por nombre.
- Archivar después de `resultado-del-ticket` y de `estilo-nuevo-e-inicio`.
