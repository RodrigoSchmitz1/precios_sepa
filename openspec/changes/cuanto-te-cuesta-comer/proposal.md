## Why

Ninguna app de comidas sabe lo que cuesta lo que comés, y Changuito sí: tiene los precios de SEPA y tus tickets. Saber cuánto te cuesta comer, y cuánto te cuesta la proteína, es algo que ni Fitia ni MyFitnessPal pueden mostrar. Une las dos mitades de la app, la plata y la comida, y es el primer paso hacia "la compra más barata que cumple tu dieta".

## What Changes

- Cada anotación lleva su costo cuando hay precio:
  - **Productos del súper**: el precio por kilo de la cadena más barata y creíble de tu zona, el mismo de Nutrición por peso, guardado el día que se anota.
  - **Cortes, frutas, verduras y productos propios**: "Tu precio", el precio por kilo que el usuario pagó. Se carga una vez y se recuerda por alimento.
- El costo cuenta lo que se compra y no solo lo que se come: en la fruta se suma la cáscara (el desperdicio de la base), y en la carne cocida, el peso crudo, calculado con la proteína, que no se pierde al cocinar.
- El día dice en una frase cuánto costó comer, con cuántas anotaciones tienen precio. Suma el costo de 10 g de proteína del día y lo que más pesó en la plata.
- En la semana, el costo promedio por día.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `registro-de-comidas`: costo por anotación, "Tu precio" para lo que no está en SEPA y el costo del día y de la semana.

## Impact

- Frontend: `utils/comidas.ts` (costo, gramos comprados, frases), `utils/comidasGuardadas.ts` (campo `costo` y "Tu precio" por alimento), `ComidasPage.tsx` y `Anotar.tsx`.
- API: nada nuevo. `GET /nutricion/producto/{id}` ya da `precio_por_kilo` y la cadena de la zona.
- Depende de `proteina-que-rinde` para que el precio de SEPA no sea uno sin respaldo, y de `comidas-de-todos-los-dias` para la semana. Si se implementa antes, la semana queda para después.
- Sin BigQuery y sin costo.
- Fuera de alcance: recomendar cambios ("con pollo ahorrás"), la compra para la dieta, y leer "Tu precio" de los tickets.
