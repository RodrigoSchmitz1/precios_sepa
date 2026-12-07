# Tasks

## 1. Intérprete en la API

- [x] 1.1 `mismo_producto.py`: números dichos al principio de un ítem ("un" … "doce") pasan a cifra en los dos modos, y los envases se suman al relleno
- [x] 1.2 Modo dictado: separadores (coma, punto, " y ", " e ", "también", "después"), números dichos y artículos como inicio de ítem, y corte por el índice cuando la palabra nueva deja vacía la búsqueda y ella sola encuentra algo
- [x] 1.3 `POST /mismo-producto/interpretar` acepta `dictado: bool` (por defecto falso)
- [x] 1.4 Tests en `api/test_interpretar_dictado.py` con un índice chico: los escenarios de "Frases habladas", "dos leches" en modo pegado, "una docena de huevos" sin cambios y una palabra sin resultado
- [x] 1.5 Medir 30 frases dictadas típicas contra el índice real (en memoria, sin consultas) y anotar el resultado en `docs/DECISIONES.md`

## 2. La lista

- [x] 2.1 `ItemLista.pedido?: string`; `leerLista` lo acepta si es texto corto y lo descarta si no
- [x] 2.2 Contexto: `cambiarProducto(idViejo, itemNuevo)`, que conserva lugar, cantidad y `pedido` y junta si el nuevo ya estaba; `sumar` conserva `pedido`
- [x] 2.3 Tests en `utils/lista.test.ts` y del proveedor: cambiar, cambiar a uno que ya está, lista vieja sin `pedido`

## 3. Dictado

- [x] 3.1 `contexto/useDictado.ts`: detección, `es-AR`, parciales, texto armado con `event.results` entero, corte por botón, por `onend` o a los 4 s de silencio, y errores pasados a mensajes
- [x] 3.2 Tests de `useDictado` con un `SpeechRecognition` falso: resultados parciales y finales, resultados repetidos de Safari, `not-allowed`, sin la función

## 4. Mi compra

- [x] 4.1 `components/DictarLista.tsx`: caja grande con la lista vacía y barra compacta con productos; micrófono, estado "Escuchando…" con el texto en vivo, campo y "Sumar" (no "Anotar": la barra de abajo del celular ya tiene "Anotar" para tickets); aviso del teclado sin dictado
- [x] 4.2 Anotar directo: `interpretarLista(texto, {dictado})`, `sumar` con `pedido`, aviso "Anotamos N cosas · Deshacer", "No encontramos: …" y aviso de tope
- [x] 4.3 `TuLista`: lo pedido arriba del nombre y "Cambiar" en cada ítem
- [x] 4.4 `components/CambiarProducto.tsx`: hoja con sugeridos de la categoría y una cotización en la zona ("desde $X", "en N súper", "Solo en X"); orden por más comunes o más baratos; buscador; sin categoría, abre con el buscador
- [x] 4.5 `ListaPage`: la caja arriba y se retira "Pegar una lista de WhatsApp" (`PegarLista.tsx` y su test, si lo hay)
- [x] 4.6 Tests de componentes: dictar y anotar, escribir y anotar, deshacer, no encontrado, sin dictado, cambiar a la opción más barata con la misma cantidad

## 5. Privacidad

- [x] 5.1 `PrivacidadPage`: sección de dictado (el navegador pasa la voz a texto, Google en Chrome, Apple en Safari, Changuito recibe solo el texto) y su test

## 6. Verificación

- [x] 6.1 `npx vitest run`, `npx tsc -b` y `npx eslint .` en `frontend/`, y los tests de la API
- [x] 6.2 Probar en WebKit a 414x896 (Playwright): la caja vacía, escribir y anotar, cambiar un producto, el total por súper, recargar y que la lista siga; sin dictado (WebKit de Playwright no lo trae), el aviso del teclado
- [x] 6.3 Commitear en la rama de la sesión, sin push ni deploy
