## Context

- `foto_del_plato.py` hace un pedido a `gemini-3.5-flash-lite` con la foto y el catálogo (cortes, frutas y verduras, 85 platos). Devuelve partes con clave, estado, gramos y confianza. Para lo que no está en el catálogo, la IA estima los valores (origen `estimado`, por decisión de Rodrigo del 15-12).
- `FOTOS_DE_TICKETS` está apagado hasta que Rodrigo decida pagar Gemini.
- Solo se probó con `PLATO_FALSO`. Faltan las 10 fotos reales del change anterior.
- Lo que dice la evidencia, investigada el 16-12:
  - Con una foto sola, los modelos generales erraron de 30% a 65% en calorías en estudios con comida pesada (52 y 195 platos), y se quedan cortos más seguido con porciones grandes.
  - Con la lista de ingredientes, el error bajó a 13,9%.
  - Las preguntas de seguimiento subieron el reconocimiento de partes de 0,86 a 0,98 (Plato, 2025).
  - Lo invisible (aceite, aderezo) sigue siendo el error más difícil.

## Goals / Non-Goals

**Goals:**
- Bajar el error de calorías por plato del banco de 30 fotos, medido antes y después.
- Que corregir sea más rápido que buscar de cero.

**Non-Goals:**
- Medir volumen con la cámara de profundidad: no hay acceso desde la web.
- Varias fotos del mismo plato.
- Reconocer bebidas.

## Decisions

### Un pedido con contexto, y un segundo solo si hace falta
1. **`leer`**: foto, texto opcional, catálogo con porción típica, y la instrucción de usar como escala un plato playo de unos 26 cm y los cubiertos. Devuelve partes y hasta 3 `preguntas` (`{id, texto, opciones: [{etiqueta, efecto}]}`) con efectos cerrados: `estado`, `factor_gramos` o `sumar` con clave y gramos.
2. **Las respuestas a las preguntas** se aplican en el teléfono, sin otro pedido, porque los efectos son cerrados y conocidos.
3. **`corregir`**: un pedido solo de texto, con las partes actuales en JSON y la frase. Devuelve las partes nuevas con el mismo formato y la misma limpieza. Sin imagen, es varias veces más barato que leer.

Solo texto es `leer` sin imagen.

### Escala con porciones
El catálogo del prompt pasa de `clave: nombre` a `clave: nombre (porción típica N g)`. Las porciones salen de las unidades de las bases ("1 plato", "1 porción", "1 mediana"). Le da al modelo un ancla en gramos en vez de adivinar desde cero.

### Tus comidas de siempre y tus porciones, en el teléfono
- **Comidas de siempre:** `coincidenciaDeSiempre(partes, guardadas, dias)` compara los conjuntos de claves con las comidas guardadas y con las combinaciones repetidas 3 veces en 30 días.
- **Porciones:** `factoresDePorcion` guarda en `changuito.comidas.porciones.v1` las últimas 10 razones `confirmados / estimados` por clave, y usa la mediana con un tope de 0,5 a 2. Viaja con la cuenta, como un tipo más del espacio personal.

Nada de esto va a Gemini: no hace falta mandarle el historial de comidas.

### El banco de prueba
`orquestacion/scripts/medir_fotos_del_plato.py` lee una carpeta local (`datos_privados/platos/`, ignorada por git) con `foto.jpg` y `pesado.json` (partes y gramos reales) por plato. Corre `leer` contra uno o varios modelos y escribe:
- el error absoluto medio de calorías y de gramos por parte;
- las partes reconocidas;
- el costo en tokens.

El resultado se anota en `docs/DECISIONES.md`. Con eso Rodrigo decide el modelo y si prende la función.
- **Alternativa descartada:** medir con fotos públicas. No tienen el peso real, y las fotos de Rodrigo son las de la comida argentina que importa.

## Risks / Trade-offs

- **Las preguntas agregan un paso** → son como mucho 3, se saltean, y solo aparecen si cambian bastante las calorías. El prompt pide no preguntar lo que se ve.
- **Costo de dos pedidos** → la corrección es solo texto, y el banco mide el costo real antes de prender nada.
- **El factor personal puede empeorar** si el usuario corrige al azar → el tope de 0,5 a 2 y la mediana de 10 lo amortiguan, y se dice "ajustado a tus porciones" para que se note.
- **Las fotos de Rodrigo son privadas** → nunca entran al repo. El `.gitignore` y un test lo cuidan.
