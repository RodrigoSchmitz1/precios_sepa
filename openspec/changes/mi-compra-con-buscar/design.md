# Diseño

## Context

La maqueta `docs/maquetas/compra-estilo/` manda en lo visual. Los precios y la lista ya existen: `cotizarLista` devuelve, en `productos[].precios`, el precio de cada producto en cada cadena, y `ProveedorLista` guarda la lista, lo tachado y el "Deshacer". Esto es sobre todo una pantalla nueva sobre lo mismo.

## Goals / Non-Goals

**Goals:** que anotar, decidir dónde y comprar sean tres momentos claros; que las listas de precios queden sobrias; que ande fluido en un Android barato.

**Non-Goals:** cambiar la API, lo guardado, la sincronización del hogar o las promos bancarias. Tampoco el resto del menú.

## Decisions

### 1. La regla de dónde conviene, en `utils/listaEnZona.ts`
Hoy se comparan solo las cadenas con todos los productos. En la prueba, con 21 productos, eso respondía Carrefour Market y no Maxi, que salía $ 11.968 menos, solo porque a Maxi le faltaba el azúcar. La regla nueva ordena por el costo de completar la compra (ver `tu-lista`). Es una función pura sobre `ResultadoLista`, con el tope de faltantes como constante. `cifraDeLista` la usa, y por eso cambian juntos Inicio, Mi compra y el texto para compartir. La cifra "podés ahorrar" de la portada parte del mismo súper y lo compara con la más cara que tenga los mismos productos: si no, Inicio podría nombrar Carrefour Market y Mi compra Maxi.

La promo bancaria se aplica después, sobre el total de cada cadena, con la función que ya existe.

### 2. La compra en dos se calcula en el teléfono
Con los precios que ya llegaron: 8 cadenas son 28 pares por 50 productos, menos de un milisegundo. Se descartó `/mismo-producto/lista/donde-comprar`: usa un radio propio y no la zona, así que su total podía no coincidir con el de arriba. Gastos lo sigue usando. Se pierde ver la sucursal más cercana en el mapa.

### 3. El changuito, sin librería de física
`compra.js` de la maqueta se pasa a un módulo propio: cada producto son dos puntas unidas y un medio, que chocan como círculos contra los otros y contra tres paredes. Matter.js hace lo mismo con unos 80 KB más. La cuenta va separada del dibujo, para poder probarla sin pantalla.
- Se dibuja moviendo imágenes con `transform`; React no redibuja en cada cuadro.
- Se apaga cuando todo está quieto, fuera de la vista o en segundo plano.
- Los tamaños salen de la forma del recorte y del tamaño del envase, con un alto entre 24 y 138 px. Si no entran, se achican todos juntos.
- Los productos se guardan por id: un cambio de la lista, propio o del hogar, suma o saca solo la diferencia.

### 4. Las fotos recortadas
Se reutiliza `utils/figurita.ts` y su Web Worker, de Inicio, con la miniatura de 160 px, que alcanza para este tamaño. Hoy pide siempre la de 480: se le suma el lado como parámetro. Un producto cae cuando su foto está lista; si tarda más de 1 segundo cae el paquete liso y se cambia por la foto al llegar. Recortado y foto entera siguen la regla de Inicio.

### 5. "Estoy en el súper" es una dirección
`/lista?super=1`, para que "atrás" vuelva a la lista y no salga de Mi compra. Lo tachado ya se guarda. El súper elegido se guarda aparte en el teléfono, con la zona: no viaja en el link ni al hogar.

La búsqueda también es una dirección (`/lista?buscar=yerba`) y es a donde llevan Inicio y `/mismo-producto?q=`.

### 6. La góndola sale de la categoría
Una tabla en `utils/gondolas.ts` agrupa las categorías de la API en unas pocas góndolas, con las frías al final. Un test recorre las categorías de la API y falla si aparece una sin góndola; en pantalla iría a "Otros".

### 7. Terminar usa el camino de siempre para guardar
`sumarGastoDesdeAfuera`, el mismo de la compra online, que ya resuelve hogar y sincronización. El gasto lleva sus productos y así alimenta "Lo de siempre". El monto es lo que escribe la persona, no la suma de precios de lista. El ahorro contra otro súper se muestra al terminar, pero NO se guarda como ahorro: es a precio de lista, no lo que pagó.

### 8. Colores
Fondo amarillo `#ffc62e` con texto `#14122b` (contraste 11,8). El lima solo aparece donde se ahorra, y sobre el amarillo va dentro de una pastilla oscura. En oscuro, la escena sigue amarilla y cambia lo de abajo.

### 9. La computadora
Misma pantalla en dos columnas desde 1024 px: el changuito y la respuesta fijos a la izquierda, la lista a la derecha. Las hojas pasan a ser ventanas centradas.

## Risks / Trade-offs

- **En la maqueta hay dos saltos con la CPU frenada 6 veces:** 100 ms al sumar 9 productos juntos y 217 ms al entrar al súper → dejar caer de a uno por cuadro, y armar los renglones con el changuito quieto y fuera de la vista.
- **Quien usa los básicos o la canasta los pierde** → "Lo que más se lleva" y dictar cubren lo mismo. Está dicho en la propuesta.
- **Un producto que falta puede ser justo el importante** → se dice siempre al lado de la cifra, y el tope es 1 (o 10 %).
- **Sacar tanto código junto** → la API no se toca, así que volver atrás es revertir el frontend.
- **Los recorridos de `e2e` buscan textos de hoy** ("Tu lista", "Sumar") → se actualizan en la misma tarea que cambia cada pantalla.

## Migration Plan

Va en un worktree propio, desde un main que ya tenga Inicio. No necesita desplegar la API. Al abrir, se borran la canasta guardada y la compra de ejemplo viejas; la lista propia, no.

## Open Questions

Ninguna.
