# Design

## Context

Motivación en `proposal.md`. La maqueta que manda es `docs/maquetas/comunidad-estilo/index.html`. Lo que condiciona el diseño:

- `COMUNIDAD_VISIBLE` (`utils/comunidad.ts`) es verdadero en desarrollo o con `VITE_COMUNIDAD=1`. La barra, "Más" y el router ya lo respetan. No se toca.
- `ComunidadPage` ya se carga aparte (`pages/diferidas.tsx`).
- Los desafíos de ejemplo tienen fechas fijas: vencerían solos.
- `ProveedorCuenta`, los puntos (apagados) y el lector de tickets existen, pero nada los une con marcas ni con videos.
- El proyecto no tiene notificaciones con la app cerrada. `avisos-de-oferta` muestra sus avisos al volver a la app.
- Motion ya está instalado, en un trozo diferido. Fitness ya usa WebGL.

Medido en la maqueta el 22-12-2026, con la CPU frenada 6 veces en una PC: la pared y las listas, sin cuadros de más de 50 ms; abrir un perfil, un video o un desafío, entre 1 y 3 cuadros largos, el peor de 117 a 250 ms según la corrida. Falta un teléfono real y Safari.

## Goals / Non-Goals

**Goals:**

- Que se vea y se mueva como la maqueta a 360, 375, 390 y 414 px, en claro y oscuro.
- Que conectar un servidor después no obligue a rehacer pantallas.

**Non-Goals:**

- Diseñar ahora las tablas, la API o la moderación. Dependen de lo que pida la primera marca.
- Copiar el código de la maqueta: es HTML suelto y arma todo con texto.

## Decisions

**1. Pantallas ahora, servidor después.** Sin una marca no hay desafíos reales, y guardar videos y perfiles públicos exige moderación y un abogado. Hacer el servidor ahora sería adivinar. Se descartó también guardar en el teléfono: mezclaría datos inventados con los de una persona.

**2. Una sola puerta a los datos.** Un contexto `ProveedorComunidad`, montado dentro de la sección, da marcas, desafíos, personas y publicaciones, y las acciones seguir, avisar, me gusta y sumar. Las pantallas no importan los ejemplos. Hoy lo llena `ejemplos.ts` y vive en memoria; mañana lo llena la API. El producto comprado también sale de ahí, como un dato de cada desafío, para no tocar el lector de tickets.

**3. Las fechas de ejemplo son relativas a hoy.** Cada desafío de ejemplo dice en cuántos días cierra, y uno ya está cerrado, para poder ver ese caso. El cálculo de días va en una función pura, con el día de Buenos Aires, y recibe fechas `AAAA-MM-DD` sin `new Date("AAAA-MM-DD")`.

**4. Todo tiene dirección.** `/comunidad?v=desafios`, `?v=siguiendo`, y `/comunidad/video/:id`, `/persona/:id`, `/marca/:id`, `/desafio/:id` y `/sumar/:id`. La pantalla principal queda montada debajo de las de adentro, `inert`, para conservar su altura y su pared. "Volver" usa el historial; si se entró por enlace directo, va a la solapa que corresponde. Publicar reemplaza la entrada de `sumar`, para que "atrás" no vuelva al formulario.

**5. La pared es WebGL sin librería.** Una textura con las 16 personas, dos filas y un sombreador que curva, estira y repite la muestra a los costados, tal como en la maqueta. Va en su propio archivo, separado de React: recibe el lienzo y la lista, y devuelve mover, frenar y destruir. Corre solo si se ve, si la pestaña está activa y si no hay una pantalla encima. Si se pierde el contexto, lo rehace al volver. Sin WebGL dibuja en 2D, plana. La resolución se limita a 2 por píxel. Se descartó CSS con `filter: blur`: no deforma y cuesta más en Android barato.

**6. Tocar la pared usa la misma cuenta que la dibuja.** Una función pura pasa de la posición del toque a la persona, con la curva y el corrimiento de cada fila. Un movimiento de más de 10 px no es un toque. El lienzo es `aria-hidden`, y al lado hay una lista de botones solo para lectores de pantalla y teclado, que se ven al recibir el foco.

**7. Las figuras son componentes.** `Figura` recibe color y peinado; `Dibujo` recibe el objeto. Los degradados se definen una sola vez por página, con identificadores propios de Comunidad. La textura de la pared usa los mismos trazos. Al sumarse fotos, cambia el contenido de `Figura` y nada más. El color sale del identificador, para que sea siempre el mismo.

**8. Crecer desde la tarjeta con `transform` y recorte.** La pantalla de adentro se arma en su tamaño final y se anima desde el rectángulo de la tarjeta con `element.animate`, como en la maqueta: no se anima el alto ni el ancho. Las curvas son `cubic-bezier`, porque `linear()` falla en Safari anterior al 17.2. Volver invierte lo mismo; si la tarjeta ya no está, la pantalla sale de costado. Tocar "Volver" a mitad de camino invierte desde donde esté.

**9. Abrir tiene que arrancar rápido.** Es lo único que pasó los 50 ms en la maqueta. Se monta primero la cabecera, que es lo que se anima, y el resto del cuerpo en el cuadro siguiente al comienzo. Las miniaturas fuera de la pantalla usan `content-visibility: auto`. Se vuelve a medir; si queda por encima de 100 ms, los dibujos pasan a imágenes.

**10. Movimiento contado.** Lo único que se mueve solo es la pared. El premio que se arma, el título que sube, la tilde al publicar y la chispa del corazón pasan una vez, por una acción. No entran más. La solapa cambia con un fundido y 14 px hacia arriba: de costado no, por pedido de Rodrigo.

**11. Las tarjetas se apilan con `position: sticky`.** Sin JavaScript al bajar. Cada una queda 12 px más abajo que la anterior.

**12. El link se valida con `URL`, no con texto.** Se acepta `https` con dominio exacto `instagram.com`, `tiktok.com` o sus subdominios `www`, `m` y `vm`, y una ruta de publicación. Si falta `https://`, se agrega. Se guarda la dirección sin parámetros, que suelen llevar datos de quien comparte. Los enlaces se abren con `noopener noreferrer`.

**13. Los avisos viven en la app.** La maqueta dice "Avisos en el teléfono". Como no hay notificaciones con la app cerrada, la app dice "Avisos" y "Los ves al entrar a Changuito". Para demostrarlo, en desarrollo hay un botón que hace que Lácteos Ejemplo cargue un desafío; va detrás de `COMUNIDAD_VISIBLE`, en la solapa "Siguiendo", con el rótulo "Ejemplo".

**14. Los puntos siguen su interruptor.** Perfiles y desafíos leen el mismo estado que el resto de la app. Apagados, el texto dice "Te avisamos ese día" y nada de puntos. El nombre sale de la constante que ya existe.

**15. "Ejemplo" a la vista.** La maqueta no lo dibuja. Va como una etiqueta chica al lado del título de la pared y de la marca en cada desafío, con el estilo actual.

## Risks / Trade-offs

- [Construir pantallas para algo que todavía no tiene marcas] → es lo que se muestra para conseguirlas; el costo queda en el frontend y no toca producción.
- [Que alguien prenda la sección con premios falsos] → el interruptor no cambia, y la etiqueta "Ejemplo" es un requisito con test.
- [Safari y Android barato sin probar] → WebKit en cada tarea de movimiento, y teléfono real antes de prender la sección.
- [Consumo de batería de la pared] → se frena sola fuera de la vista, y con "Reducir movimiento" no arranca.
- [Dibujos como miniaturas pueden parecer contenido real] → llevan la etiqueta "Ejemplo" en la pantalla, y se van cuando haya miniaturas propias.
- [Privacidad de "lo que más compra"] → acá es un dato inventado. Con servidor va a exigir permiso explícito y revisar `privacidad`.

## Migration Plan

Implementar en un worktree propio. Se puede unir a `main` y desplegar sin efecto visible, porque la sección sigue oculta. Se vuelve atrás revirtiendo el commit; no hay datos.
