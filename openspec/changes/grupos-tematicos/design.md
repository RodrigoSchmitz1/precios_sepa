# Design

## Context

- `api/mismo_producto.py` tiene en memoria un índice por producto con descripción, marca, categoría y precios por cadena. `cotizar_lista(indice, items, cadenas, mayoristas)` responde `POST /mismo-producto/lista`.
- La taxonomía tiene las categorías "Alimento para mascotas" (perros y gatos juntos), "Panales", "Cerveza" y "Vinos y licores".
- `TuMesPage.tsx` ya junta los `id_producto` de las líneas de tickets del mes, llama a `cotizarLista` y pasa los precios a `frasesDelMes`, que usa `compararConPrecios` para decir lo pagado de más.
- `LineaGasto` (`types/index.ts`) guarda `id_producto`, `categoria` e `importe`. Solo las compras con ticket o con compra online tienen líneas; los gastos cargados a mano no.

## Goals / Non-Goals

**Goals:**
- Que el grupo exista como dato confiable, para el usuario hoy y para las marcas después.
- Que el usuario reciba una respuesta sobre su plata sin dar ningún dato nuevo.
- Que sumar un grupo sea editar un JSON y correr sus tests.

**Non-Goals:**
- Página por grupo, "Sumarme", "Tus grupos" en la portada, entrada en el menú y cartel de premios. Vuelven en un change propio cuando haya una marca con un beneficio concreto que mostrar. Ahí, el "¿Querés que las marcas de pañales te ofrezcan premios?" es un consentimiento para algo real.
- Grupos de salud o de dieta (Sin TACC, vegetariano, vegano, proteico). Se descartan por precisión (las palabras de la descripción no alcanzan para decir que algo es apto) y por privacidad (datos sensibles).
- Guardar en el servidor qué grupos compra cada persona, aunque sea agregado. Eso depende del consentimiento de estudios y de señales anónimas, que siguen apagados.

## Decisions

1. **`api/datos/grupos.json`**: una lista de `{id, nombre, icono, categorias[], incluye[], excluye[]}`. `categorias` no puede estar vacía. Las palabras se normalizan igual que en `mismo_producto` (minúsculas, sin tildes).
2. **`api/grupos.py`**:
   - `cargar_grupos()` lee y valida el archivo.
   - `grupos_por_producto(indice) -> dict[id_producto, tuple[str, ...]]` se calcula una vez por `id(indice)` y se guarda, igual que los demás cachés por índice. Solo se guardan los productos con al menos un grupo.
   - `grupos_de(indice, id_producto) -> list[str]`.
3. **`cotizar_lista` suma `grupos`** a cada producto de la respuesta, con `grupos_de`. Es un campo nuevo; la forma del pedido no cambia.
   - Alternativa descartada: un endpoint aparte `/api/grupos?ids=…`. Agrega un pedido más y manda la misma lista de productos dos veces.
   - Alternativa descartada: mandar las reglas al teléfono y clasificar ahí. Duplica la regla en dos lugares.
4. **`loQueComprasSeguido(gastos, hoy, gruposPorProducto, preciosDeZona)`** en `utils/tuMes.ts`, función pura:
   - toma las líneas con `id_producto` de los gastos reales (sin ejemplo);
   - agrupa por grupo y aplica los umbrales: $ 5.000 en el mes y 2 compras en 60 días;
   - compara contra el mismo tramo del mes anterior;
   - para "En <cadena> te salían…" filtra las líneas del grupo y llama a `compararConPrecios`, como hace `frasesDelMes` por rubro;
   - devuelve como máximo 3 grupos.

   Los umbrales van como constantes con nombre al lado de los de las frases.
5. **`TuMesPage`** arma `gruposPorProducto` con la misma respuesta de `cotizarLista` que ya pide; no hay un pedido nuevo. La cotización de hoy cubre los productos del mes. Los del mes anterior se cotizan solo si hace falta el grupo y no vinieron en la cotización del mes: se suman a la misma lista, respetando `MAXIMO_PRODUCTOS`. El bloque va después de las frases del mes, con el estilo de los paneles existentes (`BarraAnimada`, `Indicador`).

## Risks / Trade-offs

- [Pocas personas cumplen los umbrales al principio] → Es aceptable: el bloque no aparece y Tu mes no cambia. Los umbrales se revisan con los tickets de Rodrigo en la tarea de revisión.
- [Un producto mal categorizado en SEPA (un alimento de gato en una línea de perro)] → Las exclusiones por palabra y un test con ejemplos reales. Como el grupo no se usa para afirmar nada sobre el producto, un error cuesta poco.
- [La cotización supera `MAXIMO_PRODUCTOS` en un mes con muchos tickets] → Se priorizan los productos de líneas con más importe; si un grupo queda sin cotizar, se muestra lo gastado sin la comparación.

## Migration Plan

API y frontend juntos en un deploy normal. El campo `grupos` es nuevo, así que un frontend viejo contra la API nueva no cambia. Un frontend nuevo contra la API vieja no muestra el bloque, porque ningún producto trae grupo. Para volver atrás, la revisión anterior.

## Open Questions

- Siguientes grupos por categoría (Mate, Bebé además de pañales, Gaseosas): se suman editando el JSON cuando Rodrigo los elija.
- Cuándo y cómo preguntar por premios de marcas: depende del primer acuerdo con una marca y del consentimiento de estudios.
