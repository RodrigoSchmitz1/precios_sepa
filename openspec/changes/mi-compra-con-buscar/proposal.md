# Mi compra con Buscar adentro

## Why

Mi compra tiene hoy 8 formas de cargar productos y 5 bloques que dicen dónde comprar: con 12 productos ocupa más de 6 pantallas. Buscar es otra pantalla que responde casi lo mismo. Y en el súper, la lista no ayuda: tachar es una casilla chica entre precios y botones.

## What Changes

La referencia visual es `docs/maquetas/compra-estilo/`. Mi compra pasa a tener tres momentos:

- **Anotar.** Un changuito que se llena con los productos de la lista, un solo campo para buscar, dictar o escanear, y "Lo de siempre".
- **Dónde comprar.** Una respuesta arriba, y al tocarla todos los súper o la compra repartida en dos. A un súper que no tiene un producto ya no se lo descarta: se dice qué le falta.
- **En el súper.** Un modo aparte, con letra grande y por góndola. El changuito se vacía y se llena al tachar. Al terminar, la compra pasa a Gastos.
- **Buscar deja de ser una pantalla.** Se busca dentro de Mi compra. El detalle de un producto conserva su dirección.
- **Se sacan:** el armado por integrantes del hogar, la canasta del INDEC, los 40 básicos, la compra de ejemplo, el mapa de sucursales, la compra en 3 súper, las mayores diferencias y "Cuánto conviene comparar".

Fuera de alcance: Tu mes, Más barato, Inflación y el resto del menú; el carrito en Inicio cuando se prenda Comunidad; una sola pantalla de promos; cambios en la API.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `tu-lista`: la página entera, cómo se arma, la regla de dónde conviene y el modo para el súper.
- `mismo-producto`: buscar pasa a Mi compra y cambia la comparación cuando falta un producto.
- `navegacion`: Buscar sale del menú Más.
- `carrito-del-super`: el bloque para llevar la compra al súper cambia de lugar.
- `historia-de-precio`: el cambio de precio pasa a la ficha del producto.
- `portada`: sin compra de ejemplo, y nombra el mismo súper que Mi compra.
- `promos`: los datos completos de una promo pasan a la ficha, y el total con promos a "¿Dónde la comprás?".
- `estilo-visual`: el movimiento del changuito.

## Impact

- **Frontend:** `ListaPage.tsx` y `TuLista.tsx` se rehacen; `MismoProductoPage.tsx` queda solo con el detalle; `utils/listaEnZona.ts` suma la regla; cambian `router.tsx`, `utils/secciones.ts`, `ProveedorLista.tsx`, `CifraDeAhorro.tsx` y los recorridos de `e2e/`.
- **API:** sin cambios. La cotización ya trae el precio de cada producto en cada cadena, en memoria: ninguna consulta nueva a BigQuery.
- **Depende de** `inicio-con-promos-destacadas` (el recorte de fotos y los números que giran), que tiene que estar en main. Antes de archivar esta hay que archivar `dictar-la-lista` y `lista-compartida-en-vivo`, porque modifica reglas suyas.
- **Lo guardado no cambia:** la lista, lo tachado y los links para compartir siguen andando.
- Sin dependencias nuevas.
