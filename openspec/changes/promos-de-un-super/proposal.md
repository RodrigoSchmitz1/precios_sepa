# Proposal

## Why

El 05-12-2026 Rodrigo estaba en un Día y quería elegir entre todas sus promos. En Promos, la fila "Lo mejor de Día hoy" mostraba 4 promos (`PROMOS_POR_FILA`) y decía cuántas había en total, pero no había forma de verlas: el único link de la fila era "Ver en el mapa", que abre el mapa entero sin filtrar la cadena. Las categorías ya tenían "Ver todas" con página propia; los súper no.

## What Changes

- **Página de cada súper** en `/promos/super/<cadena>` (por ejemplo `/promos/super/dia`), con todas las promos de esa cadena cerca de la zona, o en todo el país sin zona. Tiene buscador, filtro por rubro, los dos órdenes de siempre y "Avisame" en cada promo. Su dirección se puede compartir.
- **"Ver todas" en la fila de cada súper** lleva a esa página, en lugar del mapa. La fila de un mayorista también.
- **Cuenta igual que la fila:** mismo círculo alrededor de la zona, sin promos vencidas, sin No alimentario ni Otros cuando no hay zona, y cada promo en una sola cadena (la de su sucursal más cercana, como la fila). Si la fila dice "Día · 312 promos", la página tiene esas 312.
- **Endpoint `GET /promos/super/{cadena}`:** sale del índice del mapa, que ya está en memoria. No hace consultas a BigQuery. La asignación de promos a cada cadena del país se guarda una vez por día.
- **Deslizar infinito** en las listas de promos (`ListadoPromos`): al acercarse al final se agregan solas las 60 siguientes. Ya estaban en memoria, así que no es un pedido nuevo. El botón "Ver N promos más" queda para teclado y lectores de pantalla. Aplica también a la página de cada categoría y al listado del mapa, para que anden parejas.

## Fuera de alcance

- Filtrar el mapa por cadena.
- Señales anónimas de "vista de súper": haría falta un tipo nuevo en la API de señales.
