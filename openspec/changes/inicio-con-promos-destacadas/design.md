# Design

## Context

Motivación en `proposal.md`. La maqueta que manda es `docs/maquetas/inicio-estilo/index.html`. Lo que condiciona el diseño:

- La vidriera ya trae por cadena `destacadas` (hasta 6, las elige la API) y `promos` (hasta 6, por cantidad de sucursales). Las dos listas se pisan en parte.
- `api/fotos.py` sirve miniaturas de 160 px, guardadas por código en memoria, hasta 3.000. Los catálogos VTEX aceptan otro lado en la misma dirección: el 22-12-2026 las 25 fotos probadas llegaron a 480 px, de 14 a 46 KB.
- La imagen del contenedor no tiene librerías de imágenes.
- `Apertura` es una capa fija con su propio desplazamiento, y se cierra con un botón. El encabezado (`Layout`) y `BarraCelular` están fuera de la portada.
- `FichaDePromo` busca su origen por el enlace `a[href="/?ver=…"]` y su `[data-plato]`, y trae Motion en un trozo diferido.
- `PromosSuperPage` y la vista del mapa comparten `ListadoPromos` y `PromoCard`.

Medido en la maqueta, con la CPU frenada 6 veces en una PC: la cinemática y pasar promos, sin cuadros de más de 50 ms; cambiar de súper, hasta 83 ms; abrir la ficha, hasta 133 ms. Otras sesiones usaban la PC, así que los números varían. Falta un teléfono real.

## Goals / Non-Goals

**Goals:**

- Que Inicio se vea y se mueva como la maqueta a 360, 375 y 414 px, en claro y oscuro.
- Que la primera promo se lea antes de que baje su foto.
- No sumar dependencias, consultas ni peso apreciable a la descarga inicial.

**Non-Goals:**

- Copiar el código de la maqueta: es HTML suelto, con las fotos ya recortadas y precios de ejemplo en la ficha.
- Cambiar cómo se eligen las destacadas ni el orden de "Ver todo".

## Decisions

**1. Un reparto simple entre arriba y abajo.** Una función pura recibe la fila de la cadena y devuelve `arriba` y `abajo`. Arriba van las `destacadas` con un código que puede tener foto; se descartan las que no tienen código y las de 13 dígitos que empiezan con 2. Abajo van primero las destacadas descartadas y después `promos`, sin repetir producto, hasta 6. Si `arriba` queda vacío, sube la primera de `abajo`. No cambia la API. Una foto que falla después no reordena nada: muestra el icono en su lugar, para que la promo no se escape del dedo.

**2. El producto se recorta en el teléfono, en un Web Worker.** Se baja la foto con `fetch`, se dibuja en un `OffscreenCanvas` y se hace lo que hoy hace `figuritas.cjs`: lo blanco unido al borde es fondo, queda la pieza con más colores, se tapan los huecos y se suma el borde. El resultado se guarda en memoria por código mientras dura la visita. Se descartó hacerlo en la API: Python puro tarda demasiado y sumar Pillow agranda el contenedor. También se descartó prepararlo en el pipeline, porque las promos y las zonas cambian todos los días.

**3. El recorte tiene que ganarse la confianza.** Se usa solo si las cuatro esquinas son blancas, la pieza ocupa entre el 8% y el 85% de la foto, y ninguna pieza quitada se superpone con el recuadro de la que queda. Eso último es lo que falla hoy en la maqueta con los pañales Babysec. Si no se cumple, o si el navegador no tiene `OffscreenCanvas`, va la foto entera sobre una tarjeta blanca redondeada. Los umbrales viven en un solo archivo y se ajustan con una muestra de 60 destacadas reales.

Muestra del 29-12-2026: 72 destacadas de doce zonas, 48 recortadas, 23 con tarjeta blanca y una sin foto. Tres envases blancos (dos latas de Gancia y unas toallitas) salían mordidos: el fondo entraba por donde la foto corta el envase. Se sumó una regla: si lo casi blanco (menos de 253) que quedó encerrado por el producto, a lo ancho y a lo alto, pasa del 0,5% de su área, va la tarjeta blanca. Los mordidos daban 0,97% o más; los sanos, 0,16% o menos, salvo unas tostaditas con 0,69% que también pasan a tarjeta. Además, Jumbo y Vea cargan un dibujo de una cámara cuando no tienen foto: la API lo reconoce por su contenido y sigue con la fuente siguiente.

**4. La foto mediana es un parámetro con dos valores.** `GET /api/fotos/{id}?lado=480`; sin parámetro sigue en 160 y otro valor responde 422. La memoria se guarda por código y lado, con un tope propio de 300 medianas, unos 10 MB. El "no tiene foto" vale para los dos lados. Open Food Facts devuelve lo mismo de hoy, sin agrandar. Las destacadas del súper elegido se piden de a una, primero la que se ve; las de los otros súper, cuando el navegador queda libre y sin ahorro de datos.

**5. El texto no espera a la foto.** Descuento, nombre, precio y botón se ven apenas llega la vidriera. El producto cae cuando su recorte está listo. Pasado 1,5 segundos sin foto, cae la tarjeta blanca con el icono, y si la foto llega después la reemplaza sin volver a caer.

**6. El movimiento va sin librería.** La posición de las figuritas sigue al dedo con un resorte en `requestAnimationFrame`, que solo corre mientras algo se mueve y escribe `transform`. La caída y el rebote son una animación con pasos (`element.animate`) y curvas comunes: `linear()` falla en Safari anterior al 17.2. Tocar otro súper mientras caen las anteriores cancela lo pendiente y manda el último. La inclinación y el arco salen de la maqueta. El área usa `touch-action: pan-y` para que deslizar hacia abajo mueva la página.

**7. El número gigante no recibe toques.** En la maqueta, el signo "−" tapaba el botón "Día" y se comía el toque. Va con `pointer-events: none` y `aria-hidden`; el descuento se dice en el texto de la promo.

**8. Accesible sin gestos.** La zona es un grupo con nombre. El producto que se ve es un enlace a `?ver=<id>`, así la ficha encuentra su origen y "atrás" sigue igual. Las rayitas indican la posición y no son botones, porque son muy finas; para lectores de pantalla y teclado hay "Anterior" y "Siguiente", visibles al recibir el foco. El cambio se anuncia con nombre, descuento y precio.

**9. La ficha crece desde la figurita.** `origenDe` acepta como origen el producto recortado además del `[data-plato]` de una tarjeta. La ficha por dentro no cambia y conserva su fondo.

**10. La bienvenida es parte de la página.** Una sección de 260% de alto con el escenario fijo (`sticky`); Inicio empieza encima de su último tramo y sube con el dedo. Se retira solo cuando el desplazamiento terminó y la promo ya está en su lugar, y se descuenta su alto en el mismo cuadro, para que nada salte. `Layout` oculta el encabezado y la barra mientras se ve. Se recuerda como vista al llegar a la promo o al saltarla. Con "Reducir movimiento" mide una pantalla.

Riesgo conocido: en iPhone, quitar algo de arriba durante la inercia puede saltar. Si en WebKit o en un iPhone real salta, la salida es dejar `Apertura` como capa fija y que su último tramo, transparente, descubra Inicio: mismo recorrido, sin tocar el alto de la página.

**11. El rebote de llegada espera a la vista.** Viniendo de la bienvenida, los productos caen cuando la promo ya ocupa la mayor parte de la pantalla. Al volver a Inicio desde otra sección no rebotan de nuevo: aparecen en su lugar.

**12. El fondo queda violeta.** La maqueta permite comparar con un color por promo. Va el violeta de la marca (`campo`), más serio con precios. La opción no se implementa.

**13. "Ver todo" usa la tarjeta de Inicio.** `PromoDeInicio` se generaliza: ancho flexible y un pie opcional con dónde, hasta cuándo, respaldo y "Avisame". "Avisame" va fuera del enlace, para no anidar controles. `ListadoPromos` recibe el modo tarjeta solo desde `PromosSuperPage` en el celular; el mapa y las categorías siguen igual. Las fotos cargan al acercarse. Como la API busca hasta 4 a la vez en los catálogos, las primeras de un súper pueden tardar: el recuadro queda reservado.

**14. La fila del ahorro reusa la lógica de hoy.** Cambia la forma de `FraseDeAhorro`, no sus tres casos ni sus tests de reglas. El caso sin zona, que la maqueta no dibuja, es un bloque con la invitación y el botón, en el lugar de la fila.

## Risks / Trade-offs

- [El ahorro pierde protagonismo] → decisión de Rodrigo; en pantallas de 360 × 640 hay que bajar un poco para verlo.
- [Fotos medianas en datos móviles: unos 180 KB por súper] → se baja primero la que se ve, y con ahorro de datos no se adelanta nada.
- [Recorte malo a la vista] → la regla prefiere la tarjeta blanca ante la duda, y se revisa la muestra de 60 antes de cerrar.
- [Memoria del contenedor] → el tope de medianas es propio y chico; se mira el uso de memoria después del deploy.
- [Más pedidos a los catálogos por "Ver todo"] → carga al acercarse, semáforo y caché de 7 días en el navegador. Si un catálogo bloquea, se ve el icono.
- [Cambiar de súper y abrir la ficha pasan los 50 ms] → se mide de nuevo en la app; si sigue, caen dos productos en lugar de tres. La ficha conserva la decisión previa de Rodrigo de crecer igual.
- [Safari viejo sin `OffscreenCanvas`] → tarjeta blanca.

## Migration Plan

Implementar en un worktree propio y desplegar API y app juntas. La API nueva acepta los pedidos de la app vieja. Se vuelve atrás con la revisión anterior; no hay datos que migrar.
