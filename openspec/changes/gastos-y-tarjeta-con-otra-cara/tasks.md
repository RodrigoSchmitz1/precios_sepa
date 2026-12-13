# Tasks

## 1. Piezas compartidas

- [ ] 1.1 Crear `useMovimientoReducido` y `useAlVerse` en `frontend/src/contexto/`. Verificar con tests de Vitest que respetan `prefers-reduced-motion` y que la animación se dispara una sola vez por sesión.
- [ ] 1.2 Crear `components/paneles/` con `PanelPrincipal`, `Indicador`, `CifraAnimada`, `AnilloDeProgreso`, `BarraAnimada`, `Esqueleto` y `BloquePlegado`, y la utilidad `panel-oscuro` en `index.css`. Verificar con tests que `CifraAnimada` muestra el valor final en formato es-AR, y que con movimiento reducido no anima.
- [ ] 1.3 Comprobar el contraste AA de los textos sobre `panel-oscuro` (relación de contraste calculada en un test o anotada con los valores) y anotar los tokens en `docs/DECISIONES.md`.

## 2. Mis gastos

- [ ] 2.1 Reemplazar la tarjeta del total por `PanelPrincipal` con los indicadores de la spec (anillo de presupuesto, ahorro, te tienen que devolver, compras). Verificar con tests en `GastosPage.test.tsx` los escenarios "Con presupuesto y reintegros pendientes" y "Sin presupuesto".
- [ ] 2.2 Agregar `tieneDatos` a cada bloque y ordenar los bloques en `GastosPage` con una lista fija, con los vacíos como `BloquePlegado` después de Movimientos. Verificar con un test el escenario "Usuario nuevo con un solo gasto".
- [ ] 2.3 Pasar las barras de la vista Rubros a `BarraAnimada`, con porcentaje y "Otros" desplegable. Verificar con un test que "Otros" despliega los rubros que agrupa y que siguen siendo como máximo 8 barras.
- [ ] 2.4 Recortar los párrafos de cada bloque a una frase y mover las explicaciones a "¿Cómo se calcula?" plegado. Verificar con un test que ningún bloque tiene más de una frase de texto corrido fuera de lo plegado (por ejemplo, contando párrafos `p` visibles por bloque).
- [ ] 2.5 Esqueletos mientras cargan los precios de la zona y los básicos, en lugar de textos de carga. Verificar con un test con la API demorada.
- [ ] 2.6 Animación "Ticket leído" en `TicketGuardado`, que se saltea con un toque y respeta el movimiento reducido. Verificar con un test el escenario de 20 líneas y 15 vinculadas ("15 de 20 productos reconocidos").

## 3. Tarjeta

- [ ] 3.1 Tarjeta dibujada (proporción real, paleta por índice) con el próximo pago como cifra grande, y carrusel con `scroll-snap` y puntos. Verificar con un test el escenario "Dos tarjetas".
- [ ] 3.2 "Lo que viene" como línea de meses con barras proporcionales a los pesos, los dólares aparte y la marca de última cuota. Verificar con tests los escenarios "Tres meses con cuotas" y "Dólares aparte".
- [ ] 3.3 Tarjeta de ejemplo sin tarjetas, con el botón "Cargar mi tarjeta" que abre el formulario. Verificar con tests en `TarjetaPage.test.tsx` "Primera tarjeta" y "Abrir el formulario desde el ejemplo".

## 4. Revisión en el celular

- [ ] 4.1 Recorrer Mis gastos (con el ejemplo y con gastos reales cargados en el navegador) y Tarjeta en Playwright WebKit a 375 y 414 px: sin desborde horizontal (medir elementos), objetivos táctiles de 24 px o más y animaciones que terminan. Guardar las capturas en el scratchpad y mostrarlas a Rodrigo antes del deploy.
- [ ] 4.2 Correr `npm test` y `npm run build` en `frontend/` y anotar el peso del bundle principal antes y después en `docs/DECISIONES.md`. Verificar que el bundle no crece más de 15 KB comprimido.

## Workflow follow-up

- Deploy con OK de Rodrigo, después de que vea las capturas.
- Archivar el change.
