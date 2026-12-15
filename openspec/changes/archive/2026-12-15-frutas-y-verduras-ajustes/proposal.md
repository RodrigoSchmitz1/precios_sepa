## Why

`frutas-y-verduras` quedó implementado en otra sesión. El 15-12 se revisó contra los datos reales y contra los términos de las cadenas, y salieron dos cosas.

- **La fibra.** La validación suma siempre 2 kcal por gramo de fibra. Con esa regla quedan afuera 42 tablas de Open Food Facts que antes pasaban, y también el salvado real del USDA (216 kcal). Son las tablas que ponen la fibra dentro de los hidratos o que la cuentan como 0 kcal, como se hace en EE.UU. El salvado de los tests es inventado, y por eso pasa.
- **Los precios de los catálogos.** Los términos de Jumbo, Vea y Disco permiten usar su contenido solo con fines privados y no comerciales. Carrefour y Día prohíben reproducirlo sin autorización escrita. Mostrar sus precios en una app pública choca con eso. Además, los catálogos traen precios absurdos: zapallo a $ 3,99 el kilo, lechuga a $ 25,59 y semillas mezcladas con el zapallo. Rodrigo decidió el 15-12 quitar los precios de frutas y verduras y quedarse con la parte nutricional, que sale del USDA y no depende de ninguna cadena.

## What Changes

- La fibra suma entre 0 y 2 kcal por gramo: una tabla cierra si sus kcal caen entre la cuenta sin fibra y la cuenta con fibra, con la misma tolerancia de siempre. Así no se pierde ninguna tabla y entran 11 más, entre ellas las arvejas y el salvado del USDA.
- **BREAKING**: se quita la lectura de precios de los catálogos de las cadenas:
  - `GET /api/frutas-y-verduras/precios`, `api/precios_frescos.py` y sus tests;
  - el script `buscar_skus_frescos.py`, `api/datos/skus_frescos.json` y el interruptor `PRECIOS_FRESCOS_ACTIVOS`;
  - el precio por kilo, el precio por unidad, el precio de 10 g de fibra y la frase "la más barata en tu zona" de la página.

  El código se borra en vez de quedar apagado, porque el repo es público.
- La página Frutas y verduras queda con los valores, las unidades y "Anotar en Mis comidas". Sigue en el menú Más y en el buscador de Mis comidas.
- El desperdicio queda en la base. Se aclara en el detalle ("se tira el 36%: cáscara") y sirve para un precio futuro de otra fuente.
- `docs/DECISIONES.md` y Cómo se calcula dicen por qué no hay precios de frescos.

Las fotos de producto, que también salen de los catálogos, quedan como están. La decisión sobre ellas es aparte.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `frutas-y-verduras`: la regla de la fibra pasa a ser un rango; se quitan los requirements de precios y se suma el desperdicio a la vista.

## Impact

- API: `nutricion.py` (`tabla_valida`), `fixtures/validacion_tablas.json`, `main.py` (sin el router de precios). Se borran `precios_frescos.py` y `test_precios_frescos.py`.
- Frontend: `utils/comidas.ts` (`validarTabla`), `utils/frescos.ts` (sin las funciones de precio), `pages/FrutasYVerdurasPage.tsx`, `api/client.ts`, `types/index.ts`, `ComoSeCalculaPage.tsx` y sus tests.
- Datos: se borran `orquestacion/scripts/buscar_skus_frescos.py` y `api/datos/skus_frescos.json`.
- El change `frutas-y-verduras` tiene que archivarse antes que este, porque este modifica su spec.
- Fuera de alcance: precios de frescos de otra fuente (INDEC, Mercado Central con permiso, precios cargados por usuarios) y las fotos de los catálogos.
