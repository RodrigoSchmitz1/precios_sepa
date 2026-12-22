# Design

## Context

Motivación en `proposal.md`. Lo que ya hay en `TicketRecienLeido`:

- Las etapas `leyendo → esperando → resultado`, la espera de la comparación, los puntos, el foco y Escape están implementados y probados. Las filas del gráfico salen de `filasDelGrafico`.
- En `leyendo` se dibuja un papel; en las otras etapas se dibuja otro árbol, con un talón arriba. El papel no sobrevive al cambio.
- Las animaciones son de CSS (`ticket-sale`, `entra-parte`, `barra-crece`, `luz-de-ahorro`), sin librería.

## Goals / Non-Goals

**Goals:** que se vea como la maqueta sin cambiar cuándo ni qué se muestra.

**Non-Goals:** rehacer las etapas, los relojes o la lógica de los puntos.

## Decisions

**1. Un solo papel para las tres etapas.** El árbol pasa a tener dos zonas fijas: arriba la cifra y las barras, abajo el papel. En `leyendo`, el papel está corrido hacia arriba con `translateY` y muestra los renglones. Al pasar de etapa vuelve a su lugar en 560 ms con `cubic-bezier(.77,0,.175,1)`, los renglones se funden y entran las filas de puntos, gasto y Fitness. La distancia se mide una vez, antes de pintar. Se descartó pasar el papel de un árbol a otro: se ve un salto.

**2. Sin Motion.** Es una secuencia que corre una vez y no se interrumpe. Alcanza con CSS y `element.animate`, y ahorra 47 KB. La maqueta ya lo hace así.

**3. El talón se va.** El súper, el total y "15 de 20 productos reconocidos" pasan a la fila del gasto, en el papel. En `leyendo` el papel sigue encabezado por el súper.

**4. Colores.** Fondo `panel` pleno; cifra `lima`; barras: la más cara en índigo claro con texto blanco, tu ticket en blanco y la más barata en lima, con texto oscuro. El papel es siempre blanco, con texto oscuro fijo: un ticket es blanco.

**5. El brillo se mantiene, una vez**, con el color lima. La luz difusa de fondo (`luz-de-ahorro`) se quita: es un segundo efecto.

**6. "Reducir movimiento" y saltear no cambian.** Con el primero se dibuja directo el resultado, sin medir ni correr el papel.

## Risks / Trade-offs

- [En un teléfono de 640 px de alto no entra todo] → se desplaza la pantalla entera y "Listo" queda fijo sobre fondo blanco, sin texto asomando por detrás.
- [La lista larga no entra en el papel durante la lectura] → se recorta como hoy.
- [Los tests buscan el talón o el "✓"] → se conservan `data-linea`, `data-vinculado`, `data-barra` y `data-ahorro`.
