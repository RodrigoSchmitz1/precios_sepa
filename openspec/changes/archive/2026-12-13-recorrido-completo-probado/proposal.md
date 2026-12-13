# Proposal

## Why

Antes de pasarle Changuito a amigos y familia, el ciclo de compra entero tiene que andar de punta a punta en un iPhone y en un Android: zona, lista, comparación, con qué pagar, gasto, ticket, reintegro, presupuesto y tarjeta. Hoy cada pieza tiene tests de Vitest, pero nadie recorre el ciclo junto en un navegador real. Las pruebas en el iPhone se hacen a mano con Playwright, cada vez distinto. Varias cosas quedaron "falta probar entre dos teléfonos": la lista en vivo, el hogar compartido y "Te quedan" con tarjetas reales. Rodrigo pidió ser ambiciosos y exigentes con el funcionamiento.

## What Changes

- Una suite de recorridos con Playwright en `frontend/e2e/`, en WebKit 414 × 896 (iPhone) y en Chromium 375 × 812 (Android), que cubre el ciclo de compra completo como lo haría una persona.
- Dos modos:
  - **Local completo:** API local con cuentas de prueba y lectura de tickets falsa. Simula dos teléfonos del mismo hogar para la lista en vivo y los gastos compartidos.
  - **Contra producción:** solo lectura y datos en el teléfono. Sin cuentas, sin fotos y sin escribir nada en el servidor.
- Reglas estrictas en cada pantalla del recorrido. La prueba falla si hay:
  - errores en la consola;
  - respuestas 4xx o 5xx no esperadas;
  - desplazamiento horizontal;
  - botones de menos de 24 px;
  - violaciones de accesibilidad graves (axe).
- Un comando único y el paso obligatorio en `DEPLOY.md`: correr la suite local antes de desplegar y la de producción después.

## Capabilities

### New Capabilities
- `recorrido-del-usuario-probado`: qué recorridos se prueban, en qué dispositivos, qué cuenta como falla y cuándo se corren.

### Modified Capabilities
(ninguna: no cambia el comportamiento de la app)

## Impact

- Dependencias de desarrollo en `frontend/`: `@playwright/test` y `@axe-core/playwright`.
- `frontend/e2e/*.spec.ts`, `frontend/playwright.config.ts` y un `npm run e2e` / `npm run e2e:prod`.
- API local: un modo de lectura de tickets falsa para pruebas (`TICKETS_FALSOS=1`, nunca en producción) que devuelve una lectura fija.
- `.claude/launch.json`: ya tiene `api-cuentas` y `frontend-cuentas`; la suite los reutiliza.
- `DEPLOY.md` y `docs/DECISIONES.md`.
- Sin BigQuery adicional: el modo local usa la API local, que lee los marts con la Storage Read API, y el de producción solo hace las lecturas de cualquier visitante.
