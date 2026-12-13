# Design

## Context

- Tests actuales: Vitest en `frontend/` y pytest en `api/`. No hay e2e en el repo; las pruebas en iPhone se hacen a mano con Playwright WebKit (referencia "Probar en iPhone": medir elementos, no `scrollWidth`).
- `.claude/launch.json` tiene `api-cuentas` (puerto 8010) y `frontend-cuentas` (`--mode cuentas`, puerto 5190, con `frontend/.env.cuentas.local`). Las cuentas tienen un proveedor de prueba para local, y producción rechaza sus tokens.
- La lectura de tickets llama a Gemini (`_cliente_gemini_tickets`). En pruebas no tiene que costar ni depender de la red.

## Goals / Non-Goals

**Goals:**
- Un comando que diga "anda" o "no anda" para el ciclo completo, en dos dispositivos.
- Fallar ante problemas que un usuario notaría aunque la lógica esté bien (consola, desborde, toques chicos, accesibilidad).

**Non-Goals:**
- Correr en CI de GitHub: el modo local necesita credenciales de lectura de los marts. Queda para después.
- Pruebas visuales por píxel: son frágiles con datos que cambian todos los días.

## Decisions

1. **`@playwright/test` con dos proyectos** (`iphone`: WebKit 414 × 896 con `isMobile` y `hasTouch`; `android`: Chromium 375 × 812) y dos configuraciones por variable `E2E_BASE` (local o producción). `webServer` levanta `api-cuentas` y `frontend-cuentas` en local.
2. **Ayudantes estrictos en `e2e/estricto.ts`:** escuchan `console` (error) y `response` (≥ 400 no esperadas por el paso), y exponen `revisarPantalla(page, nombre)`, que mide el `getBoundingClientRect` de cada elemento visible contra el ancho, mide los controles tocables y corre axe con impacto `serious` o `critical`. Cada paso del recorrido la llama.
3. **Lectura de tickets falsa con `TICKETS_FALSOS=1`:** devuelve `tests/fixtures/ticket_leido.json` sin llamar a Gemini. Si existe `K_SERVICE` (Cloud Run), la API la ignora y registra un error. Así no se puede prender en producción ni por accidente.
4. **Datos estables:** el recorrido elige productos con el buscador de mismo producto y verifica relaciones ("el total de Mis gastos = lo anotado", "la barra de enero existe"), no precios fijos, porque SEPA cambia todos los días. La zona fija es Palermo (CABA), con muchas cadenas.
5. **Dos teléfonos = dos `browser.newContext()`** con tokens de prueba de dos usuarios del mismo hogar creados por la API de prueba al empezar. Se reinicia la API entre corridas, como ya se hace a mano.
6. **Promos bancarias del recorrido:** el paso "con qué pagar" usa una tarjeta cargada en "Mis tarjetas" que tenga promo vigente según el archivo del día. Si no hay ninguna vigente (fin de mes), el paso se marca "omitido con motivo" y no "pasado".

## Risks / Trade-offs

- [Pruebas frágiles por datos del día] → Verificar relaciones y no valores, y usar `test.step` con mensajes claros.
- [Axe marca problemas viejos en pantallas que no toca este change] → La primera corrida arma una lista de excepciones con fecha y motivo en `e2e/excepciones-axe.ts`, que se van bajando. Ninguna excepción nueva sin motivo.
- [Tiempo de corrida] → Objetivo: menos de 5 minutos los dos proyectos en local. Si pasa, los dos teléfonos van en un archivo aparte que se puede correr solo.

## Migration Plan

Solo herramientas de desarrollo y una variable que producción ignora. Para volver atrás: borrar `e2e/` y las dependencias.
