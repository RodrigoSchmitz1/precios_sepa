# Design

## Context

Motivación en `proposal.md`. La maqueta que manda es `docs/maquetas/comunidad-estilo/marcas.html`. Lo que condiciona el diseño:

- La API ya tiene en memoria `_indice_mismo_producto()` (producto, marca, categoría, rubro, precios por cadena) y `_indice_mapa()` (promos por sucursal). `promos_de_productos` ya resuelve las ofertas cerca.
- `puntos.normalizar_marca` ya saca tildes, signos, razón social y genéricas, pero no une "LAYS" con "LAY S" ni saca "NO APLICA MARCA". Los puntos están apagados y sin libros reales, así que la regla se puede cambiar sin migrar nada.
- `COMUNIDAD_VISIBLE` prende la sección inventada en desarrollo o con `VITE_COMUNIDAD=1`.
- `utils/figurita.ts` y su worker ya recortan fotos en el teléfono, de a una. `utils/avisos.ts` es el modelo de guardado en el teléfono.
- Las señales anónimas están apagadas hasta tener la respuesta de la AAIP. Su spec dice que ningún otro uso genera eventos.

Medido el 24-12-2026 sobre los datos del día, sin consultas: 51.440 productos, 3.832 marcas escritas distinto, 3.753 con la regla de hoy. Con al menos 2 productos y alguno en 3 cadenas quedan 2.484, que cubren 38.403 de 40.652 productos. Entre ellas hay más de 30 repetidas por un espacio, 16 líneas de Carrefour y muchas de ropa y bazar: el rubro "No alimentario" tiene 22.195 productos.

## Goals / Non-Goals

**Goals:**

- Que se vea y se mueva como la maqueta a 360, 375, 390 y 414 px, en claro y oscuro.
- Que sumar la primera marca real no obligue a rehacer pantallas ni identificadores.

**Non-Goals:**

- Diseñar los desafíos reales, su moderación o el panel de la marca.
- Copiar el código de la maqueta, ni sus fotos: en la app salen de `/api/fotos`.

## Decisions

**1. Una sola regla de marca, en `api/marcas.py`.** `normalizar_marca` e `id_de_marca` se mudan ahí y `puntos.py` las importa. La clave es la marca normalizada sin espacios, así "LAY S" y "LAYS" son la misma. `api/datos/marcas.json`, a mano y chico, tiene: lo que no es marca, uniones que la regla no ve ("LIMPIADOR GLADE" es Glade), líneas de cadena, excepciones, nombres con tildes y signos, las 16 de la pared y las categorías sin pedido. Se descartó unir por parecido de texto: junta marcas distintas y nadie lo nota.

**2. El identificador es la clave en minúsculas** (`laserenisima`). No depende del orden de los datos ni de cuántos productos haya, y se puede leer en la dirección. Se valida con `^[a-z0-9]{2,60}$`.

**3. El nombre.** Para las marcas más vistas sale del archivo ("Taragüí", "Lay's"). Para el resto, de la forma escrita más frecuente, con mayúscula inicial. Una lista a mano de las 300 primeras cubre lo que casi todos ven.

**4. El rubro sale del rubro con más productos de la marca,** con esta tabla: Lácteos; Almacén (Almacen, Condimentos, Panaderia, Aceites y grasas); Desayuno (Infusiones y azucares); Bebidas; Limpieza; Perfumería (Higiene); Bebés; Mascotas. Congelados sale de la categoría. Carnes y verdulería entran en Almacén. Lo "No alimentario" se encuentra solo al buscar.

**5. Cinco direcciones, todas desde la memoria.**

| Dirección | Devuelve |
|---|---|
| `GET /marcas` | la lista: id, nombre, rubro, producto principal, si se le puede pedir; y las 16 de la pared |
| `GET /marcas/{id}` | hasta 30 productos con su precio por cadena, y cuántos hay |
| `POST /marcas/ofertas` | por marca, cuántas ofertas cerca y la mejor; con una sola marca, hasta 30 |
| `POST /marcas/de-productos` | la marca de hasta 30 códigos |
| `POST /marcas/pedido` | anota o saca un pedido |

El listado se arma una vez por índice, como en `grupos.py`, y se manda comprimido con `ETag`. Solo guarda referencias al índice, para no sumar memoria. Las que llevan zona, marcas seguidas o compras son `POST`: Cloud Run registra la dirección y no el cuerpo.

**6. Ofertas de todas las marcas en una zona.** Se recorren una vez las promos de las sucursales cercanas, con la misma función que usa el resto (`promos_de_productos` se parte para compartir el recorrido, sin cambiar su resultado). El conteo por marca queda memorizado por zona, con tope de 64 zonas y vencimiento al cambiar el índice o el día. "La mejor" es la de mayor descuento; a igual descuento, la más cercana. Las que exigen llevar más de uno van después de las que no.

**7. El producto principal** es el que está en más cadenas y tiene foto conocida; si no se sabe, el de más cadenas. Sin foto, la tarjeta muestra el nombre sobre color. No se busca foto en el momento de armar la lista.

**8. El color se calcula en el teléfono, en el mismo worker del recorte.** Se toma el tono con más peso entre los píxeles con color, se guarda junto a la foto y se ajusta la claridad hasta 4,5 a 1 con tinta o blanco. Función pura en `utils/colorDeMarca.ts`. Mientras tanto se usa un color de Changuito elegido por el identificador, que tiene el mismo contraste. La foto entra en un lugar ya reservado. Se piden solo las que están por verse, y las que salen de la pantalla dejan la cola.

**9. La grilla no dibuja 2.000 marcas.** Muestra 40 y suma de a 40 al bajar, con `content-visibility: auto`. El buscador trabaja sobre la lista ya bajada: primero las que empiezan con lo escrito. Una de cada siete tarjetas es ancha, como en la maqueta.

**10. La pared se reutiliza.** `motorDeLaPared.ts` pasa a recibir cómo dibujar cada tarjeta; la demostración le da figuras y la sección real, productos. Los identificadores pasan a ser texto. Empieza con nombre y color, y cambia cada tarjeta cuando llega su foto, subiendo solo ese pedazo de la imagen.

**11. Lo del teléfono, en `utils/misMarcas.ts`,** con la forma de `avisos.ts`: seguidas (id, nombre, desde, silenciada), pedidos (id, número, estado) y ofertas ya vistas. Tope de 50 seguidas. El nombre se guarda para poder mostrar una marca que ya no está. No se sincroniza con la cuenta todavía: exige un registro nuevo y su borrado, y no hace falta para salir.

**12. Una oferta es la misma** si coinciden producto, cadena y precio. Con eso se sabe si ya se vio. El punto se pide una vez por visita, cuando la pantalla ya está quieta, y se guarda por el día.

**13. No se tocan los avisos de oferta.** Seguir una marca no agrega productos a `changuito.avisos.v1`: ocuparía el tope de 50 y llenaría el bloque de Inicio. Son dos cosas: un producto que espero y una marca que me gusta.

**14. El pedido es un dato aparte de las señales.** Las señales miden uso en segundo plano; el pedido es un botón que la persona toca para que se cuente, sin identificador que la siga. Por eso no espera a `SENALES_ACTIVAS`, y tiene su propio interruptor, `PEDIDOS_ACTIVOS`. El teléfono crea un número al azar por marca (`crypto.randomUUID`). En Firestore, `pedidos_de_marcas/{id de la marca}_{resumen del número}` guarda marca y fecha, sin hora. Escribir dos veces el mismo no suma, y sacarlo pide el mismo número. La cantidad se lee con la cuenta de Firestore, desde un script, `scripts/pedidos_de_marcas.py`; no se muestra en la app. Se descartó un contador: no deja deshacer sin riesgo de restar de más.

**15. Topes del pedido:** 30 por conexión y por hora, 5.000 por día, en memoria, con la IP solo ahí. Con el interruptor apagado, sin Firestore o con el tope lleno, la API responde 503 o 429 y el teléfono reintenta en otra visita. La cola manda un pedido por vez, separados, para que dos marcas no lleguen juntas. Pedir y arrepentirse antes de mandar no manda nada.

**16. El contacto reutiliza el de `/privacidad`,** que ya es público. La constante se muda a un archivo que usan los dos. No se agrega ninguna dirección nueva.

**17. Dos interruptores.** `COMUNIDAD_VISIBLE` queda para la sección real (`VITE_COMUNIDAD=1`, prendida en desarrollo). `COMUNIDAD_DEMO`, nuevo, para lo inventado: solo en desarrollo o con `VITE_COMUNIDAD_DEMO=1`, y nunca en el `Dockerfile`, con un test que lo comprueba. El código de la demostración se muda a `components/comunidad/demo/`, se descarga aparte y no se compila si está apagada.

**18. Volver.** Se reutilizan la pila, la capa y el foco de `navegacion.ts` y `Capa.tsx`. Las direcciones son `/comunidad`, `?v=desafios`, `?v=siguiendo` y `/comunidad/marca/:id`.

**19. Más de 30 productos** lleva al buscador de Mi compra con el nombre de la marca escrito, que ya existe. No se hace otro buscador.

**20. Sumar a Mi compra** usa `useLista`, con su tope y sus avisos. El nombre del producto sale de `nombreLegible`, como en el resto.

## Risks / Trade-offs

- [Dos marcas distintas unidas por la clave sin espacios] → se revisan a mano las uniones y las falsas van a las excepciones; un test lista las conocidas.
- [Una marca pide que la saquemos] → una línea en `marcas.json` la oculta. No hay logos ni textos que hagan pensar que participa. Antes de prender conviene que lo mire el abogado de los puntos.
- [Pedidos falsos] → un número al azar no prueba que haya una persona. Los topes lo frenan, y a la marca se le dice "pedidos", no "personas comprobadas".
- [La foto principal es fea o equivocada] → `marcas.json` permite fijar el producto. Se revisan las 60 primeras.
- [El producto con más cadenas no representa a la marca] → lo mismo.
- [Memoria de Cloud Run] → medir antes y después; no debe subir más de 15 MB.
- [Android barato con pared y fotos] → medir con la CPU frenada 6 veces: sin cuadros de más de 50 ms al bajar. Falta un teléfono real.

## Migration Plan

1. Unir a `main` con la sección apagada en producción. Se puede desplegar sin efecto visible.
2. Después de `terminar-la-compra`, con el OK de Rodrigo: prender `PEDIDOS_ACTIVOS`, compilar con `VITE_COMUNIDAD=1` y desplegar.
3. Mirar memoria y errores ese día. Volver atrás es sacar la variable y desplegar; lo guardado en los teléfonos no molesta.
