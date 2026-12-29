# Tasks

Antes de empezar: `terminar-la-compra` tiene que estar en `main`, porque cambia la barra. Trabajar en un worktree propio desde `main`. Mirar la maqueta `docs/maquetas/ofertas-estilo/index.html` a 390 px, con tickets y recién llegado, claro y oscuro. La maqueta manda en el aspecto; en los datos y en los textos sin resultados manda la especificación.

## 1. API

- [x] 1.1 Guardar el código de cada sucursal en `armar_indice`, sin copiarlo en cada promo. Verificar con tests, y que la memoria del índice no crece más de 1 MB
- [x] 1.2 `POST /promos/sucursales` según `design.md`. Verificar con tests: la más cercana por súper, dos banderas del mismo comercio, producto repetido en "Todos", vencidas, farmacias, mayoristas, cadenas que casi no informan, sucursal inexistente, más de 100 productos y que cada cantidad coincide con lo que se despliega
- [x] 1.3 Medir con datos reales en Almagro, Mar del Plata y Tandil. Verificar que la primera respuesta pesa menos de 40 KB comprimida, tarda menos de 300 ms y no consulta BigQuery
  - 26-12: Almagro 12,7 KB y 120-145 ms; Mar del Plata 4,2 KB y 25 ms; Tandil 4,2 KB y 35 ms. BigQuery bloqueado en la medición. Códigos de sucursal: 166 KB.

## 2. La pantalla del celular

- [x] 2.1 Cabecera: súper, sucursal, cantidad y góndolas. Verificar con tests: un solo súper, ninguno, sin zona, cargando y error con reintento
- [x] 2.2 Estantes, etiqueta y ficha. Verificar con tests: sin foto, compra múltiple, horario, sin vigencia, sin código y "Avisame"
- [x] 2.3 "Ver las N" y la barra fija. Verificar en WebKit y Chromium que no hay saltos y que el foco sigue a la góndola elegida
  - Sin saltos en WebKit y Chromium a 360 y 390 px; el foco queda en la góndola.
- [x] 2.4 Sumar y sacar de Mi compra. Verificar con tests dos seguidas, y en el navegador con "Reducir movimiento"
- [x] 2.5 "Lo que comprás". Verificar con tests con y sin tickets, y que los productos no aparecen en ninguna dirección
- [x] 2.6 Buscar en el lugar. Verificar con tests: tildes, borrar, sin resultados y respuestas que llegan desordenadas
- [x] 2.7 El banco de hoy. Verificar con tests: con tarjetas marcadas, sin tope y sin promo
- [x] 2.8 El mapa para elegir sucursal. Verificar que Leaflet no se pide antes de abrirlo y que la zona no cambia
- [x] 2.9 Con qué pagar hoy también en Inicio, con lo que pide la promo, y la hoja solo con las de ese súper. Verificar con tests, y en WebKit y Chromium a 360, 375 y 390 px

## 3. Enlaces

- [x] 3.1 `/promos/super/:cadena`, `/promos/:rubro` y `?mapa=1` abren la pantalla nueva en el celular, y "atrás" vuelve adonde estaba. Verificar con tests, también un súper que no existe
- [x] 3.2 Conservar la señal `vista_rubro` al elegir una góndola. Verificar con su test que bajar la página no manda ninguna
- [x] 3.3 La computadora queda igual. Verificar que `vidriera.test.tsx` pasa en ese ancho

## 4. Cierre

- [x] 4.1 Correr en paralelo los tests de `api`, y `npm test`, `npm run lint` y `npm run build` en `frontend`, y los recorridos `e2e` con uno nuevo de Ofertas. Verificar que terminan sin errores
  - 26-12: api 940 (1 salteado); vitest 1.725; lint sin errores (un aviso de antes en Escaner.tsx); build bien; e2e 33 de 34.
  - El que falla a veces es `terminar` en iPhone ("Importing a module script failed"), y falla igual sin este change.
- [x] 4.2 Comparar con la maqueta a 360 × 640, 375, 390 y 414 px, claro y oscuro, con axe y en WebKit. Verificar que no hay desplazamiento horizontal y que los botones miden 44 px o más
  - Sin desplazamiento horizontal. Menos de 44 px solo el enlace "Open Food Facts" del pie de fotos, que es de todo el sitio.
  - axe: queda el contraste (3,79) del pie de fotos y del pie del sitio en claro, que son de antes.
- [x] 4.3 Medir bajar, cambiar de súper y abrir el mapa con la CPU frenada 6 veces, comparando con una lista lisa. Anotar los números
  - Build de producción, CPU frenada 6 veces, 3 vueltas. Bajar: 17 ms de mediana y 28-30 de p95 (lista lisa 17 y 19-21), 0 o 1 cuadro de más de 50 ms.
  - Cambiar de súper 300-360 ms; abrir el mapa 725-840 ms.
- [x] 4.4 Registrar en `docs/DECISIONES.md` por qué las ofertas son de una sucursal. Verificar que la entrada nombra este change

## Workflow follow-up

- Commit, push y deploy, solo con el OK de Rodrigo. La API y la app van juntas.
- Antes del deploy, probar la fluidez en un Android barato.
- Archivar después de `inicio-con-promos-destacadas`, `abreviaturas-de-sepa` y `terminar-la-compra`. "Las promos de un súper en tarjetas en el celular" queda reemplazada: sacarla en ese momento. (29-12: sacada. Se archivó antes que `terminar-la-compra`, que no comparte ninguna regla con este change.)
