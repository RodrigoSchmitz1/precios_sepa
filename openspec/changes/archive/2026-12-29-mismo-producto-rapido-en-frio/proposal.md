# Proposal

## Why

En una instancia recién levantada las promos aparecen en 5,5 s, pero buscar un producto tarda ~31 s y la canasta por cadena 36 s (medido el 13-12, revisión 00094, `docs/DECISIONES.md`). El sitio se apaga sin visitas, así que buena parte de los que llegan pagan esa espera.

## What Changes

- Armar el índice de Mismo producto más rápido: la mayor parte del armado se va en normalizar texto letra por letra.
- Guardar los índices de Mismo producto y de precios por sucursal ya armados en el bucket de la portada, y que una instancia nueva los cargue en vez de releer los marts y armarlos.
- Usar lo guardado solo si las tablas de origen no cambiaron desde que se armó; en cualquier otro caso, armar como hoy.
- La medición en frío (`medir_portada.mjs --frio`) falla si la búsqueda o la canasta por cadena superan su umbral.

Fuera de alcance: instancias prendidas sin tráfico, más memoria o CPU, y cambios en lo que ve la persona.

## Capabilities

### New Capabilities
Ninguna.

### Modified Capabilities
- `rendimiento-de-la-portada`: suma un tiempo máximo en frío para la búsqueda de productos y la canasta por cadena, y la regla de que un índice guardado nunca muestra datos viejos.

## Impact

- `api/mismo_producto.py`, `api/main.py`, un módulo para guardar y leer índices (junto a `api/vidriera_guardada.py`), `frontend/scripts/medir_portada.mjs`, `.github/workflows/pipeline_diario.yml`, `DEPLOY.md`.
- Cloud Storage: el mismo bucket privado, ~13 MB por revisión, borrado a los 7 días.
- BigQuery: sin consultas nuevas.
