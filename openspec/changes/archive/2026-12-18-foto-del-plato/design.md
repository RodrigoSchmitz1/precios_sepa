## Context

- **Bases de Mis comidas, todas del USDA (dominio público):**
  - `cortes.json`: 27 cortes, crudos y cocidos;
  - `frutas_y_verduras.json`: 48 alimentos con unidades y desperdicio;
  - los productos del súper con tabla de Open Food Facts;
  - los productos propios del teléfono.

  Faltan los platos: milanesa, fideos, arroz cocido, puré, empanada, pizza.
- La lectura de tickets usa Gemini (`gemini-3.5-flash-lite`, fijo en `modelos.py`), con fotos en base64 achicadas en el teléfono, `tickets.Topes` (20 por hora por IP, 2.000 por día) y el interruptor `FOTOS_DE_TICKETS`, hoy apagado en producción. `foto-de-la-tabla-nutricional` arma el mismo camino para la tabla del envase.
- Estimar porciones desde una foto es difícil incluso para modelos grandes: la profundidad y el tamaño del plato no se ven. Lo que sale bien es reconocer qué hay; los gramos son la parte débil.

## Goals / Non-Goals

**Goals:**
- Anotar un plato común en menos de 15 segundos, revisión incluida.
- Que ningún valor nutricional venga del modelo.

**Non-Goals:**
- Envasados (escáner), bebidas y restos en el plato.
- Recetas caseras con ingredientes medidos: eso lo cubren las comidas guardadas.

## Decisions

### El modelo elige de un catálogo cerrado
El prompt manda la lista de alimentos que conocemos (unos 150, con clave y nombre: cortes, frutas y verduras, platos) y pide un JSON con las partes:
- `clave` del catálogo, o `null` con un `nombre` libre;
- `estado`: crudo o cocido;
- `gramos` estimados;
- `por100` (kcal, proteínas, hidratos y grasas cada 100 g), solo si la clave es `null`;
- `confianza`: alta, media o baja.

`limpiar_plato(crudo, catalogo)`:
- descarta las claves que no existen;
- limita los gramos a entre 5 y 1.000 por parte;
- limita el plato a 8 partes;
- si la clave es `null`, conserva `por100` como `estimado` solo si los cuatro valores son números realistas y pasan `nutricion.tabla_valida`; si no, la parte queda sin valores;
- arma la respuesta solo con esos campos.

Los productos del súper y los propios no entran al catálogo del prompt. Si el usuario quiere uno, lo cambia con el buscador.
- **Decisión de Rodrigo (15-12):** lo que no está en las bases se registra igual con una estimación de la IA, para que la foto siempre anote algo. La honestidad se sostiene con la marca: origen `estimado`, aviso "la IA estimó estos valores", valores editables y la fuente dice "estimado por una IA", nunca "valor de referencia". Lo que sí está en las bases ignora lo que diga el modelo.
- **Alternativa descartada (primera versión):** dejar la parte "sin valores". Obligaba a elegir a mano un alimento y la foto no resolvía platos fuera de la base.

### Base de platos
`orquestacion/scripts/armar_platos.py` arma `api/datos/platos.json` con la misma forma que `frutas_y_verduras.json`: clave, nombre, grupo "Platos", valores cada 100 g, unidades como "1 plato" o "1 porción" y `fdc`. Los valores salen de FoodData Central: SR Legacy o FNDDS (Survey), los dos de dominio público.
- **Lista inicial, de unos 30 platos:** milanesa de carne y de pollo (fritas y al horno), fideos cocidos, fideos con salsa de tomate, arroz blanco cocido, arroz integral cocido, puré de papas, papas fritas, papas al horno, empanada de carne, pizza de muzzarella, tarta de verdura, ñoquis, ravioles, lentejas cocidas, garbanzos cocidos, huevo duro, huevo frito, tortilla de papas, ensalada mixta, hamburguesa, pan francés, tostadas, medialuna, polenta, guiso de lentejas, choripán, sándwich de miga y canelones.
- **Control:** cada plato se compara contra la UNLu (solo para comparar, por su licencia) y se anota en el script. Un plato del USDA que se aleje mucho de la receta argentina lleva nota o queda afuera.

`nutricion_frescos.py` pasa a servir también `/nutricion/platos`, con la misma validación, y el buscador de Mis comidas los suma.

### El endpoint y los topes
`POST /nutricion/leer-plato` recibe una foto, con los mismos límites que los tickets y la tabla. Usa el mismo interruptor y el mismo objeto de topes: el costo de Gemini es uno solo. Prueba primero con el modelo fijo de siempre. Si en las 10 fotos de prueba reconoce mal, se evalúa un modelo más grande, con su precio a la vista y el OK de Rodrigo.

### En el teléfono
`FotoDelPlato.tsx` muestra:
- el aviso de estimación;
- la lista de partes, cada una con nombre, gramos editables, kcal, proteínas y un ícono si la confianza es baja;
- el total;
- "Anotar todo" en el momento propuesto.

Las partes "sin valores" quedan arriba, marcadas, con "Elegir qué es" y "Sacar". Las anotaciones llevan `desde: "foto"`, un campo opcional nuevo.

### Tests sin red
`PLATO_FALSO=milanesa|desconocido|vacio` sirve lecturas de `fixtures/platos/`, como `TICKET_FALSO`.

## Risks / Trade-offs

- **Gramos mal estimados** → el aviso lo dice, los gramos se editan antes de anotar y la porción típica de la base sirve de referencia. Se mide el error en 10 fotos con la comida pesada y se anota en `docs/DECISIONES.md`.
- **Platos que el USDA no tiene igual** (milanesa a la napolitana, sorrentinos) → el modelo elige el más parecido y el usuario lo cambia. Cada plato que falte se suma a la base después.
- **Costo de Gemini** → topes compartidos. Si se usa mucho, el tope del día llega antes para tickets y tablas. Se mira el uso y se ajusta.
- **Fotos con personas** → la foto no se guarda y la respuesta solo trae las partes.
