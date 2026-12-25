# Tasks

Antes de empezar: `terminar-la-compra` tiene que estar en `main`, porque cambia la barra. Trabajar en un worktree propio desde `main`. Mirar la maqueta `docs/maquetas/ofertas-estilo/index.html` a 390 px, con tickets y recién llegado, claro y oscuro. La maqueta manda en el aspecto; en los datos y en los textos sin resultados manda la especificación.

## 1. API

- [ ] 1.1 Guardar el código de cada sucursal en `armar_indice`, sin copiarlo en cada promo. Verificar con tests, y que la memoria del índice no crece más de 1 MB
- [ ] 1.2 `POST /promos/sucursales` según `design.md`. Verificar con tests: la más cercana por súper, dos banderas del mismo comercio, producto repetido en "Todos", vencidas, farmacias, mayoristas, cadenas que casi no informan, sucursal inexistente, más de 100 productos y que cada cantidad coincide con lo que se despliega
- [ ] 1.3 Medir con datos reales en Almagro, Mar del Plata y Tandil. Verificar que la primera respuesta pesa menos de 40 KB comprimida, tarda menos de 300 ms y no consulta BigQuery

## 2. La pantalla del celular

- [ ] 2.1 Cabecera: súper, sucursal, cantidad y góndolas. Verificar con tests: un solo súper, ninguno, sin zona, cargando y error con reintento
- [ ] 2.2 Estantes, etiqueta y ficha. Verificar con tests: sin foto, compra múltiple, horario, sin vigencia, sin código y "Avisame"
- [ ] 2.3 "Ver las N" y la barra fija. Verificar en WebKit y Chromium que no hay saltos y que el foco sigue a la góndola elegida
- [ ] 2.4 Sumar y sacar de Mi compra. Verificar con tests dos seguidas, y en el navegador con "Reducir movimiento"
- [ ] 2.5 "Lo que comprás". Verificar con tests con y sin tickets, y que los productos no aparecen en ninguna dirección
- [ ] 2.6 Buscar en el lugar. Verificar con tests: tildes, borrar, sin resultados y respuestas que llegan desordenadas
- [ ] 2.7 El banco de hoy. Verificar con tests: con tarjetas marcadas, sin tope y sin promo
- [ ] 2.8 El mapa para elegir sucursal. Verificar que Leaflet no se pide antes de abrirlo y que la zona no cambia

## 3. Enlaces

- [ ] 3.1 `/promos/super/:cadena`, `/promos/:rubro` y `?mapa=1` abren la pantalla nueva en el celular, y "atrás" vuelve adonde estaba. Verificar con tests, también un súper que no existe
- [ ] 3.2 Conservar la señal `vista_rubro` al elegir una góndola. Verificar con su test que bajar la página no manda ninguna
- [ ] 3.3 La computadora queda igual. Verificar que `vidriera.test.tsx` pasa en ese ancho

## 4. Cierre

- [ ] 4.1 Correr en paralelo los tests de `api`, y `npm test`, `npm run lint` y `npm run build` en `frontend`, y los recorridos `e2e` con uno nuevo de Ofertas. Verificar que terminan sin errores
- [ ] 4.2 Comparar con la maqueta a 360 × 640, 375, 390 y 414 px, claro y oscuro, con axe y en WebKit. Verificar que no hay desplazamiento horizontal y que los botones miden 44 px o más
- [ ] 4.3 Medir bajar, cambiar de súper y abrir el mapa con la CPU frenada 6 veces, comparando con una lista lisa. Anotar los números
- [ ] 4.4 Registrar en `docs/DECISIONES.md` por qué las ofertas son de una sucursal. Verificar que la entrada nombra este change

## Workflow follow-up

- Commit, push y deploy, solo con el OK de Rodrigo. La API y la app van juntas.
- Antes del deploy, probar la fluidez en un Android barato.
- Archivar después de `inicio-con-promos-destacadas`, `abreviaturas-de-sepa` y `terminar-la-compra`. "Las promos de un súper en tarjetas en el celular" queda reemplazada: sacarla en ese momento.
