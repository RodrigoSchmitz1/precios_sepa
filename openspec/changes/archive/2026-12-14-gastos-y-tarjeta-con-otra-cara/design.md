# Design

## Context

- Mis gastos (`GastosPage.tsx`, unas 30 piezas en `components/gastos/`) y Tarjeta (`TarjetaPage.tsx`, `components/tarjeta/`) usan tarjetas blancas, un recuadro `fondo-marca` y barras con clases de Tailwind. Se revisaron en producción a 375 px el 12-12-2026.
- Los gráficos ya son SVG propios (`GraficosDelMes`) y no hay biblioteca de gráficos. El bundle principal pesa 153 KB.
- Regla del proyecto: frase y gráfico, sin párrafos. Celular primero (375-414 px, Safari y Chrome).
- Los gastos y las tarjetas viven en el teléfono (localStorage) y, con cuenta, se sincronizan. Este change no toca datos.

## Goals / Non-Goals

**Goals:**
- Un set chico de piezas reutilizables (`PanelPrincipal`, `Indicador`, `CifraAnimada`, `AnilloDeProgreso`, `BarraAnimada`, `Esqueleto`, `BloquePlegado`) en `components/paneles/`, que usan Mis gastos y Tarjeta y después Socios fundadores.
- Que las dos pantallas se vean como de la misma app.

**Non-Goals:**
- Cambiar cálculos (presupuesto, ahorro, reintegros, cuotas): solo cómo se muestran.
- Un modo oscuro de toda la app: el panel oscuro es un acento, no un tema.
- Bibliotecas de animación o de gráficos.

## Decisions

1. **Animaciones con CSS y `requestAnimationFrame`, sin bibliotecas.** Las barras crecen con `transform: scaleX` y `transition`. `CifraAnimada` cuenta con `requestAnimationFrame` durante 800 ms (con easing). Las dos miran `matchMedia('(prefers-reduced-motion: reduce)')` mediante un hook `useMovimientoReducido`.
   - Alternativa descartada: framer-motion. Suma unos 30 KB y el bundle ya pasa los 150 KB.
2. **Entrar en pantalla con `IntersectionObserver`.** Un hook `useAlVerse` dispara la animación una sola vez por sesión (marca en `sessionStorage` por bloque), así volver a la pantalla no repite el show.
3. **Panel oscuro como utilidad de Tailwind 4** (`@utility panel-oscuro`, junto a `fondo-marca`): un fondo índigo muy oscuro con un brillo radial y un borde sutil. El texto usa tokens con contraste AA comprobado.
4. **Bloques plegados por regla, no a mano.** Cada bloque de Mis gastos exporta un `tieneDatos(gastos, …)` puro. `GastosPage` ordena con una lista fija y manda al final, como `BloquePlegado`, los que dan falso. Así el orden de la spec vive en un solo lugar y se prueba con un test.
5. **Tarjeta dibujada en SVG/CSS.** Proporción 85,6 × 54 (tarjeta real), gradiente distinto por tarjeta tomado de una paleta fija según el índice, sin logos de bancos ni de redes de pago. El carrusel usa `scroll-snap-type: x mandatory`, sin biblioteca.
6. **"Ticket leído" sobre `TicketGuardado`.** Lista con `animation-delay` escalonado (como mucho 40 líneas animadas, el resto aparece junto) y una marca para las líneas con `vinculo` distinto de `ninguno`. Se puede saltear con un toque.

## Risks / Trade-offs

- [Animaciones lentas en Android de gama baja] → Solo `transform` y `opacity`, nunca `width` ni `height`. Probar con CPU ×4 en las herramientas del navegador.
- [Tests que leen textos viejos] → Actualizarlos en el mismo grupo de tareas que cambia cada texto.
- [El panel oscuro desentona con el resto blanco] → Se limita a la cabecera de las pantallas personales. Si no convence en las capturas, se cambia el token, no la estructura.

## Migration Plan

Solo frontend. Deploy normal; para volver atrás, desplegar la revisión anterior.
