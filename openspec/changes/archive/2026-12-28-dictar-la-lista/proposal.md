# Proposal

## Why

Rodrigo lo pidió el 05-12-2026: que la persona le hable a Changuito, quede anotado lo que tiene que comprar y vea cuánto le va a salir en cada súper antes de ir. La gente dice "fideos, leche, yerba", sin marca. Changuito tiene que elegir un producto razonable de cada cosa, dejar cambiarlo ("me pusieron los fideos más baratos") y guardar la lista para después. No tiene que ser perfecto: si entendió mal, se corrige o se saca.

Casi todo ya existe en Mi compra:

- **La lista guardada:** queda en el teléfono (`changuito.lista.v1`) y muestra el total por súper de la zona, con las promos cerca.
- **Pegar una lista de WhatsApp:** convierte texto libre en productos con el buscador en memoria de la API (`POST /mismo-producto/interpretar`), sin IA ni consultas a BigQuery. Cuando el renglón nombra un básico ("yerba", "leches"), prefiere el producto de los básicos (Playadito 1 kg, La Serenísima 1 L), que es el que está en más súper.
- **Las marcas más comunes de cada categoría:** `POST /mismo-producto/sugeridos` también busca en memoria.

Lo que falta:

- **Dictar.** No hay manera de dictar.
- **Frases habladas.** El intérprete espera renglones o comas, y Chrome casi no pone comas al dictar: "dos leches un paquete de fideos yerba y papel higiénico" llega como un solo renglón.
- **Cambiar un producto.** Una vez en la lista, cambiar un producto obliga a sacarlo y buscar otro en Mismo producto.

## What Changes

- **Dictar o escribir lo que falta**, arriba de Mi compra. Una sola caja con un botón de micrófono y un campo de texto. El dictado usa el reconocimiento de voz del navegador (Web Speech API: `SpeechRecognition` o `webkitSpeechRecognition`, en `es-AR`), que es gratis para el sitio. Sin esa función (Firefox, algunos navegadores, permiso negado), la caja queda para escribir y explica cómo usar el micrófono del teclado. Esta caja reemplaza a "Pegar una lista de WhatsApp": pegar en el campo funciona igual.
- **De lo dicho a productos, en el mismo intérprete.** `interpretar` suma un modo dictado:
  - parte la frase en ítems por comas, puntos, "y" o "e";
  - lleva los números dichos a cifras ("dos leches" pasa a 2 leches), en los dos modos;
  - saca envases como "paquete", "botella" o "caja";
  - corta una tira sin separadores donde el buscador deja de encontrar productos con todas las palabras ("fideos yerba" son dos ítems y "papel higiénico" es uno).

  Todo pasa en memoria, sin consultas a BigQuery.
- **Se anota directo** (decisión 1, maqueta 3B). Lo interpretado entra a la lista con un aviso "Anotamos N cosas · Deshacer". Cada ítem muestra lo que dijo la persona ("Fideos") arriba del producto elegido. Lo que no se encontró se dice aparte, sin frenar a lo demás.
- **Producto por defecto: el más común** (decisión 2). Es el de los básicos, o si no el primero del buscador, que ordena por cuántas cadenas lo venden. Así el total se compara en todos los súper de la zona.
- **Cambiar un producto de la lista.** Cada ítem tiene "Cambiar", que abre una hoja con las marcas más comunes de su categoría, con el precio más bajo en los súper de la zona, ordenables por "Más comunes" o "Más baratos", y un buscador para otra marca. El producto nuevo conserva la cantidad y lo que dijo la persona.
- **Privacidad.** Se dice que el dictado lo pasa a texto el navegador (en Chrome, con servidores de Google; en Safari, con los de Apple) y que Changuito recibe solo el texto.

## Capabilities

### New Capabilities

Ninguna: todo vive en Mi compra.

### Modified Capabilities

- `tu-lista`: dictar o escribir lo que falta, anotar directo con deshacer, lo que se pidió en cada ítem, cambiar un producto, y el intérprete con frases habladas. "Pegar una lista escrita" y "Lo pegado se revisa antes de sumarlo" pasan a la caja nueva.
- `privacidad`: qué pasa con la voz al dictar.

## Impact

- **Frontend:**
  - nuevos `components/DictarLista.tsx`, `components/CambiarProducto.tsx`, `contexto/useDictado.ts` y `utils/dictado.ts`;
  - cambian `pages/ListaPage.tsx`, `components/TuLista.tsx`, `components/ProveedorLista.tsx`, `contexto/lista.ts`, `types/index.ts` (`ItemLista.pedido`), `api/client.ts` y `pages/PrivacidadPage.tsx`;
  - se retira `components/PegarLista.tsx`.
- **API:** `mismo_producto.interpretar` suma el modo dictado, los números dichos y los envases. `POST /mismo-producto/interpretar` acepta `dictado: bool`. No hay endpoints nuevos.
- **Costo:** cero. La voz la procesa el navegador. La interpretación, las sugerencias y la cotización usan el índice en memoria. Ningún pedido consulta BigQuery.
- **Fuera de alcance:**
  - IA para interpretar (Gemini u otra API paga);
  - dictar en otras secciones;
  - productos genéricos sin código de barras: cada ítem sigue siendo un producto exacto, para que el total por súper sea honesto.
- **Si Rodrigo elige 3A** (revisar antes de sumar): se mantiene la pantalla de revisión de hoy para lo dictado, y cambian solo el requisito "Se anota directo" y la tarea 4.2.
