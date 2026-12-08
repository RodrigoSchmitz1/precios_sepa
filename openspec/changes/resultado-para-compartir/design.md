# Design

## Context

- `TuLista.tsx` ya tiene todo lo que hace falta. `vista` (de `vistaDeLista`) da `completas` en la zona, ordenables por total. `comparados` (de `productosComparados`) da cuántos productos entran en la comparación, `r.fecha_datos` la fecha de los datos y `rotuloZona(zona)` el nombre de la zona.
- `textoDeLista(items, barata, zona, formatearPesos)` arma el texto de hoy, y `BotonCompartir` pide los datos al tocar.
- Regla vigente (spec `tu-lista`): sin zona, Mi compra no nombra una cadena ganadora. El texto la respeta.

## Goals / Non-Goals

**Goals:** que el mensaje se entienda sin abrir el link, que diga la fecha del dato y que salga de lo que ya está en pantalla.

**Non-Goals:** imagen para compartir, tarjeta del link con precios y promos en el total.

## Decisions

### D1. Una función pura con todo lo que dice el mensaje
`textoDelResultado({ items, zona, completas, comparados, fecha, hoy, formatearPesos })` devuelve el texto, y la reemplaza a `textoDeLista`, que no queda viva. Así se testea sin montar la página y la regla vive en un solo lugar. `completas` llega ya filtrada a la zona, y la función la ordena con la misma regla que `cifraDeLista`: total y, si empata, nombre. La primera de ese orden es la misma cadena que nombra la cifra.

### D2. Sin promos en el mensaje
Los totales del mensaje son los de góndola. La promo bancaria depende de las tarjetas de quien comparte, y la de sucursal, de dónde vive: a quien recibe el mensaje no le sirven, y mezclarlas cambiaría la cadena ganadora según quién comparte. La cifra de la pantalla puede ser "con tu tarjeta". El mensaje no la repite y nombra igual a la más barata en góndola.

### D3. La fecha
Se reusan `fechaEnPalabras` y `diaDeLaSemana` (`utils/promosBancarias.ts`, que arma la fecha con `Date.UTC` a partir de los números y no parsea el texto). Así el día de la semana tiene una sola regla. "De hoy" solo si `fecha === hoyEnArgentina()`. Sin `fecha_datos`, por una versión vieja de la API, la línea queda sin fecha.

### D4. Los dos botones
"Compartir lista" queda arriba, como hoy. La tarjeta de la cifra suma "Mandar el resultado" en las dos variantes que tiene: sin tarjeta y con tarjeta. Los dos usan la misma función `datosParaCompartir()` dentro de `TuLista`.

## Risks / Trade-offs

- **Mensaje largo con muchos productos:** se corta en 10 y se agrega "y N más".
- **El total con tu tarjeta difiere del mensaje:** es a propósito (D2). En pantalla siguen visibles los dos números, con y sin promo.
