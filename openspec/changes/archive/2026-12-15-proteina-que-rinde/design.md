## Context

- **El ranking.** `RANKINGS["proteina"] = ("proteinas", 10, 5)`: solo pide 5 g cada 100 g. El ranking de producción del 15-12 (1.515 productos comparados) tenía en el top 20 a harinas, fideos, arroz y galletitas, entre el 8% y el 16% de calorías desde la proteína. Solo la soja texturizada (56%) y el poroto de soja (37%) pasan el 20%.
- **El umbral.** En `nutricion.json` hay 4.316 tablas con 5 g o más de proteína: 1.733 pasan el 15%, 1.311 el 20% y 1.091 el 25%. Con 20% entran huevo (34%), lentejas (27%), quesos (alrededor de 27%) y leche en polvo (21%). Quedan afuera maní (18%), avena (13%) y pan (14%).
- **El precio.** `mart_mismo_producto` arma `precio_referencia` solo con 3 empresas o más. Con menos, `precio_en_rango` es verdadero para todos. El arroz Lucchetti parboil de 500 g (7790070411822) tiene California a $ 190 con 7 sucursales y La Agrícola Regional a $ 1.320. `extremos_respaldados` es falso, pero ni Nutrición ni el costo lo miran.

## Goals / Non-Goals

**Goals:**
- Que el ranking de proteína sirva para quien busca proteína.
- Que un error de carga con una sola empresa para comparar no llegue a ningún titular.

**Non-Goals:**
- Cambiar la regla con tres empresas o más.
- Rankings nuevos, como proteína por caloría o proteína limpia sin azúcar.

## Decisions

### Proteína densa como regla del ranking
`RANKINGS` suma un cuarto valor, la proporción mínima de calorías: 0,20 para proteína y `None` para kcal y fibra. Vive en `nutricion.py` y viaja en `umbrales`, así la página lo explica con el mismo número. Se aplica en el ranking y no en las alternativas: "más proteína por el mismo precio" sigue comparando dentro de la categoría, y ahí una harina con más proteína que otra está bien.
- **Alternativa descartada:** ordenar por precio de 10 g de proteína dentro de 100 kcal. Es más difícil de explicar en una frase.

### El arreglo va en el mart y no en Nutrición
El problema no es de Nutrición: la brecha de Mismo producto también dice 594% para ese arroz. Va en la regla de credibilidad, una sola vez.
- En `referencia`, con exactamente 2 empresas, se agrega el precio más alto de las dos (`precio_de_la_otra`).
- En `en_rango`, el precio más bajo queda fuera de rango si es menor que `precio_de_la_otra × piso`.
- La confirmación entre empresas (`coincidencias`) sigue igual: con dos empresas no hay una tercera que confirme.

Se marca el más bajo, y no los dos, porque el daño de un error está en el "más barato": un precio alto mal cargado solo queda último. El piso es el mismo `mismo_producto_piso_creible`, sin umbral nuevo.

### Medir antes de cambiar
Antes de tocar el mart se cuenta, sobre el índice que la API ya tiene en memoria, cuántos productos tienen exactamente dos empresas con una diferencia mayor al piso. Se miran 20 a mano para ver si son errores, y el resultado se anota en `docs/DECISIONES.md`, como se hizo con la confirmación del 23-09.

## Risks / Trade-offs

- Un precio bajo real con solo dos empresas, como una liquidación, queda sin verificar → se sigue viendo marcado, no se borra, y la medición previa dice cuántos casos hay.
- Menos productos en el ranking de proteína → quedan unos 1.300 con tabla, de sobra para 20 filas por zona. La página dice cuántos se compararon.
- El cambio del mart mueve números de otras secciones (Mismo producto, más barato) → los tests de dbt y el recorrido lo cubren, y se mira la primera corrida del pipeline.
