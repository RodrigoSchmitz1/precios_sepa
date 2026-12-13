# Tasks

## 1. Cálculo del historial

- [ ] 1.1 Crear `frontend/src/utils/historial.ts` con semanas con compras, racha (reutilizando la función de semana de `resumenGastos.ts`), tickets por foto, productos reconocidos (`vinculo` distinto de `ninguno`) y ahorro, sin contar los gastos de ejemplo. Verificar con tests en `historial.test.ts` los escenarios "Usuario con seis semanas" y "Solo el ejemplo".
- [ ] 1.2 Agregar `NIVELES` y la función de nivel y progreso. Verificar con tests "Diez tickets en una semana" y el paso de 11 a 12 semanas.
- [ ] 1.3 Agregar `INSIGNIAS` con sus predicados (primer gasto, primer ticket por foto, 4 y 12 semanas seguidas, primer reintegro "Ya me llegó", un mes dentro del presupuesto, hogar compartido, 100 productos reconocidos) y la fecha en que se ganó cada una. Verificar con un test por insignia, con datos mínimos.
- [ ] 1.4 Agregar `FECHA_CIERRE_FUNDADORES`, el registro `changuito.fundador.v1` y su paso por el espacio sincronizado (gana el más viejo). Verificar con tests en `historial.test.ts` y `sincronizar.test.ts` "Alta antes del cierre" y "Cambio de teléfono con cuenta".

## 2. Pantalla y cartel

- [ ] 2.1 Crear `HistorialPage.tsx` en `/historial`, cargada de forma diferida, con `PanelPrincipal` (nivel y barra de progreso), los indicadores del historial y la grilla de insignias (las ganadas con fecha, las apagadas con su acción). Verificar con un test de página con datos de ejemplo de 6 semanas.
- [ ] 2.2 Cartel "Socios fundadores: tu historial cuenta desde hoy" en Mis gastos, debajo del panel del mes, con "Más info" y el enlace a Tu historial. Verificar con un test que el texto no menciona puntos, montos ni fechas de premios, y que "Más info" dice que no se canjea y que nada se comparte sin permiso.
- [ ] 2.3 Celebración única de nivel o insignia nueva, que respeta el movimiento reducido. Verificar con un test que se muestra una sola vez.
- [ ] 2.4 Entrada "Tu historial · <nivel>" primera en `MenuMas.tsx`. Verificar con un test del menú, y con el build, que el chunk de la página no está en el bundle principal.
- [ ] 2.5 Compartir una insignia como imagen sin montos. Verificar con un test que el texto de la imagen no tiene "$" y con una prueba manual en Chrome de Android o en el simulador de Playwright.
- [ ] 2.6 Actualizar `PrivacidadPage` con una línea sobre el historial (se calcula en el teléfono y no se comparte). Verificar con `PrivacidadPage.test.tsx`.

## 3. Revisión en el celular

- [ ] 3.1 Recorrer Tu historial y el cartel en Playwright WebKit a 375 y 414 px, con historial vacío y con 6 semanas: sin desborde y con objetivos táctiles de 24 px o más. Guardar capturas en el scratchpad para Rodrigo.

## Workflow follow-up

- Deploy con OK de Rodrigo después de `gastos-y-tarjeta-con-otra-cara`.
- Decidir la fecha de cierre de fundadores antes del lanzamiento público.
- Archivar el change.
