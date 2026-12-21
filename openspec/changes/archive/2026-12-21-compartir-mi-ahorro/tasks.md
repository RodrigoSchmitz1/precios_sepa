# Tasks

## 1. La cifra y la regla

- [x] 1.1 Agregar `ahorroDeUnMes(gastos, mes)` y `AHORRO_MINIMO_PARA_COMPARTIR` en `frontend/src/utils/tuMes.ts` y verificar con tests que ignora los gastos de ejemplo, otros meses y reintegros "no recibido", y que da lo mismo que Tu mes para ese mes
- [x] 1.2 Agregar `ofertaDeCierre(gastos, hoy, descartados)` en `utils/tuMes.ts`: devuelve el mes anterior y su total solo del día 1 al 5, si el total llega al mínimo y no fue descartado; verificar con tests de los días 1, 5 y 6, mes sin gastos y mes descartado
- [x] 1.3 Guardar lo descartado en el teléfono (`utils/ofertasDescartadas.ts`) con tope de 12 por tipo, tolerando que `localStorage` falle; verificar con un test que sobrevive a una recarga y que un error de almacenamiento no rompe

## 2. La imagen del mes

- [x] 2.1 Dar a `textoDeImagen` y `compartirAhorro` en `utils/ahorroImagen.ts` el modo `mes` ("Ahorré", cifra, "en <mes> <año>") sin tocar el modo acumulado; verificar con un test que fija la lista exacta de líneas de ambos modos
- [x] 2.2 Agregar un test de privacidad: con gastos de varias cadenas, bancos y zona, ninguna línea de la imagen ni el texto de compartir los nombra, y el nombre del archivo es fijo
- [x] 2.3 Verificar el dibujo en un navegador real (Playwright WebKit 414x896): la cifra más larga ($ 1.234.567) cabe y el PNG se descarga donde no hay `navigator.share`

## 3. Los dos momentos

- [x] 3.1 Mostrar en `TicketRecienLeido.tsx` la línea "Compartir mi ahorro del mes" con "Ahora no" cuando `ahorroDelTicket(gasto).total` llega al mínimo, con el total del mes que incluye ese ticket; verificar con tests de componente: sobre el mínimo, bajo el mínimo, "Ahora no" y cancelar el menú sin error
- [x] 3.2 Mostrar en `TuMesPage.tsx` la línea de cierre con "Compartir" y "Ahora no" según `ofertaDeCierre`; verificar con tests de página para los días 2 y 9 y con la oferta descartada
- [x] 3.3 Subir "Compartir" a la altura de la cifra del acumulado en `TuMesPage.tsx` y verificar que a 375 px no hay desplazamiento horizontal y el botón mide al menos 44 px de alto

## 4. Cierre

- [x] 4.1 Recorrido en el navegador con tickets falsos locales: guardar un ticket que supere el mínimo, ver la oferta, compartir y descartar; simular el día 2 del mes siguiente y ver la línea de cierre
- [x] 4.2 Confirmar que el cambio no agrega consultas a BigQuery ni pedidos nuevos a la API (revisar la red del navegador) y anotarlo en `docs/DECISIONES.md` junto con el mínimo elegido y lo que no lleva la imagen
- [x] 4.3 Correr `npm test`, `npm run lint` y `npm run build` en `frontend` y verificar que pasan

## Workflow follow-up

- Archivar el change después de revisar el recorrido en el teléfono.
- Mirar en unas semanas si $ 5.000 es un buen mínimo.
