# Design

## Context

Lo que ya hay en Mi compra (`frontend/src/pages/ListaPage.tsx`):

- **La lista:** `ProveedorLista` la guarda en `localStorage` (`changuito.lista.v1`) con `ItemLista = {id_producto, nombre, cantidad, categoria?, grupo?}`. Tiene `agregar`, `sumar` (en un repetido gana la cantidad mayor), `reemplazar`, `quitar` y un `deshacer` que hoy usa solo el ejemplo.
- **El total:** `TuLista` cotiza con `POST /mismo-producto/lista`, que trae el total por cadena de la zona, el precio de cada producto en cada cadena y `zona.mas_barato`. También pide las promos cerca. Todo sale del índice en memoria de la API.
- **El pegado:** `PegarLista` manda el texto a `POST /mismo-producto/interpretar`. En `api/mismo_producto.py`:
  - `renglones_pegados` parte por renglones, o por comas si es uno solo;
  - `interpretar_renglon` saca la cantidad, las viñetas y el relleno;
  - `interpretar` busca hasta 3 candidatos y, si el renglón nombra un básico, pone primero el de los básicos.
- **Las sugerencias:** `POST /mismo-producto/sugeridos` trae las marcas más comunes de una categoría, contando sucursales con precio creíble, una por marca primero.
- **El buscador:** `buscar(indice, consulta)` exige todas las palabras como prefijo y resuelve cada palabra con bisect sobre un vocabulario armado una vez por índice. Una búsqueda cuesta microsegundos.

Sobre la voz, se relevó el 05-12-2026 (MDN, caniuse, WebKit Bugzilla, notas de Firtman):

- Chrome en Android tiene `webkitSpeechRecognition`. Usa un servicio de Google por red y no anda sin conexión.
- Safari en iPhone la tiene desde iOS 14.5 y usa el dictado de Apple. Hay reportes de que falla dentro de una app instalada en la pantalla de inicio (WebKit 225298) y de que `continuous` repite resultados.
- Firefox no la tiene, ni en la computadora ni en Android. Edge en el teléfono tampoco.
- No encontramos ninguna fuente que confirme cómo se comporta `es-AR` en particular. Se prueba en un teléfono real.

## Goals / Non-Goals

**Goals:**
- Dictar, anotar y ver el total en tres toques, sin pantallas intermedias.
- Que dictar y escribir terminen en el mismo intérprete y la misma lista.
- Que cambiar un producto sea rápido y no saque a la persona de Mi compra.
- Costo cero: ni APIs pagas ni consultas a BigQuery.

**Non-Goals:**
- Entender frases complejas ("lo de siempre", "la leche que compré la otra vez").
- Ítems genéricos sin producto: el total por súper necesita productos exactos para ser honesto.
- Dictado sin conexión.

## Decisions

### 1. Reconocimiento del navegador, envuelto en un hook

`useDictado()` devuelve `{disponible, estado, parcial, empezar, terminar, error}`.

- **Detección:** `window.SpeechRecognition ?? window.webkitSpeechRecognition`.
- **Configuración:** `lang = "es-AR"`, `interimResults = true`, `continuous = true` y `maxAlternatives = 1`.
- **El texto:** se arma en cada evento recorriendo `event.results` entero, sin ir sumando partes. Eso evita los resultados repetidos de Safari.
- **Cuándo termina:** al tocar el botón (`stop()`), en `onend`, o a los 4 s de silencio sin resultados nuevos. Así no queda escuchando en Android, donde `continuous` no corta solo.
- **Errores:** se pasan a mensajes:
  - `not-allowed` y `service-not-allowed`: permiso o servicio;
  - `no-speech`: no se oyó nada;
  - `network`: hace falta conexión;
  - `audio-capture`: no hay micrófono;
  - `aborted`: no se dice nada.

Si la función no existe, `disponible` es falso y la caja muestra solo el campo.

Se descartaron:
- **Grabar audio y transcribirlo en la API:** necesita un modelo pago o pesado.
- **Whisper en el navegador:** son decenas de MB para bajar en el teléfono.

### 2. La frase hablada se interpreta en la API, en el mismo intérprete

`interpretar(indice, texto, basicos, dictado=False)` suma:

- **Números dichos:** `_NUMEROS = {"un":1, "una":1, "uno":1, "dos":2, … "doce":12}`. Al principio de un ítem pasan a cifra antes de `_CANTIDAD_ADELANTE`. Se aplica en los dos modos porque también ayuda al pegado ("dos leches"). "Una docena de huevos" queda como 1 de "docena huevos", igual que hoy.
- **Envases:** "paquete", "paquetes", "botella", "caja", "bolsa", "lata", "sachet", "frasco", "pack" y "rollo de" se suman a `_RELLENO`. No dicen qué producto es.
- **Separadores, solo en modo dictado:** comas, puntos, `;`, " y ", " e ", "también" y "después". El texto dictado no trae renglones.
- **Corte por el índice, solo en modo dictado:** se avanza palabra por palabra y se agrega la siguiente mientras `buscar` siga encontrando algo con todas las palabras juntas. Se corta cuando la palabra nueva deja vacía la búsqueda y ella sola, o con las siguientes, sí encuentra algo. Un número dicho o un artículo ("un", "dos") también empieza un ítem nuevo. Si una palabra sola no encuentra nada, queda como ítem sin resultado, que se ve como "No encontramos".

Ejemplos:
- "fideos yerba": "fideos" encuentra, "fideos yerba" no y "yerba" sí, así que se corta en dos.
- "papel higiénico" queda junto, porque las dos palabras juntas encuentran.

Por qué en la API y no en el navegador: el corte necesita el vocabulario del índice, que está en memoria en la API y no se manda al teléfono. Es un solo `POST`, igual que hoy.

### 3. Anotar directo con deshacer

`DictarLista` hace esto:

1. Llama a `interpretarLista(texto, {dictado})`.
2. Arma un `ItemLista` por renglón con candidatos, con el primero, la cantidad y `pedido` (lo buscado, con mayúscula inicial).
3. Llama a `sumar(items)`.

Antes de sumar guarda la lista anterior. "Deshacer" la repone con `reemplazar(previa)`. Se usa el mismo aviso de unos segundos que el ejemplo (`AvisoDeshacer`), con un texto propio. Lo que no se encontró queda en la caja como "No encontramos: xzqw", con el texto listo para corregir en el campo.

`sumar` ya respeta el tope de 50 y la cantidad mayor. Hay que extenderlo para que conserve `pedido` del ítem nuevo si el anterior no tenía.

### 4. `ItemLista.pedido`, opcional

Es opcional porque las listas guardadas antes siguen sirviendo. Lo pedido viaja en `localStorage` y no en el link para compartir ni en la URL: es texto de la persona y el link ya lleva solo ids y cantidades.

### 5. Cambiar con una sola cotización

`CambiarProducto` es una hoja inferior, con foco atrapado y Escape para cerrar. Al abrirla:

1. Pide `obtenerSugeridos([categoria], 8)`, en memoria.
2. Pide `cotizarLista(candidatos con cantidad 1, zona.cadenas)` para tener el precio de cada opción en cada cadena de la zona.
3. De ahí sale "desde $X" (`zona.mas_barato[id].precio`) y "en N súper de tu zona" (las cadenas de la zona en `precios`).

"Más comunes" es el orden de `sugeridos`. "Más baratos" ordena por el precio más bajo de la zona; las opciones que no están en la zona van al final.

El buscador de la hoja usa `buscarProductos(q)` y suma esos resultados a la misma cotización.

Elegir llama a un método nuevo del contexto, `cambiarProducto(idViejo, itemNuevo)`. Reemplaza el ítem en su lugar, con la cantidad y el `pedido` del viejo. Si el nuevo ya estaba en la lista, se juntan con la cantidad mayor.

### 6. Dónde va en la página

- **Con la lista vacía:** la caja grande va primera y el armado rápido sigue debajo.
- **Con productos:** va una barra compacta arriba de `TuLista`, con "Dictar más" y el campo de una línea.

Se retira la sección "Pegar una lista de WhatsApp": el campo hace lo mismo.

## Risks / Trade-offs

- **El corte por el índice puede juntar de más:** si existe un producto con todas las palabras ("manteca pan"), quedan juntas. → Se corrige con "Cambiar" o sacando el ítem. Se mide con 30 frases típicas y el resultado va a `docs/DECISIONES.md`.
- **Safari en una app de pantalla de inicio** puede tener la función y fallar con `service-not-allowed`. → Se muestra el aviso y queda el campo.
- **Chrome manda la voz a Google.** → Se dice en Privacidad. Changuito no recibe audio.
- **Anotar directo puede sumar algo mal entendido** sin que se note. → El aviso con Deshacer, lo pedido arriba de cada producto y "Cambiar" en el lugar.
- **El total depende del producto elegido:** marcas distintas cambian el total. → Por defecto va el más común, que es el más comparable. "Cambiar" muestra cuánto sale cada opción en la zona.

## Migration Plan

Solo frontend y API, sin datos nuevos. Las listas guardadas siguen sirviendo porque `pedido` es opcional. Se despliega con el OK de Rodrigo. Si hay que volver atrás, se revierte el commit: la lista guardada no cambia de formato.

## Open Questions

- Decisión 1 (3A o 3B) y decisión 2 (el más común o el más barato): las elige Rodrigo sobre la maqueta.
- Si en un iPhone real `es-AR` entiende peor que `es-ES`, se puede probar `es-419`. Se decide en la prueba.
