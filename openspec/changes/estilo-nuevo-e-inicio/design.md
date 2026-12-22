# Design

## Context

Motivación en `proposal.md`. Lo que condiciona el diseño:

- `utils/secciones.ts` es la única lista de secciones y guarda el icono como texto (un emoji). La leen `BarraCelular` y `MenuMas`; `Layout` y otras páginas usan los nombres y las rutas.
- `fondo-marca` es un degradé y se usa en 81 lugares.
- `PortadaCelular` ya recibe la vidriera con promos por cadena. Cada promo trae `id_producto`, que puede faltar.
- `FotoProducto` ya resuelve la foto por código y el caso sin foto.
- En producción la lectura de fotos está apagada (`fotos: false`) y el botón del medio no se muestra. Con la barra nueva quedan cuatro secciones.
- `COMUNIDAD_VISIBLE` es verdadero solo en desarrollo.
- Los tokens tienen modo claro y oscuro, y `components/paneles/contraste.test.ts` calcula contrastes.

## Goals / Non-Goals

**Goals:**

- Que Inicio se vea como la maqueta a 375 y 414 px, en claro y oscuro.
- Que cada pantalla siguiente herede la base sin decidir de nuevo iconos, letra ni movimiento.
- Fluido en un Android barato y sin agrandar la descarga inicial de forma apreciable.

**Non-Goals:**

- Cambiar los tokens de superficie y de texto que ya existen. La maqueta usa tonos apenas distintos: mandan los tokens de la app.
- Copiar el código de la maqueta. Es HTML suelto; acá va en React con los componentes y hooks que ya hay.

## Decisions

**1. `secciones.ts` guarda el componente del icono, no texto.** `icono: LucideIcon`, importado por nombre para que solo viajen los usados. Un componente `Icono` fija el grosor en 1,9 y `aria-hidden`. Mapa: Inicio `House`, Gastos `Wallet`, Escanear `ScanLine`, Fitness `Salad`, Mi compra `ShoppingCart`, "Más" `UserRound`. Para las otras secciones se elige del mismo set. Se descartó Phosphor: trae seis grosores y tienta a mezclarlos.

**2. Los emojis restantes se frenan con un test, no se cambian todos acá.** Un test recorre `src` y compara con una lista de archivos que todavía los tienen. Falla si aparece uno en un archivo fuera de la lista, o si un archivo de la lista ya no tiene. Así la lista solo se achica.

**3. La letra de cartel baja solo los caracteres que usa.** Un segundo `<link>` a Google Fonts con `family=Sofia+Sans+Extra+Condensed:wght@800`, `display=swap` y `text=` con los dígitos, `$`, `.`, `,`, `%`, `+`, `−`, `-` y los espacios que usa el formato, incluido el duro. Va aparte porque `text=` afecta a todas las familias del pedido. Se usa con la utilidad `cifra`: peso 800, `tabular-nums`, interlineado 0,86, sin corte de línea y con "Arial Narrow" de respaldo para que el cambio de letra mueva poco. No sirve para palabras.

**4. Colores nuevos como tokens.** `lima` (`#c8ff4d`), `sobre-lima` (`#14122b`), `campo` (`#5b3df5`, y `#4529cf` en oscuro) y `plato` (`#eeebf8`, y `#e6e2f4` en oscuro: queda claro para que la foto con fondo blanco se integre con `mix-blend-mode: multiply`). `fondo-marca` pasa a color pleno en su definición, sin tocar los 81 usos. El lima nunca va como texto sobre blanco: da 1,2:1. Sobre fondo claro el ahorro sigue siendo `text-ahorro`.

**5. Motion en trozos diferidos.** Medido: `m` + `LazyMotion` + `AnimatePresence` pesa 47 KB comprimido y el paquete principal, 193 KB. Motion se importa solo desde la ficha, que se carga con `lazy()` y se adelanta cuando el navegador queda libre después de pintar Inicio. Si se toca antes de que llegue, la ficha aparece sin crecer. Los movimientos chicos (botón que se hunde, raya de los súper) son transiciones de CSS.

**6. La ficha es una capa sobre Inicio con dirección propia, `/?ver=<id>`.** Tocar una promo agrega una entrada al historial, así "atrás" la cierra. Se cierra también con la flecha y con Escape, y el foco vuelve a la tarjeta. Se descartó navegar a Mismo producto con una transición compartida: esa página depende de datos que tardan, y la foto llegaría a un hueco. La ficha enlaza a esa página con "Ver el producto completo". Va en un portal con `z-[1300]`, `role="dialog"` y el fondo quieto. Si se abre el enlace directo y la promo no está en la vidriera, se redirige a `/mismo-producto?p=<id>`.

**7. Cómo crece.** La capa entra con `clip-path` desde el rectángulo de la tarjeta y la foto con `transform`, en 420 ms y curva `cubic-bezier(.32,.72,0,1)`; al cerrar, el camino inverso en 300 ms. El texto entra 140 ms después. No se anima ancho, alto ni posición. No hace falta `layoutId`, que obligaría a bajar la versión completa de Motion.

**8. La ficha muestra primero lo que ya tiene.** Nombre, promo, precio de lista y aclaraciones salen de la vidriera al instante. "En otros súper" se pide a `obtenerProducto` y entra debajo sin mover lo de arriba. Son precios de lista medianos por cadena: la ficha lo dice. Con zona se muestran las cadenas de la zona con `cadenasVisibles`. Si falla o no hay otras cadenas, la parte no aparece.

**9. La frase del ahorro tiene tres casos.** Con ahorro en el mes, la cifra. Con zona y sin ahorro, "¿Cuánto podés ahorrar esta semana?", que lleva a `/ofertas`, como hoy: calcular la cifra en Inicio sumaría pedidos a la primera pantalla. Sin zona, "Decinos tu barrio y te mostramos dónde sale menos", con el botón de ubicación. Los puntos solo se nombran con el interruptor prendido y con cuenta; el saldo sale de donde ya lo lee la app, sin un pedido nuevo que demore Inicio.

**10. El carrusel es desplazamiento nativo** con `scroll-snap`, sin librería. Se ven dos tarjetas y asoma la tercera. Hasta 6 promos por súper. Debajo van dos enlaces: "Ver todo lo de {súper}", como en la maqueta, y "Todas las ofertas", que la maqueta no muestra y se conserva porque es la única entrada a `/ofertas`. Las dos primeras fotos cargan de entrada y las demás, al acercarse.

**11. Números de movimiento en un solo lugar.** Tres curvas como variables CSS (`--sale`, `--mueve`, `--hoja`, valores de la maqueta) y las duraciones: 140 ms para apretar, hasta 300 ms para lo común y hasta 500 ms para capas.

## Risks / Trade-offs

- [El violeta pleno cambia 81 lugares de golpe] → es un cambio de un renglón; se revisan las secciones principales en claro y oscuro antes de cerrar.
- [Quien usaba Tarjeta desde la barra no la encuentra] → queda segunda en "Más" y se registra la decisión.
- [Con la lectura de fotos apagada, la barra no tiene el botón central] → es lo de hoy. Se verifica con cuatro y con cinco lugares.
- [Una promo sin foto deja un hueco] → en el mismo recuadro va el icono del súper.
- [`mix-blend-mode` y `clip-path` pesan en un teléfono viejo] → se mide con la CPU frenada 6 veces; si hay cuadros de más de 50 ms, la ficha entra con un fundido. Medido: los hay también sin animación, así que Rodrigo decidió que siga creciendo desde la tarjeta.
- [Los tests y e2e nombran secciones viejas] → se actualizan en la misma tarea que el cambio.

## Migration Plan

Solo frontend. Se vuelve atrás con la revisión anterior. No hay datos que migrar.
