# Diseño

## Context

Casi todo existe, repartido:
- `api/carrito.py` arma un carrito anónimo en Carrefour, Día, ChangoMás, Comodín y Toledo, y `LlevarAlSuper` lo abre desde el fondo de "¿Dónde la comprás?".
- `utils/compraOnline.ts` recuerda una compra 3 días en el teléfono, y `ConfirmarCompraOnline` pregunta si se hizo.
- `useDictado` dicta con el navegador; `EnElSuper` es el modo para tachar.
- La lista y los gastos del hogar se sincronizan por registros (`utils/sincronizar.ts`, `api/espacio.py`).

Faltan el recorrido que los une, los costos de retiro y envío, y que el hogar se entere.

## Lo que se probó el 23-12-2026

Consultas públicas y anónimas, con 3 productos en Almagro:

| Súper | Retiro | Envío |
|---|---|---|
| Día | $ 799, en sucursales a 200 m | $ 4.999 |
| ChangoMás | $ 1.000 a $ 1.500, a 8 km | $ 3.999 |
| Carrefour | publica puntos cerca, pero ninguno ofreció retiro | $ 3.990 |
| Toledo | puntos en Mar del Plata, sin probar ahí | sin probar |
| Comodín | no publica puntos | sin probar |

- El retiro aparece solo si se pregunta con la dirección **del punto**; con la de la persona, no.
- Dejar el retiro elegido en el carrito **no funcionó** en Día ni en ChangoMás: al releerlo volvía a envío. La persona lo elige en el sitio del súper.
- Con envío, el ahorro se puede perder: por eso cada salida compara el total final.

## Goals / Non-Goals

**Goals:** menos toques desde "me falta leche" hasta tener la compra; un total que incluya todo; que en la casa nadie compre dos veces.

**Non-Goals:** cobrar, reservar horarios, avisar con la app cerrada, cambiar la regla de dónde conviene.

## Decisions

### 1. La barra
Orden: Inicio, Gastos, centro, Fitness, Escanear. El centro es el logo con el contador. En `/lista` cambia por el micrófono, con el texto "Dictar". Mantenerlo apretado 450 ms dicta en cualquier pantalla; es un atajo, y el camino sin él son dos toques, así que no hace falta otra alternativa.
- **Sin dictado** (Firefox, app de Android): en `/lista` el centro dice "Anotar" y abre el campo con el teclado. Nunca un micrófono que falle.
- **Con la lectura de fotos apagada**, el quinto lugar es Tarjetas, para que el logo quede en el medio.
- **Con Comunidad visible**, Comunidad ocupa el quinto lugar y Escanear queda en Gastos. `utils/secciones.ts` es el único lugar que lo decide.

El dictado se levanta a un proveedor en `Layout`, para que ande fuera de Mi compra. `useAnotar` ya resuelve la lista y el deshacer.

### 2. Retiro y envío en `/api/carrito`
El pedido suma el punto de la zona elegida, redondeado a 2 decimales (cerca de 1 km). La respuesta suma:
- `envio`: `{precio}` o `null`;
- `retiro`: `{lugar, km, precio}` o `null`.

La API simula con la zona para el envío. Para el retiro pide los puntos cercanos y simula con la dirección de hasta 8 (los más cercanos), a no más de 10 km, y se queda con el primero que ofrezca retiro para todos los productos. El precio es la suma por producto más el de la franja más barata: Día cobra por producto y Carrefour por franja. Los tres pedidos van en paralelo, con 6 s de tope; si fallan, `null`, y el carrito se arma igual.

Cambio al implementar (25-12): eran 3 puntos, y en Almagro Día recién confirma el retiro en el quinto más cercano.

**Un súper ofrece retiro solo si lo confirma para esos productos.** Tener puntos publicados no alcanza: Carrefour los tiene y no lo ofreció.

Las opciones se piden al abrir "¿Cómo la terminás?", para los súper con carrito de la zona. Mientras llegan se muestran con su lugar reservado, y "Voy yo" anda desde el primer momento. El link se arma antes del toque: abrir una ventana después de esperar una respuesta la bloquea el navegador.

La tabla de súper sigue en `CADENAS`. Sumar uno con acuerdo es agregar una fila.

### 3. La compra pendiente
`compraOnline.ts` pasa a guardar `id`, `modo` y `estado`; una guardada antes se lee como "me la traen" sin pagar. Sigue siendo la única que tiene los productos y los precios.
- "Sí, pagué" crea el gasto con id `compra-<id>`: repetir el toque, o hacerlo en otra pantalla, no lo duplica.
- Guarda el total estimado con `estimado: true` y ofrece "Corregir", que abre el formulario de hoy (monto, fecha, con qué pagaste). La API ya acepta campos de más en un gasto.
- De la lista sale lo que se llevó. Si alguien subió la cantidad después, queda la diferencia; lo que alguien sumó después, queda.

### 4. El hogar: un registro `compra`
- **Qué viaja:** `id`, `sitio`, `modo` (`retira`, `traen` o `voy`), `estado` (`en_curso` o `pagada`), `de` y `desde`. Ni productos ni montos: los productos ya están en la lista y el monto, en el gasto.
- **Por qué uno por compra** y no uno por hogar: puede haber una por retirar y otra empezada. El tope es 10 vivas por espacio, con un contador como `items_lista`.
- **Vencen en el teléfono:** 2 horas en curso, 7 días pagada. Quien la empezó la borra al sincronizar.
- **No bloquea.** Si dos personas la terminan igual, las dos lo leen antes. Un bloqueo colgado dejaría a la casa sin poder comprar.
- `quitar_por_borrado` ya reemplaza el uid en los datos.
- La app vieja ignora un tipo que no conoce; la API vieja lo rechaza, y por eso van juntas.

Quien pidió cada producto sale de `autor`, que el servidor ya guarda y devuelve: se copia a `ItemLista.autor` al recibirlo. No viaja en el link para compartir.

### 5. "Te estará faltando"
Función pura en `compraHabitual.ts`, sobre los mismos productos habituales. Cada cuánto = días entre la primera y la última compra, dividido por las veces menos una. Falta cuando pasó al menos el 80 % de ese tiempo. En un hogar, `leerGastos()` ya trae los tickets de todos. `compraHabitual` no cambia: Gastos e Inicio la usan.

Cambio tras publicarlo (26-12): se sacó "Lo que más se lleva", porque ofrecía marcas que la persona no eligió. Si no falta nada, se muestra "Lo que ya compraste", desde la primera compra.

### 6. "Bajá el total"
`POST /api/mismo-producto/parecidos` recibe hasta 50 códigos y las cadenas, y devuelve hasta 3 candidatos por producto con sus precios. Sale del índice en memoria.
- **Parecido:** misma categoría y unidad, tamaño a no más de 10 %, y las mismas palabras de una lista cerrada que cambian el producto (descremada, light, integral, sin azúcar, sin TACC, sabor, forma del fideo, hoja doble…).
- El teléfono elige, en el súper donde compra, el que más baja, desde $ 200 y 5 %. Muestra hasta 5, de mayor a menor.
- Lo que se destilda no se vuelve a ofrecer en esa compra.
- **La lista de palabras se mide antes de publicarla:** 100 pares revisados a mano, al menos 95 buenos. Un cambio malo le quita credibilidad a todos.

Se descartó usar IA: cuesta, tarda y no se puede explicar.

## Risks / Trade-offs

- **[Los súper cambian su sitio]** → sin costo confirmado se muestra el total de la compra y se dice que el retiro o el envío lo informa el súper.
- **[El total estimado no es el pagado]** → queda marcado como estimado y se corrige con un toque o con el ticket.
- **[Muchos pedidos a los súper]** → se piden solo al abrir la hoja, y el resultado por súper, punto y productos se guarda 10 minutos en memoria.
- **[Retirar por otra persona]** Cada súper decide qué pide. → Se dice que lleve el comprobante quien retira; se averigua con cada súper.
- **[El aviso "la está pidiendo" queda viejo]** → vence a las 2 horas.

## Migration Plan

API y app en el mismo deploy. Volver atrás no pierde datos: el registro nuevo se ignora y los gastos son comunes.

## Open Questions

- Si Carrefour ofrece retiro a quien inició sesión. Se mira a mano en su sitio; el diseño no cambia, porque lo decide la respuesta.
