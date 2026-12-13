# Tasks

## 1. Base

- [x] 1.1 Sumar `@playwright/test` y `@axe-core/playwright` como dependencias de desarrollo en `frontend/`, instalar WebKit y Chromium, y crear `playwright.config.ts` con los proyectos `iphone` y `android`, `E2E_BASE` y el `webServer` local. Verificar con `npx playwright test --list`, que muestra los dos proyectos.
- [x] 1.2 Crear `e2e/estricto.ts` (consola, respuestas, desborde, controles tocables y axe) con una página de prueba que viola cada regla. Verificar con un spec que cada violación hace fallar y nombra el elemento.
- [x] 1.3 Agregar `TICKETS_FALSOS=1` a la API, con su fixture y la negativa en Cloud Run (`K_SERVICE`). Verificar con tests de pytest los dos escenarios de "Ticket por foto en modo local".

## 2. Recorridos

- [x] 2.1 `e2e/ciclo.spec.ts`: los 8 pasos del ciclo con `test.step` y `revisarPantalla` en cada uno. Verificar que pasa en los dos proyectos contra el servidor local.
- [x] 2.2 `e2e/ticket.spec.ts`: foto de prueba, revisar líneas, guardar y comprobar productos reconocidos. Verificar que pasa en local y que se saltea en el modo producción.
- [x] 2.3 `e2e/hogar.spec.ts`: dos contextos del mismo hogar (lista en vivo, quién pagó, Saldamos). Verificar que pasa en local en menos de 15 s por sincronización.
- [x] 2.4 Modo producción (`npm run e2e:prod`): el ciclo sin pasos de cuenta ni de foto, y un control que falla si hay un POST que guarda datos. Verificar corriéndolo contra producción.

## 3. Primera corrida y procedimiento

- [x] 3.1 Correr la suite completa, anotar cada falla real encontrada en `docs/DECISIONES.md` (pantalla, regla y captura) y armar `e2e/excepciones-axe.ts` solo con fallas viejas, con fecha y motivo. Verificar que la suite queda en verde con las excepciones listadas.
- [x] 3.2 Agregar a `DEPLOY.md` los pasos "suite local antes" y "suite de producción después", y los scripts `e2e` y `e2e:prod` a `package.json`. Verificar que los comandos citados corren.

## Workflow follow-up

- Las fallas reales que aparezcan en 3.1 van a changes de arreglo aparte, priorizadas con Rodrigo.
- Archivar el change.
