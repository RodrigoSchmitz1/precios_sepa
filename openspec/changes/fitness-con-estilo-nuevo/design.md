# Diseño

## Context

- La maqueta manda en lo visual. Si omite un dato o una acción que hoy existe, manda el código actual.
- `Hoy.tsx` (725 líneas) tiene el estado del día, `repetir`, `deshacer`, el dictado, `Renglon` y `FormularioMetas`. Esa lógica no cambia.
- `PanelConAyudante` ubica al ayudante, su globo y el festejo que dispara `EVENTO_ANOTADO`.
- Una anotación guarda `producto` o `codigo` si es del súper. Cortes, frutas, verduras y platos no tienen foto.

## Goals / Non-Goals

**Goals:** que Hoy sea inconfundible y dé gusto usarla; que siga andando en un Android barato; que no se pierda ninguna función.

**Non-Goals:** cambiar cálculos, guardado, consejos o API.

## Decisions

**1. La barra es el gráfico.** Un disco por comida, más grande cuantas más calorías. La última comida anotada va afuera y le da color al fondo. La cifra pasa de fina a gruesa según el avance contra la meta; sin meta, se usa un grosor fijo. Se descartaron el anillo y la etiqueta.

**2. De dónde sale cada pieza.** La barra (resorte, flexión, polvo, ola de color, letra que engorda) sale de la de Emir Albayrak, redibujada con la línea de las ilustraciones; el mazo, de ham7a311. Los arcos, las barras de la semana y la curva del peso son propios, con la estructura de "Vitals Widget", "Mini Chart" y "Peak Chart". No se piden esas copias salvo que haga falta: son dos por día.

**3. El ayudante es una marioneta hecha con las ilustraciones.** `recortar-gorila.cjs` y `recortar-coneja.cjs` toman las imágenes de `docs/maquetas/ayudantes-originales/`, sacan el fondo, cortan las piezas y completan lo que tapaba otra parte. `marioneta.js` las dobla con mallas de dos huesos. Hay dos dibujos de brazos y dos de piernas en el gorila, y hasta tres vistas de la cabeza: se cambia de uno a otro cuando la pose coincide. No se dibuja ni se modela nada nuevo del personaje. Se descartó el 3D: no gustó y era lento.

**3b. Movimientos.** Cada uno es una función corta en `GESTOS` que dice dónde van manos, pies, cintura y cabeza. En reposo el ayudante respira y cambia de pierna; cada 0,9 a 2,4 s hace un movimiento al azar, sin repetir el último. Para los que necesitan las manos, apoya la barra y la vuelve a levantar. Anotar, "Levantar" y los toques interrumpen el movimiento.

**4. Peso y respaldo.** Las piezas del gorila pesan unos 300 KB y se bajan al abrir Hoy, solo las del ayudante elegido. Mientras bajan se ve el dibujo actual en el mismo lugar; si no hay WebGL 2 o falla la descarga, se queda el dibujo.

**5. Fluidez, condición para salir.** Medido en la maqueta con la CPU frenada 6 veces: 60 cuadros por segundo en movimiento, un pico de 50 ms al anotar y 2 s hasta que aparece. En la app no puede empeorar, y falta comprobarlo en un Android barato real.

**5b. Un motor, dos cuerpos.** Las medidas de cada uno están en `PERSONAJES`. Los movimientos se escriben una vez, con las medidas del gorila, y `lleva` los pasa al otro cuerpo. La coneja tiene rodillas, orejas y cola que se mueven con retraso, y parpadea. No tiene dibujo de cabeza de frente, así que mira a los dos lados. Sus piezas pesan unos 120 KB.

**6. Guardar primero.** La anotación se guarda antes de cualquier movimiento. Color y cifra cambian cuando el disco golpea, con un tope de 1,1 s por si la animación no corre. Al salir de Hoy se libera la escena.

**7. "Levantar" es un gusto.** No suma puntos ni desbloquea nada. Al llegar a la meta el ayudante levanta solo. Pasarse no cambia de color ni reta: dice "Te pasaste por 150 kcal".

**8. Los discos de abajo son botones.** Vacío, un "+"; con comidas, sus calorías. Abren la hoja de esa comida. Dentro de la hoja están Buscar, Código, Hablar y Del súper. "Repetir ayer" va debajo de los discos y solo si ayer tiene anotaciones. Lo que no tiene momento va en un disco gris, sin botón.

**9. El mazo.** Una carta por alimento, la última arriba; se desliza o se usan las flechas. Tocar la carta abre en la hoja gramos, precio, costo, estado, nota, fuente, copiar a hoy y borrar. "Ver todo" muestra la lista, para corregir varias sin pasar cartas. Sin foto va un icono grande sobre el color de la comida.

**10. Color y contraste.** Desayuno amarillo, Almuerzo coral, Merienda rosa, Cena violeta sobre fondo violeta oscuro, Colación verde. Texto oscuro en los claros y blanco en Cena, con 4,5:1 o más. El lima sigue siendo solo del ahorro.

**11. El ayudante sigue hablando.** Tocarlo lo hace moverse y abre su globo; tocar el globo abre la hoja de siempre. Arrastrar lo inclina. El globo sale al costado de la cabeza, sin tapar la cifra. Sin mascota, la barra queda sola en el piso.

**12. Trabajar aparte.** Worktree propio desde el commit con los grupos 1 y 2 de `estilo-nuevo-e-inicio`. No toca `index.css`, `index.html`, `secciones.ts`, `Layout`, `BarraCelular`, `MenuMas`, `FotoProducto` ni `components/portada`. La letra se carga desde Fitness. `DECISIONES.md`, al final, después de unir.

## Risks / Trade-offs

- **Batería y calor** → nada fuera de pantalla, y tras 60 s sin tocar deja los movimientos grandes y solo respira.
- **Es un segundo tipo de letra para cifras** → solo en Fitness; el resto usa `cifra`.
- **El color cambia mucho durante el día** → cada comida tiene siempre el mismo, y se repite en su disco y sus cartas.
- **La licencia de las piezas de 21st** → confirmada el 22-12 en la página de cada una: las dos son MIT. "3D Barbell Loader Hero", Emirhan Albayrak, https://21st.dev/@emiralbayrak038/components/barbell-loader; "Fan Deck Card", ham7a311, https://21st.dev/@ham7a311/components/fan-deck-card.

## Migration Plan

Solo frontend, sin datos que migrar. Volver atrás es revertir el commit.

## Open Questions

Ninguna.
