# Design

## Context

- `api/mismo_producto.py` tiene en memoria un índice por producto, con descripción, marca, categoría, precios por cadena y palabras normalizadas, y ya resuelve búsquedas y listas sin BigQuery.
- El índice del mapa (`_indice_mapa()`) tiene las promos del día por sucursal y arma la vidriera.
- La taxonomía tiene "Alimento para mascotas" (perros y gatos juntos), "Panales", "Cerveza" y "Vinos y licores". No hay categoría para Sin TACC, vegetariano ni proteico: hay que ir por descripción.
- Las descripciones de SEPA vienen cortadas y en mayúsculas ("GALLETITAS ARROZ S/TACC 100G").
- Avisos de oferta (`avisos-de-oferta`) ya permite vigilar productos.

## Goals / Non-Goals

**Goals:**
- Grupos útiles el día uno con lo que ya hay en memoria.
- Que agregar o ajustar un grupo sea editar un JSON y correr sus tests.

**Non-Goals:**
- Contador de miembros, muro o comentarios: necesitan servidor y moderación. Van después de abrir las cuentas.
- Marcas, premios o concursos dentro del grupo.
- Clasificar productos con Gemini para Sin TACC o veganos: cuesta y puede afirmar de más. Queda como evolución, con la lista oficial de ANMAT de alimentos libres de gluten.

## Decisions

1. **`api/datos/grupos.json`** con `id`, `nombre`, `icono`, `metodo`, `categorias[]`, `incluye[]`, `excluye[]` y `aclaracion`. Las palabras se normalizan igual que en `mismo_producto` (minúsculas, sin tildes), y `incluye` admite variantes con barra y puntos (`s/tacc`, `sin t.a.c.c`) mediante una normalización que saca puntos y barras antes de comparar.
2. **`api/grupos.py`**: `productos_del_grupo(indice, grupo)` se calcula una vez por `id(indice)` y por grupo, y se guarda. La página pide `GET /api/grupos/{id}?latitud&longitud` y la API ordena por precio por unidad en las cadenas de la zona (las de `/zonas`, como Tu lista) y cruza con las promos cerca del índice del mapa por `id_producto`.
   - Alternativa descartada: un mart nuevo en dbt. Agrega corridas y cuota para algo que ya está en memoria.
3. **Palabras iniciales**, que se afinan con muestras reales en la tarea 1.3:
   - Sin TACC: `sin tacc`, `s/tacc`, `sin gluten`, `libre de gluten`, `apto celiaco`.
   - Vegetariano y vegano: `vegano`, `vegan`, `vegetal`, `plant based`, `tofu`, `seitan`, `notco`, `not milk`, `hamburguesa de soja`, `medallon de lentejas`, `medallon de garbanzos`.
   - Proteico y bajo en calorías: `protein`, `proteina`, `alto en proteinas`, `light`, `0%`, `cero azucar`, `sin azucar agregada`, `zero`.
   - Perros: categoría Alimento para mascotas; incluye `perro`, `dog`, `canin`, `cachorro`; excluye `gato`, `cat`, `felin`.
   - Vino: categoría Vinos y licores; incluye `vino`, `malbec`, `cabernet`, `torrontes`, `syrah`, `blend`, `espumante`, `champagne`; excluye `licor`, `fernet`, `whisky`, `vodka`, `gin`, `ron`, `aperitivo`.
4. **Sumarse = `changuito.grupos.v1`** en `localStorage`, con un arreglo de ids. Con cuenta, se suma al espacio sincronizado como lista (gana la unión). No hay endpoint de "sumarse": el servidor no sabe quién está en qué grupo hasta que exista el consentimiento correspondiente.
5. **Rutas diferidas** `/grupos` y `/grupos/:id`, como las demás secciones fuera de la barra.

## Risks / Trade-offs

- [Falsos positivos por descripción ("0%" en un yogur que no es light, "vegetal" en un aceite)] → Una tarea revisa 50 productos por grupo y ajusta las exclusiones. Un test fija ejemplos buenos y malos. La aclaración de precisión queda visible.
- [Responsabilidad con celíacos] → Nunca decir "apto". Decir "su descripción dice sin TACC" y recomendar el logo oficial. Es un requirement.
- [Grupos con pocos productos en una zona chica] → Con menos de 5 productos en la zona, se muestran los del país con la aclaración.

## Migration Plan

API y frontend juntos en un deploy normal. Para volver atrás, la revisión anterior; los grupos guardados en el teléfono quedan sin uso.

## Open Questions

- ¿Se suma más adelante la lista oficial de ANMAT para Sin TACC? No cambia este change: entraría como otro método de selección.
