## Why
Comunidad gasta su primera pantalla en una pared que se mueve sola y no contesta nada, y guarda en la tercera solapa lo único que se usa todas las semanas: qué marcas propias están en oferta cerca. En un Android de prueba la pared anda a 28-37 cuadros por segundo, contra 58 sin ella. Además es la única sección que no se ve como Inicio, Ofertas y Gastos.

## What Changes
- `/comunidad` pasa a ser una sola pantalla, sin pared, sin vidrio y sin solapas, como la maqueta aprobada `docs/maquetas/comunidad-estilo/plana.html`.
- Arriba, una frase que contesta ("5 de tus marcas están en oferta cerca") y las marcas seguidas en el estante de Ofertas, con precio y descuento.
- Después, pedir un desafío en una lista corta, y al final el buscador, los rubros y todas las marcas. Quien no sigue ni compra ninguna ve el buscador antes que los desafíos.
- "Seguir a las 5" deja las marcas en el estante, sin cambiar de pantalla.
- La página de una marca usa el mismo encabezado violeta y el mismo estante. La campanita para silenciar pasa ahí.
- Los enlaces viejos a "Desafíos" y "Siguiendo" llevan a su parte de la pantalla.

Fuera de esto: puntos por marca (siguen apagados hasta la revisión del abogado), perfiles con foto y redes (con el primer desafío real), avisos con la app cerrada, la demostración `/comunidad/demo`, cambios en la API y prender Comunidad en producción.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities
- `marcas`: sin pared; las seguidas van primero, en el estante; buscar, seguir y pedir en la misma pantalla.
- `comunidad`: la Comunidad real deja de tener solapas.
- `estilo-visual`: nada se mueve solo en la Comunidad real, y el fondo de la marca deja de salir de su envase.

## Impact
- `frontend/src/pages/ComunidadPage.tsx` y `frontend/src/components/marcas/`: `ParedDeMarcas` y las tres `Solapa*` se reemplazan; `PaginaMarca`, `comun.tsx` y `marcas.css` cambian.
- El estante de `components/ofertas/ofertas.css` pasa a usarse en dos secciones.
- `motorDeLaPared.ts` queda, pero solo para la demostración.
- Pruebas: `ComunidadPage.test.tsx`, `ParedDeMarcas` y `e2e/marcas.spec.ts`.
- Sin cambios en la API, sin consultas nuevas y sin dependencias nuevas.
