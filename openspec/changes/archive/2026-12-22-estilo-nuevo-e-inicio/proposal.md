# Proposal

## Why

La app se lee como hecha con una plantilla: unos 165 emojis en 55 archivos hacen de iconos, los encabezados cambian de una sección a otra y las promos de Inicio no tienen foto. Rodrigo quiere que parezca hecha por un equipo profesional y vio una maqueta con el estilo nuevo. Este cambio pone la base común y la primera pantalla; las demás se apoyan en ella.

**Referencia visual:** `docs/maquetas/estilo/index.html` (también en https://claude.ai/artifact/DnJC8619Ep4CA7fL1uk9de). Es la fuente de tamaños, espacios, colores, textos y curvas de movimiento.

## What Changes

- **Un solo juego de iconos.** Lucide, de un color y un grosor, en la barra, el encabezado, "Más" y las piezas compartidas. Los emojis de cada otra pantalla se van cuando le toque a esa pantalla, y un test impide sumar nuevos.
- **La cifra de cartel.** Los precios y ahorros grandes van con Sofia Sans Extra Condensed. El resto sigue en Manrope.
- **Color.** Violeta de marca pleno, sin degradé, y verde lima para el ahorro y los descuentos.
- **Encabezado del celular igual en todas las secciones:** la zona a la izquierda y "Más" a la derecha.
- **Barra de abajo:** Inicio, Gastos, Escanear, Fitness y Mi compra. Tarjeta pasa a "Más".
- **Inicio nuevo en el celular:** tu ahorro del mes en grande sobre violeta, el buscador, los súper en fila y sus promos con foto en un carrusel.
- **La promo que crece:** al tocarla, la foto se agranda hasta ser una ficha con el precio en otras cadenas y "Agregar a mi compra". Es el único efecto fuerte de Inicio.
- **La spec de la portada se pone al día** con el Inicio de una pantalla y `/ofertas`, que ya están en el código desde 4d4e28d.

Fuera de alcance:

- El resultado del ticket: ya funciona (`resultado-del-ticket`) y su estilo va en `ticket-con-estilo-nuevo`, después de este.
- Gastos, Fitness, Comunidad, Tu mes y las demás pantallas por dentro. Heredan color, encabezado y barra.
- La portada de la computadora, `/ofertas` y la apertura, salvo el color pleno que heredan.
- Prender la lectura de fotos en producción.

## Capabilities

### New Capabilities

- `estilo-visual`: las reglas comunes de iconos, cifras, color, movimiento y encabezado.

### Modified Capabilities

- `navegacion`: secciones de la barra y del menú "Más", y el botón Escanear.
- `portada`: qué muestra Inicio en el celular, y la ficha de la promo.

## Impact

- **Frontend:** `index.html` e `index.css`; `utils/secciones.ts`; `components/{Layout,BarraCelular,MenuMas,SelectorZona,FotoProducto}.tsx`; `components/portada/PortadaCelular.tsx`; componentes nuevos para el icono, la tarjeta y la ficha de promo.
- **Tests:** `portada.test.tsx`, los que buscan secciones de la barra o de "Más", y los e2e.
- **Dependencias nuevas:** `lucide-react` (ISC) y `motion` (MIT). Las dos son gratis. Motion no entra en la descarga inicial.
- **API, pipeline y BigQuery:** sin cambios ni consultas nuevas. La ficha usa `GET /api/mismo-producto/{id}`, que ya existe y responde desde memoria.
