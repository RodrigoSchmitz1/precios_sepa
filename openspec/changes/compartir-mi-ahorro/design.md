# Design

## Context

Hoy `utils/ahorroImagen.ts` dibuja en un canvas de 1080x1080 el acumulado ("Me ayudó a ahorrar", cifra, "desde diciembre 2026", enlace) y `compartirAhorro` lo manda por `navigator.share` o lo descarga. Solo lo usa el botón "Compartir" del final del bloque de ahorro de `TuMesPage`. `ahorroAcumulado` (`utils/tuMes.ts`) suma `ahorroDelTicket` de todos los gastos; la tarjeta `TicketRecienLeido` ya calcula `ahorroDelTicket(gasto)` al guardar. Ver proposal.md para el motivo.

Restricciones del proyecto que pesan acá: costo cero en BigQuery (todo es local), regla de negocio en un solo lugar, celular primero, formato es-AR, y la prohibición de juego (rachas, niveles, insignias) de `tu-mes` y `ahorro-por-ticket`.

## Goals / Non-Goals

**Goals:**
- Una imagen con la frase "Ahorré $ X en <mes> con Changuito".
- Ofrecerla en dos momentos sin interrumpir.
- Que la cifra de la imagen sea exactamente la de la pantalla.

**Non-Goals:**
- Medir cuánta gente comparte o llega por la imagen (sería dato nuevo; pide AAIP).
- Subir la imagen a un servidor o generar una URL propia de la imagen.
- Cambiar el cálculo del ahorro.

## Decisions

**1. La imagen del mes es una variante de la que ya existe, no una nueva.** `textoDeImagen` recibe un modo: `acumulado` (como hoy) o `mes` (frase "Ahorré", cifra, "en diciembre 2026"). El dibujo, el degradé, el archivo y el flujo de compartir son los mismos. Alternativa descartada: otra imagen aparte, que duplicaría el canvas y sus tests y dejaría dos estilos de marca.

**2. La cifra sale de una función, no de dos.** Se agrega `ahorroDeUnMes(gastos, mes)` en `utils/tuMes.ts`: filtra los gastos reales (sin ejemplo) del mes y suma `ahorroDelTicket`. Tu mes, la tarjeta del ticket y la imagen la leen; así "imagen igual a pantalla" se sostiene por construcción y no por dos cálculos que coinciden. Los reintegros "no recibido" ya valen 0 en `ahorroDelTicket`.

**3. El mínimo es una constante: `AHORRO_MINIMO_PARA_COMPARTIR = 5000` ($ 5.000), en `utils/tuMes.ts`.** Vale para el ticket (su ahorro) y para el cierre (el total del mes). Un solo valor mantiene la regla simple y evita que una imagen de $ 800 le dé vergüenza a quien la manda. El número es un supuesto de arranque, a ajustar con datos reales; por eso vive en un solo lugar y los tests lo leen de ahí. Alternativa: porcentaje del gasto, que se rompe con tickets chicos.

**4. "Cierre del mes" es una ventana de días 1 a 5 del mes siguiente, calculada con la fecha local del teléfono.** El mes ya terminó, así que la cifra no cambia salvo por reintegros que se marcan después. Sin notificaciones push ni tareas: la oferta aparece cuando la persona abre Tu mes. Se usa `hoy` en texto `AAAA-MM-DD` ya presente en Tu mes, sin `new Date("AAAA-MM-DD")`.

**5. Lo descartado se guarda en el teléfono.** Una clave local con los meses cerrados descartados y los ids de ticket descartados (un solo objeto en `localStorage`, con tope de las últimas 12 entradas por tipo). No viaja a la API ni se sincroniza con el hogar. Si el almacenamiento falla, la oferta se muestra de más una vez en lugar de romper la pantalla.

**6. En la tarjeta del ticket, la oferta es una línea debajo del resultado, no un modal.** Va después de "Ahorraste" y sus partes y antes de lo de Fitness, con el mismo estilo de texto de la tarjeta. Sin animación ni color nuevos. El botón comparte el total del mes con ese ticket incluido (`ahorroDeUnMes` con el gasto ya guardado), no el del ticket solo: la frase dice "este mes" y el número de un ticket suelto se leería como poco.

**7. La imagen nunca recibe datos más allá de total, mes y enlace.** `textoDeImagen` toma tres argumentos y devuelve las cinco líneas; el test fija la lista completa. Así sumar un campo (zona, cadena) obliga a tocar el test y la spec. El texto de `navigator.share` es solo el enlace, como hoy. Canvas arma el PNG sin EXIF.

**8. Botón en Tu mes.** "Compartir" sube al lado de la cifra del acumulado, con altura mínima 44 px y sin desplazamiento horizontal a 375 px. El acumulado conserva la imagen "desde".

## Risks / Trade-offs

- [Un mínimo de $ 5.000 puede ser alto o bajo] → una constante; se mira en `docs/DECISIONES.md` después de unas semanas de uso real.
- [La oferta de cierre pasa inadvertida si la persona no abre Tu mes del 1 al 5] → aceptado: no se manda notificación (no hay canal ni permiso) y no se quiere insistir.
- [Un reintegro que se marca "no recibido" después de compartir deja la imagen con un número mayor que la pantalla] → la imagen es una foto del momento; la pantalla de cierre muestra lo pendiente aparte.
- [Fuente Manrope no cargada al dibujar el canvas] → ya se usa hoy; con la caída a `system-ui` la imagen sigue legible. Se verifica en el test de render.
- [Que la imagen "se parezca" a un logro estilo juego] → se cuida con el texto: es una frase, no un título ni una medalla.

## Migration Plan

Solo frontend; sin migraciones. Se despliega junto a lo demás del frontend. Marcha atrás: volver el botón de Tu mes a su lugar y quitar las dos ofertas; la imagen acumulada no cambia.
