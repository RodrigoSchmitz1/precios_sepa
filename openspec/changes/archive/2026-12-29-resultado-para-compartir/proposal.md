# Proposal

## Why

Rodrigo decidió el 06-12-2026 que lo crítico es llegar a usuarios sin presupuesto. El informe "Qué valoran los usuarios y DeYappa" dice que lo que hace volver es lo que se hace con otra persona. Lo que más se comparte en un grupo de la familia es el resultado: "la compra sale $ 45.300 en Carrefour y $ 47.900 en Día". Una lista sola se comparte menos.

Hoy Mi compra ya tiene "Compartir lista" (`components/TuLista.tsx`, `utils/compartir.ts`). El texto empieza con "Mi lista del súper · N productos", después pone una sola línea con la más barata ("En Lomas de Zamora, en Carrefour sale $ 45.300") y sigue con todos los productos. Le falta lo que convence:

- contra qué otra cadena se compara y cuánto se ahorra;
- de qué día son los precios y que son datos oficiales;
- y está escrito como una lista, no como un resultado.

El botón está arriba de la tarjeta y no al lado de la cifra.

## What Changes

- **El texto pasa a ser un resultado.** Con zona y al menos una cadena con la lista completa, empieza por la comparación:

  ```
  🛒 Mi compra de 12 productos en Lomas de Zamora:
  • Carrefour $ 45.300 (la más barata)
  • Día $ 47.900 (+$ 2.600)
  • Coto $ 49.100 (+$ 3.800)
  Precios oficiales (SEPA) del domingo 6 de diciembre.
  Mirá la lista y compará en tu zona: <link>
  ```

  - Van hasta 3 cadenas de la zona con la lista completa, de la más barata a la más cara. Son los mismos totales que muestra la pantalla, sin promos bancarias ni de sucursal.
  - Si en la zona falta algún producto, se aclara: "comparando 10 de los 12 productos".
  - Si una sola cadena de la zona tiene todo: "Solo Carrefour tiene todo cerca: $ 45.300".
  - Sin zona, o sin una cadena con todo, queda el texto de hoy, sin nombrar una ganadora.
  - Los productos van después de la comparación, hasta 10, y si hay más se agrega "y N más". El link sigue rearmando la lista entera.
- **La fecha del dato.** "Precios oficiales (SEPA) del <día de la semana> <día> de <mes>" sale de `fecha_datos` de la cotización. Dice "hoy" solo si esa fecha es hoy en la Argentina. Si no hay fecha, la línea dice "Precios oficiales (SEPA)" sin fecha.
- **Un botón al lado de la cifra.** La tarjeta de la cifra ("Tu compra · … · hoy") suma "Mandar el resultado". El botón de arriba sigue, y los dos mandan el mismo texto.
- Todo se arma en el teléfono con la cotización que ya está en pantalla: no hay pedidos nuevos ni consultas a BigQuery.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `compartir`: "Tu lista se puede compartir" pasa a mandar el resultado de la comparación con la fecha del dato.

## Impact

- `utils/compartir.ts`: `textoDeLista` se reemplaza por `textoDelResultado`, una función pura. Se actualizan sus tests.
- `components/TuLista.tsx`: arma los datos (cadenas completas de la zona, productos comparados y `fecha_datos`) y suma el botón en la tarjeta de la cifra.
- El día de la semana sale de `diaDeLaSemana`, que ya usan las promos bancarias.
- Fuera de alcance: una imagen para compartir, la tarjeta del link con totales (necesitaría la zona en el link) y compartir desde otras secciones.
