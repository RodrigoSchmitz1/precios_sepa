# Tasks

Primera versión (historial con niveles e insignias) implementada el 14-12 sin commit y descartada por Rodrigo. Estas tareas la rehacen como "Tu mes".

## 1. Sacar lo de juego

- [x] 1.1 `git mv` de `utils/historial.ts` a `utils/tuMes.ts` (y su test). Borrar `NIVELES`, `INSIGNIAS`, `nivelDe`, `nivelActual`, `insigniasGanadas`, `novedades`, `marcarVisto`, `olvidarVisto` y `components/historial/Celebracion.tsx` con sus tests, y borrar la clave `changuito.historial-visto.v1` al abrir Tu mes. Verificar con `npm test` en verde y `grep -r "INSIGNIAS\|nivelDe\|Celebracion" frontend/src` vacío.
- [x] 1.2 Sacar la racha de Mis gastos (y `rachaDeSemanas` si nadie más la usa). Verificar con `GastosPage.test.tsx` actualizado, sin el texto "semanas seguidas".

## 2. Cálculos de Tu mes

- [x] 2.1 `loQueTeQueda` sobre `avancePresupuesto` y `hoyEnArgentina`, con el ritmo desde el día 7. Verificar con tests "Mitad de mes" ($ 140.000, $ 8.235 por día y $ 137.333 arriba), "Sin presupuesto" y "Presupuesto pasado".
- [x] 2.2 Campo opcional `vence` en las tarjetas (`tarjetas.ts`, formulario y validación). Verificar con tests de `tarjetas` y `TarjetaPage.test.tsx`, y que las cuotas siguen saliendo del cierre.
- [x] 2.3 `agendaDeLaPlata(hoy)` con eventos de promos (entidades de Mis tarjetas, `dias` y tope restante), cierres, vencimientos, reintegros y fijos para 7 días. Verificar con tests "Semana con eventos" y "Sin tarjetas ni fijos", más un caso de fin de mes que cruza al mes siguiente.
- [x] 2.4 `mesCompleto` (días con compras, semana habitual con 4 de las últimas 8 semanas, pregunta por la semana anterior y `changuito.semanas-completas.v1`). Verificar con tests "Semana con una compra menos", "Poco historial" y "No, está completa".
- [x] 2.5 `ahorroAcumulado` (desde el primer gasto real, devuelto y pendiente). Verificar con el test "Ahorro con reintegros pendientes".
- [x] 2.6 `frasesDelMes` con las dos reglas y sus umbrales en constantes. Verificar con tests "Almacén arriba", "Mes sin frases" y uno de "pagaste de más" con menos de $ 5.000, que no aparece.

## 3. Pantalla y navegación

- [x] 3.1 Convertir `HistorialPage` en `TuMesPage` (`/mes`, diferida, con `/historial` redirigido): `PanelPrincipal` con lo que te queda y el distintivo de fundador, el gráfico de gasto acumulado contra el presupuesto, la agenda, el calendario, el ahorro y las frases, cada bloque con `BloquePlegado` si no tiene datos. Verificar con `TuMesPage.test.tsx` con un mes de datos completo y con "Solo el ejemplo".
- [x] 3.2 Compartir el ahorro como imagen, reutilizando el canvas. Verificar con un test que el texto de la imagen no incluye gastos, productos ni súper.
- [x] 3.3 "Tu mes" primero en `MenuMas.tsx`, sin nivel, y "Ver tu mes" en el panel de Mis gastos. Verificar con tests del menú y de `GastosPage` "Desde Mis gastos", y con el build, que el chunk no está en el bundle principal.
- [x] 3.4 Ajustar el texto de `CartelSocios` a la spec (prioridad por meses con el mes completo, sin niveles ni puntos) y la línea de `PrivacidadPage`. Verificar con sus tests.

## 4. Revisión y entrega

- [x] 4.1 Recorrer Tu mes en Playwright WebKit a 375 y 414 px con un mes completo de datos cargados en el navegador y con el historial vacío: sin desborde y con objetivos táctiles de 24 px o más. Guardar capturas en el scratchpad para Rodrigo.
- [x] 4.2 Correr `npm test`, `npm run build` y la suite e2e local. Listar con `git status` los archivos de este change, separados de los de `mismo-producto-rapido-en-frio`, para que Rodrigo decida el commit. Verificar que la lista no incluye archivos de `api/` ajenos a este change.

## Workflow follow-up

- Commit (solo los archivos de este change) y deploy con OK de Rodrigo.
- Decidir la fecha de cierre de fundadores antes del lanzamiento público.
- Archivar el change.
