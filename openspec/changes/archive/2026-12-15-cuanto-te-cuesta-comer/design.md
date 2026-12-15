## Context

- `Anotacion` guarda `origen`, `nombre`, `gramos`, `porcion` y `por100`. No guarda el producto de SEPA ni ningún precio.
- `GET /nutricion/producto/{id}` devuelve `precio_por_kilo` y `cadena`, con la regla `nutricion.precio_base` (la cadena más barata y creíble, de la zona si hay).
- Las frutas y verduras tienen `desperdicio.porcentaje`. Los cortes tienen proteína cruda y cocida (26 de 27 cortes tienen los dos).
- `proteina-que-rinde` cambia `precio_base` para que no use un precio sin respaldo, como el de California.

## Goals / Non-Goals

**Goals:**
- Un costo honesto: lo que se paga, con la fuente a la vista, sin inventar.
- Cero pedidos nuevos a la API más allá del que ya hace "Anotar" para la tabla.

**Non-Goals:**
- Recomendar cambios de alimentos.
- Leer "Tu precio" de los tickets: las líneas de carnicería no se leen, solo el total.
- Costo por sucursal.

## Decisions

### El costo se guarda al anotar
La anotación suma `producto?: string` (el `id_producto` de SEPA) y `costo?: { precio_kg, fuente: "sepa" | "tuyo", cadena? }`. Se guarda al anotar porque el día pasado no debe cambiar cuando cambia un precio, igual que `por100`. Repetir y copiar copian el costo tal cual.
- **Alternativa descartada:** calcular con el precio de hoy. El historial cambiaría solo y no reflejaría lo pagado.

### Tu precio
Va en una clave nueva, `changuito.comidas.tu-precio.v1`, con `{ claveDeAlimento: { precio_kg, fecha } }`. La clave de alimento es la misma que usan los recientes (`origen` más nombre o código). Se carga desde el detalle de la anotación ("¿Cuánto pagaste el kilo?") con un campo de 16 px, y acepta valores entre $ 100 y $ 200.000 el kilo. Si `comidas-en-la-cuenta` está, se respalda como un tipo más.

### Gramos comprados
`gramosComprados(anotacion, alimento)` en `utils/comidas.ts`:
- **fresco con desperdicio:** `gramos / (1 − d)`;
- **corte cocido:** `gramos × prot_cocido / prot_crudo`, si las dos son mayores que 0; si no, los gramos tal cual, y el detalle lo dice;
- **lo demás:** los gramos.

El costo es `precio_kg × gramos_comprados / 1000`.

### Frases
`fraseDelCosto(dia)` y `costoDeLaSemana(dias)` viven en `utils/comidas.ts`. El umbral de "parcial" (menos de la mitad con precio) es una constante. Con cero anotaciones con precio no hay frase de costo. Los montos van en formato `$ 1.234`, sin decimales.

### Precio de SEPA sin unidad de peso
Un producto por unidad, como los huevos por docena, no tiene precio por kilo, así que queda sin costo. Se puede cargar "Tu precio" si lo tiene como producto propio.

## Risks / Trade-offs

- **Pocos precios al principio** → la frase dice "parcial" y no exagera. "Tu precio" se carga una vez por alimento y después vale siempre.
- **El precio de la cadena más barata no es el que pagó el usuario** → el detalle dice "precio de [cadena] en tu zona" y deja reemplazarlo con "Tu precio".
- **La conversión de cocido a crudo con la proteína es aproximada** → es mejor que ignorar la merma de la cocción (de 25% a 35% en la carne), y se aclara en Cómo se calcula.
