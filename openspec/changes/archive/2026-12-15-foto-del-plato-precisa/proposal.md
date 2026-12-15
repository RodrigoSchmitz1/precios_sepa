## Why

La foto del plato ya reconoce las partes y estima gramos en un solo pedido, sin contexto. Con eso falla en lo mismo que fallan todas las apps de este tipo:
- **Los gramos.** Los estudios con comida pesada miden errores de 30% a 65% por plato cuando solo hay una foto. En un estudio de 2025 con 195 platos, el error bajó de 30,5% a 13,9% cuando el modelo tuvo además la lista de ingredientes.
- **Lo que no se ve**: el aceite, el aderezo, la manteca. Las apps tienden a quedarse cortas.

Las apps que mejor lo resuelven (Nutrola, Welmi, el sistema Plato de 2025) suman tres cosas: el usuario cuenta con palabras qué comió, la app hace dos o tres preguntas de aclaración, y el resultado se corrige con una frase ("comí la mitad"). Changuito además conoce las comidas de siempre de cada usuario, y eso ninguna app de fotos lo usa.

## What Changes

- **Contalo con palabras**: un campo opcional junto a la foto ("milanesa napolitana con fritas, la mitad"), y la posibilidad de anotar solo con el texto, sin foto.
- **Preguntas de aclaración**: hasta 3, con respuestas en botones. Por ejemplo, "¿La milanesa es frita o al horno?" o "¿La ensalada tiene aceite? Nada / 1 cucharada / 2 cucharadas". Lo invisible pasa a ser una parte más, como el aceite.
- **Corregir con palabras**: en el resultado, "¿Qué cambio?" recalcula con una frase ("era arroz integral", "comí la mitad del puré"), sin otra foto.
- **Tus comidas de siempre**: si las partes coinciden con una comida guardada o frecuente, ofrece "¿Es tu Milanesa con puré? 220 g y 180 g, como siempre".
- **Tus porciones**: la app aprende cuánto corrige cada usuario los gramos de cada alimento y ajusta las estimaciones siguientes, con aviso.
- **Mejor escala**: el modelo recibe la porción típica de cada alimento del catálogo y usa el plato y los cubiertos como medida.
- **Medir con comida pesada**: un banco de 30 fotos de Rodrigo con la comida pesada. Un script mide el error de cada versión y cada modelo, y con eso se elige el modelo y se decide prender la función.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `registro-de-comidas`: la foto del plato suma palabras, preguntas, corrección, comidas de siempre y porciones aprendidas.

## Impact

- API: `foto_del_plato.py` (prompt con porciones y escala, preguntas, texto), un endpoint nuevo `POST /nutricion/corregir-plato` (solo texto, sin foto) y sus tests con lecturas falsas.
- Frontend: `FotoDelPlato.tsx` (campo de texto, preguntas, "¿Qué cambio?", sugerencia de comida de siempre) y `utils/comidas.ts` (porciones aprendidas).
- Datos: `orquestacion/scripts/medir_fotos_del_plato.py`. Las fotos del banco quedan fuera del repo, que es público, en una carpeta local ignorada por git.
- Costo: hasta dos pedidos a Gemini por plato (la foto y, si hace falta, una corrección solo de texto, más barata). Comparten topes con tickets y tablas. `FOTOS_DE_TICKETS` sigue apagado hasta que Rodrigo decida pagar Gemini.
- Depende de que `foto-del-plato` esté archivado.
