# Design

## Context

- Los gastos se guardan en el teléfono (`changuito.gastos.v1`). Cada renglón (`LineaGasto`) tiene `id_producto` cuando se vinculó a SEPA (`vinculo` "codigo" o "candidato"), además de la cantidad y el importe.
- La tabla nutricional y el tamaño del envase de un producto ya están en memoria en la API. `nutricion.del_producto` usa `DATOS["tablas"]` y `_tamano(producto)` sobre el índice de Mismo producto, sin BigQuery. Hoy se piden de a uno con `GET /nutricion/producto/{id}`, que además calcula alternativas y precios.
- Las anotaciones de comidas guardan `por100`, `gramos`, `origen` y `desde`, que hoy vale `null` o `"foto"`. `api/espacio.py` las valida con `CAMPOS_ANOTACION` para sincronizarlas con la cuenta.
- La foto del plato es `FotoDelPlato.tsx`, que llama a `POST /nutricion/leer-plato` con imagen, texto opcional, el interruptor `FOTOS_DE_TICKETS` y topes. El texto solo ya pasa por el mismo endpoint.
- Hay trabajo de otra sesión sin commit en `Hoy.tsx`, `client.ts`, `espacio.py` y `comidasGuardadas.ts`.

## Goals / Non-Goals

**Goals:**
- Que "Lo que compraste" salga solo de lo que ya está en el teléfono, más una consulta liviana a la API por los productos que falten en caché.
- No sumar consultas a BigQuery ni llamadas a Gemini.

**Non-Goals:**
- Sincronizar "Ya no tengo" entre teléfonos.
- Productos por peso (carne o fiambre al corte). Ya tienen su camino en cortes y frescos.
- Avisar que un producto se está por vencer.

## Decisions

1. **Un endpoint por lote: `POST /nutricion/productos` con hasta 60 `id_producto`.**
   - Devuelve, por cada id conocido, `{tabla, tamano, unidad_normalizada, nombre}`. Los que no tienen tabla vuelven con `tabla: null`.
   - Sale del índice en memoria, sin precios ni alternativas.
   - Alternativa descartada: N llamadas a `GET /nutricion/producto/{id}`. Son 15–30 pedidos por ticket y cada uno calcula alternativas que no se usan.

2. **Caché en el teléfono por `id_producto`** (`changuito.nutricion-productos.v1`), con la fecha de los datos.
   - Se llena al guardar el ticket (para decir "9 productos quedaron listos") y al abrir "Anotar" si falta algún id.
   - Se renueva si la fecha de la API es más nueva.
   - Alternativa descartada: congelar la tabla dentro del gasto. Agranda los gastos (tope de 500) y no aprovecha cuando aparece una tabla nueva.

3. **La lista se arma con una función pura en `utils/loQueCompraste.ts`.**
   - Entra: gastos, caché, anotaciones de los últimos 14 días, "Ya no tengo" y hoy.
   - Sale: productos ordenados del ticket más nuevo al más viejo, con lo que queda.
   - Clave de cada producto: `gasto.id + índice del renglón`.
   - Solo cuentan renglones con `id_producto`, cantidad entera de 1 o más, y tamaño conocido.

4. **La anotación lleva `del_ticket: {gasto, renglon}` además de `desde: "ticket"`.**
   - Así se puede descontar lo que queda y mostrar "precio de tu ticket".
   - `espacio.py` suma `del_ticket` a `CAMPOS_ANOTACION`, valida su forma (gasto de hasta 64 caracteres, renglón entero de 0 a 200) y acepta `desde` en `(None, "foto", "ticket")`. `"foto"` queda por las anotaciones viejas.

5. **El costo es el importe del renglón dividido la cantidad, por la fracción anotada.**
   - Se calcula al anotar y queda guardado, como "Tu precio".
   - Si el usuario edita los gramos, el costo es proporcional al envase.

6. **"Ya no tengo" se guarda solo en el teléfono** (`changuito.ya-no-tengo.v1`), con claves que se descartan a los 14 días junto con el ticket.

7. **Sacar la foto del plato sin tocar el texto.**
   - `POST /nutricion/leer-plato` deja de aceptar `imagen` (422 si llega) y queda como "contar con palabras", con sus topes.
   - Se borran `FotoDelPlato.tsx`, la parte de imagen de `foto_del_plato.py`, `PLATO_FALSO` con imagen y sus fixtures.
   - Preguntas, corregir, comidas de siempre y porciones siguen igual sobre el texto.
   - La foto de la tabla (`/nutricion/leer-tabla`) y la del ticket no cambian.
   - Alternativa descartada: dejar la foto apagada con un interruptor. Mantiene código y pruebas de algo que no se va a prender.

## Risks / Trade-offs

- **Pocos renglones vinculados en algunos súper:** "Lo que compraste" sale corta. Se mide con tickets reales cuántos renglones con tabla quedan por cadena y se anota en `docs/DECISIONES.md`. Mejorar el vínculo es otro change.
- **Lo que queda es una estimación:** comparten el paquete, o se anotó sin pasar por "Lo que compraste". Por eso se dice "te queda la mitad" en cuartos y existe "Ya no tengo".
- **Gramos de un envase mal cargado en SEPA**, por ejemplo 5.000 g en vez de 500 g: se usa el mismo `_tamano` que ya pasa los filtros de Nutrición por peso. Si el tamaño no es creíble, el producto no aparece.
- **Archivos con trabajo ajeno sin commit:** editar por partes y hacer commit solo de los archivos de este change, siguiendo la memoria "Commit con archivos compartidos".

## Migration Plan

- Las anotaciones `desde: "foto"` siguen válidas en el teléfono y en la cuenta.
- Al desplegar, el frontend viejo que mande imagen recibe 422 y muestra el error genérico. Es aceptable, porque el frontend se sirve con la API en el mismo deploy.
- Vuelta atrás: revertir el commit. No hay migración de datos.
