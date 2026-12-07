# Tasks

## 1. Datos de las promos

- [x] 1.1 `PromoBancaria.acreditacion_dias` opcional en `types/index.ts`; validación en `api/promos_bancarias.py` (enteros 0-120, min ≤ max) con tests en `api/test_promos_bancarias.py`
- [x] 1.2 `PLAZO_REINTEGRO_GENERICO` en `utils/promosBancarias.ts` y `plazoDeReintegro(promo)`; `TuLista.tsx` deja de escribir "10 a 30 días" a mano (test del texto con y sin plazo)
- [x] 1.3 `docs/promos-bancarias.md`: cómo cargar el plazo desde las bases y el límite de los topes compartidos entre promos

## 2. Uso del tope (funciones puras)

- [x] 2.1 `utils/topes.ts`: `periodoDe` (día, semana lunes-domingo con `Date.UTC`, mes) con tests de bordes (domingo/lunes, cambio de mes y de año)
- [x] 2.2 Emparejar gastos viejos sin `promo_id` (una sola promo candidata o ninguna) con tests
- [x] 2.3 `usoDelTope` y `topeRestante`: solo gastos de la persona en un hogar, todos sin hogar; tests con los escenarios de la spec (tope semanal usado en parte, agotado, pareja que no resta)
- [x] 2.4 `pagoConPromo` con `topeRestante` opcional y el estado `"tope-usado"`; `opcionesDeCadena` lo ignora como mejor opción (tests; los tests actuales siguen pasando sin el parámetro)

## 3. Guardar gastos con el tope usado

- [x] 3.1 `Gasto["pago"]` con `promo_id`, `tope`, `tope_periodo`, `acredita_desde`, `acredita_hasta`, `recibido` opcionales; `pagoDelGasto` los completa y aplica el tope restante (test del escenario "Segunda compra de la semana")
- [x] 3.2 `reasignarTope(gastos, cambiado)`: recalcula en orden los gastos del mismo período, persona y promo con el porcentaje guardado (tests: borrar el del lunes, editar el total)
- [x] 3.3 `GastosPage` aplica `reasignarTope` al guardar, editar y borrar, y con cuenta marca pendientes los gastos cambiados (test de página sin hogar; el reparto por persona del hogar se prueba en `reasignarTopes` y `topeRestante`)

## 4. Pantallas

- [x] 4.1 Mi compra, portada y "Otras opciones hoy" pasan el tope restante; textos "te quedan $ X de tope esta semana" y "tope de esta semana usado" (tests)
- [x] 4.2 Promos de hoy: "Te quedan $ X de $ Y este mes" con la aclaración de que sale de los gastos anotados (test)
- [x] 4.3 Tarjeta "Te tienen que devolver" en Mis gastos: total pendiente, filas pendiente/vencido/recibido/no llegó, marcar con el camino de edición y enlace a la fuente (tests con el escenario del 07-12)
- [x] 4.4 Revisar a 375 px y 414 px sin desplazamiento horizontal, formato es-AR

## 5. Cierre

- [x] 5.1 `docs/DECISIONES.md`: tope por titular, semana de lunes a domingo, el gasto guarda la foto de la promo
- [x] 5.2 `npm test`, `npm run lint`, `npm run build` y tests de la API en verde
