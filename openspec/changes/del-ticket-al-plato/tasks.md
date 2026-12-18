# Tasks

## 1. API

- [x] 1.1 `POST /nutricion/productos`: hasta 60 `id_producto`, devuelve tabla, tamaño, unidad y nombre desde el índice en memoria. Verificar con tests: un producto con tabla, uno sin tabla, un id desconocido, más de 60 ids da 422, y sin BigQuery.
- [x] 1.2 `api/espacio.py`: `desde` en `(None, "foto", "ticket")` y campo `del_ticket` validado (`gasto` de hasta 64 caracteres, `renglon` de 0 a 200). Verificar con tests: una anotación vieja de foto pasa, una de ticket pasa, un `del_ticket` mal formado se rechaza. Hay trabajo ajeno sin commit en el archivo: editar solo estas líneas.
- [x] 1.3 Sacar la imagen de `POST /nutricion/leer-plato` (422 si llega `imagen`) y de `api/foto_del_plato.py`, `PLATO_FALSO` y sus fixtures de imagen. Verificar con tests: solo texto, preguntas, corregir y topes siguen pasando, y con imagen da 422.

## 2. Lo que compraste (teléfono)

- [x] 2.1 `utils/loQueCompraste.ts`: función pura con gastos, caché, anotaciones, "Ya no tengo" y hoy. Tests: los fideos del martes, un renglón sin vincular, un producto sin tabla, lavandina afuera, 14 días, cantidad 2, "te quedan ¾", el paquete terminado y "Ya no tengo".
- [x] 2.2 Caché `changuito.nutricion-productos.v1` y `api/client.ts` (`nutricionDeProductos`), llenada al guardar el ticket y al abrir "Anotar" si faltan ids. Tests: pide solo los que faltan y renueva con fecha nueva.
- [x] 2.3 Porciones ¼, ½, ¾, entero y gramos, con el costo del ticket (`importe ÷ cantidad × fracción`), `desde: "ticket"` y `del_ticket`. Tests: medio paquete de 500 g da 250 g, un cuarto de 2 paquetes de $ 3.000 da $ 375, y leche en ml.

## 3. Pantallas

- [x] 3.1 Sección "Lo que compraste" arriba en `Anotar.tsx`, con nombre, tamaño, súper, fecha, kcal y proteína del envase, "te queda", "No tenemos su tabla" con carga desde el envase, y "Ya no tengo". Tests de la pantalla con los escenarios de la spec.
- [x] 3.2 Borrar `FotoDelPlato.tsx` y su test, y el botón de foto en `Anotar.tsx`. Dejar "Contar con palabras". Verificar que no queda ninguna referencia a `FotoDelPlato` ni a `leerPlato` con imagen (`grep`) y que los tests pasan.
- [x] 3.3 `AccionesRapidas.tsx`: "Del súper" en lugar de "Foto del plato", visible solo con productos. Abre "Anotar" en la sección. Tests: con y sin tickets.
- [x] 3.4 Al guardar un ticket, "N productos quedaron listos para anotar en Fitness" con botón; nada si N = 0. Tests: el ticket con comida y el de ferretería.
- [x] 3.5 Privacidad y Cómo se calcula: sacar la foto del plato, decir que "Lo que compraste" sale de tus tickets en el teléfono. Verificar a ojo en la página y con `grep "foto del plato"` en los textos.

## 4. Medir y cerrar

- [ ] 4.1 Con 3 tickets reales (DIA, Coto y otro), contar cuántos renglones quedan en "Lo que compraste" sobre el total de comida y anotarlo en `docs/DECISIONES.md`.
- [x] 4.2 Tests de API y frontend, build y `openspec validate del-ticket-al-plato --strict`. Probar a 375 y 414 px, y en WebKit con 414x896.
- [x] 4.3 Commit solo de los archivos de este change, sin pisar el trabajo sin commit de ayudante-fitness.

## Workflow follow-up

- Deploy y archivado de este change solo con el OK de Rodrigo.
- Archivar `foto-del-plato` como reemplazado por este change. Sus tareas 4.1, 4.4 y 5.4 quedan sin hacer a propósito.
