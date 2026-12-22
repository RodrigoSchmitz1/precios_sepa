# Design

## Context

Motivación en `proposal.md`. Lo que condiciona el diseño:

- `TicketRecienLeido` es una `<section>` dentro de `GastosPage`. Muestra hasta 40 líneas a 90 ms más 1.200 ms de espera: casi 5 s antes del ahorro.
- La comparación con la zona no viene con el ticket: `GastosPage` la pide después de guardar (`comparando`) y la escribe en el gasto. El ahorro puede pasar de $ 1.500 a $ 5.000 con el resultado ya en pantalla.
- Los puntos los pide `CargarTicket.sumarPuntos`, que guarda el texto en su propio estado y lo muestra debajo del botón de la foto. `TicketRecienLeido` no se entera.
- La zona se elige con `SelectorZona`, que escucha `EVENTO_ELEGIR_ZONA` y se dibuja en un portal con `z-[1300]`. La barra de abajo también tiene `z-[1300]`; las capas de `FotosDelTicket` y `Apertura`, `z-[1500]`.
- Ya existen `useNumeroQueCuenta`, `useMovimientoReducido`, `vibrar("exito")` y la clase `brillo-de-ahorro`.
- El change `puntos-changuito` sigue sin archivar y sus puntos están apagados. Su spec prohíbe celebrarlos.

## Goals / Non-Goals

**Goals:**

- El ahorro se ve a los 2 s de guardar, o antes si se saltea (hasta 3 s más si la comparación tarda).
- Todo a 60 cuadros por segundo en un Android barato: solo se animan `transform` y `opacity`.

**Non-Goals:**

- Una ruta propia para el resultado, o volver a abrirlo después de cerrarlo: el detalle ya está en los movimientos.
- Que "atrás" cierre la pantalla: hoy ninguna capa de la app lo hace y conviene resolverlo para todas juntas. El ticket ya está guardado, así que no se pierde nada.
- Sumar colores, letras o curvas: salen de `estilo-nuevo-e-inicio`.

## Decisions

**1. Una sola pantalla con partes que entran solas, no un asistente de tres pasos.** La guía habla de "primero, después, por último". Pedir un toque entre cada parte alarga algo que se repite con cada compra. Las partes entran con 150 ms de diferencia y quedan todas a la vista. Hay un solo botón destacado, "Listo", fijo abajo; el resto son enlaces.

**2. Capa en un portal con `z-[1300]`, no `1500`.** Tiene que tapar la barra de abajo y quedar por debajo del selector de zona. Con el mismo índice gana lo último que se agrega a `body`: la capa va después de la app, y el selector, que se monta al abrirlo, después de la capa. Se descartó subir el `z-index` del selector porque afecta a todas las páginas. Es `role="dialog"` con `aria-modal`, foco inicial en el título, foco devuelto al cerrar y el fondo sin desplazamiento. Escape no la cierra mientras el selector de zona está abierto.

**3. El resultado de los puntos sube a `GastosPage`, atado al id del gasto.** `CargarTicket` deja de guardar el texto y avisa `{ idGasto, texto, suma }`. `GastosPage` lo guarda y decide el único lugar donde se ve: la pantalla del resultado si está abierta para ese gasto; si no, el renglón de `CargarTicket`. El id evita mostrar los puntos de un ticket en el resultado de otro. Un mensaje ya visto en la pantalla no se repite al cerrarla. Se descartó que `TicketRecienLeido` llame a la API: volver a montarlo sumaría dos veces y la suma no puede depender de que la pantalla se vea. El orden y las reglas de `sumarPuntos` no cambian.

**4. La celebración se dispara una vez, con un estado explícito.** Las etapas son `leyendo → esperando → resultado`. Se pasa a `resultado` cuando no se está comparando o a los 3 s. El brillo y la vibración van con la entrada a `resultado`, no con cada cambio de la cifra. Si la comparación llega más tarde, `useNumeroQueCuenta` lleva la cifra al valor nuevo sin brillo. En `esperando` se ve un esqueleto donde va la cifra.

**5. Los puntos no cuentan hacia arriba.** La guía sugiere "números que cuentan" para ahorro y puntos, pero también dice que la única celebración es la del ahorro, y la spec de puntos prohíbe celebrarlos. La línea de puntos entra igual que el resto, con el número fijo.

**6. Barras con HTML y CSS, sin librería.** Son dos o tres valores ya guardados en `gasto.comparacion` (`cara`, `pagado`, `barata`). El largo es `total / máximo`, desde cero, y se anima con `scaleX`. Como los totales suelen parecerse, las barras se van a ver parecidas: es correcto, y el monto va escrito al lado. No se recorta el eje para exagerar la diferencia. Una función pura arma las filas y resuelve el caso de la cadena del ticket repetida, con `esCadenaDelTicket`. Colores de la maqueta: la más cara en índigo claro, tu compra en blanco y la más barata en lima. Debajo, siempre a la vista, "A precio de lista, sin promos": lo que pagaste puede ser menos que tu barra.

**7. La animación de lectura reparte su tiempo.** El paso entre líneas es `min(90 ms, 1.400 ms / líneas animadas)`, con un tope de 14 líneas animadas y 600 ms de cierre. Cuando el resultado está listo, el papel baja en 560 ms con `transform` y los renglones se van con un fundido. Mientras se espera la comparación, el papel ya bajó y arriba se ve el esqueleto. Los tests leen la misma constante de duración total.

**8. Fondo oscuro en los dos modos.** Arriba va el color `panel` pleno, sin el brillo de `panel-oscuro`, y abajo el papel blanco del ticket, también en modo oscuro: un ticket es blanco. Marca el momento como distinto y no hace falta duplicar la paleta. Sin vidrio esmerilado, que la guía reserva a la barra.

**9. La maqueta manda en lo visual.** Se copian de `docs/maquetas/estilo/index.html` medidas, textos, orden y tiempos, no el código. No hace falta copiar piezas de 21st.dev. Los productos, montos y puntos de la maqueta son de ejemplo.

**10. Motion para la secuencia, en el mismo trozo diferido que el resultado.** Se carga al tocar Escanear, así ya está cuando se guarda. Si no llegó, el resultado se muestra sin animar. La cifra sigue con `useNumeroQueCuenta`.

## Risks / Trade-offs

- [La pantalla completa molesta a quien carga varios tickets seguidos] → "Listo" siempre visible sin desplazarse, y la lectura se saltea con un toque.
- [La suma de puntos se mueve de lugar y se rompe algo ya auditado] → no cambian el pedido ni sus condiciones; se agregan tests de los casos de mensaje, cierre temprano y dos tickets seguidos.
- [Los tests y el e2e buscan `region "Ticket leído"`] → pasa a ser un `dialog` con ese nombre; se actualizan en el mismo grupo de tareas.
- [Otra sesión edita `GastosPage.tsx` o `index.css`] → trabajar en un worktree desde `main` y actualizarlo antes de unir.
- [No hay un Android barato para medir] → se mide con la CPU frenada 6 veces en Chrome y se deja anotado que falta el teléfono real.

## Migration Plan

Solo frontend. Se despliega con el resto de la app y se vuelve atrás con la revisión anterior. No hay datos que migrar: la lista de ofertas descartadas por ticket que quedó en `localStorage` se ignora, y la de meses se conserva.
