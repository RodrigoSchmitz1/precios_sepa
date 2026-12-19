## Why

Sacarle una foto al plato y que la app anote la comida es lo más rápido que existe para registrar lo que se come. Fitia lo cobra en el premium. En Changuito puede ser gratis, con una diferencia de honestidad: la IA reconoce qué hay en el plato y estima los gramos, pero los valores nutricionales salen de nuestras bases (USDA: cortes, frutas, verduras y platos), no de un número que inventa el modelo. El usuario ve cada parte con sus gramos y la corrige antes de anotar.

## What Changes

- En "Anotar", un botón "Foto del plato". La API manda la foto a Gemini con la lista de alimentos que conocemos, y el modelo devuelve las partes del plato: qué es, crudo o cocido, y los gramos estimados.
- Cada parte se busca en nuestras bases y toma sus valores de ahí. Si la parte no está en ninguna base, la IA igual la registra con valores cada 100 g que estima, marcados "estimados por la IA" y editables (si no cierran con la validación de las tablas, la parte queda "sin valores" y el usuario elige el alimento o la saca).
- Antes de anotar, el usuario ve la lista de partes y puede cambiar los gramos, cambiar el alimento, sacar una parte o sumar otra. "Anotar todo" las suma en el momento elegido.
- Una base nueva de platos comunes (`api/datos/platos.json`, unos 85), con valores del USDA, que es de dominio público: milanesa, fideos, arroz, puré, empanada, pizza, guisos, pescados, postres y otros.
- La foto no se guarda. Hay topes compartidos con la lectura de tickets y de tablas, y el mismo interruptor.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `registro-de-comidas`: anotar desde la foto del plato, con una base de platos y la revisión parte por parte.

## Impact

- Datos: `api/datos/platos.json` y `orquestacion/scripts/armar_platos.py`.
- API: `api/foto_del_plato.py` (prompt, lectura y unión con las bases), `POST /api/nutricion/leer-plato` en `main.py` y los platos en `nutricion_frescos.py` o en un módulo hermano; tests con lecturas falsas.
- Frontend: `components/comidas/FotoDelPlato.tsx`, el botón en `Anotar.tsx` y `api/client.ts`.
- Costo: un pedido a Gemini por foto, dentro de los topes de los tickets. Sin BigQuery.
- Depende de `comidas-de-todos-los-dias` para el momento: si se implementa antes, anota sin momento. Conviene implementarlo después de `foto-de-la-tabla-nutricional`, que arma el mismo camino de foto a Gemini.
- Fuera de alcance: productos envasados en la foto (para eso está el escáner), bebidas y leer cuánto queda en el plato después de comer.

## Reemplazado

Archivado el 18-12-2026 sin sincronizar sus specs: la foto del plato se sacó en
`del-ticket-al-plato`. Las tareas 4.1, 4.4 y 5.4 quedan sin hacer a propósito.
