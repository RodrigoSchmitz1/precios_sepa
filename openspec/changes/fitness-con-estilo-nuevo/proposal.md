# Fitness con el estilo nuevo

## Why

Fitness es donde la app más parece una plantilla. La primera maqueta (la etiqueta nutricional) gustó en ideas y no en diseño: Rodrigo pidió piezas de diseñadores y el ayudante en movimiento. Se probaron modelos 3D y no gustaron: quiere sus ilustraciones, animadas. Esta versión parte de eso.

## What Changes

La referencia visual es `docs/maquetas/fitness-estilo/` (se abre con un servidor local, no con doble clic).

- **El ayudante es la ilustración de siempre, animada, y sostiene una barra: cada comida le carga un disco**, con su color y un tamaño según sus calorías. Reemplaza al panel con anillo y al dibujo quieto.
- **Se mueve mucho:** saluda, hace pulgar arriba, baila, salta, hace saltos de estrella, revolea la barra, hace sentadillas, trota, se golpea el pecho y muestra los músculos. El gorila ya está en la maqueta; la coneja se suma cuando estén sus cinco ilustraciones.
- **El efecto de la pantalla:** al anotar, el disco entra y golpea, el fondo toma su color, la cifra sube y se hace más gruesa, y el ayudante levanta.
- **Los cinco discos de abajo son los botones para anotar** en cada comida.
- **"Anotar" sube como hoja** con el color de la comida. "Escanear" pasa a llamarse "Código", porque Escanear ya es el botón del ticket.
- **Lo que comiste es un mazo de cartas** con foto; los nutrientes, tres arcos.
- **Progreso y Alimentos** abren con una cifra enorme y color a sangre.

Fuera de alcance:

- Los cálculos, lo guardado, la cuenta, los consejos y sus textos.
- La API, BigQuery y el pipeline.
- Los pasos de "Anotar" por dentro, salvo la hoja y los iconos.
- Rachas nuevas, niveles, insignias o compartir. "Días seguidos" ya existe.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `fitness`: el resumen de Hoy, las acciones rápidas, los momentos y Progreso; se suma la respuesta al anotar.
- `ayudante`: los ayudantes animados, sus movimientos y su lugar en Hoy.

## Impact

- **Frontend:** `pages/FitnessPage.tsx`; `components/fitness/*`; `components/comidas/{Semana,Anotar,FormularioProducto}.tsx`; `components/ayudante/{PanelConAyudante,Mascota}.tsx`; componentes nuevos para la escena, los discos, el mazo y los arcos; una imagen con las piezas de cada ayudante.
- **Dependencias nuevas:** ninguna. La animación es WebGL 2 propio, sin librerías.
- **Código de terceros:** la idea y la física de "3D Barbell Loader Hero" (Emir Albayrak) y el código de "Fan Deck Card" (ham7a311), de 21st.dev. Se conserva el crédito en el código.
- **Letra:** Anybody, de Google Fonts, solo para las cifras de Fitness.
- **Depende de** los grupos 1 y 2 de `estilo-nuevo-e-inicio`, que tienen que estar en un commit.
