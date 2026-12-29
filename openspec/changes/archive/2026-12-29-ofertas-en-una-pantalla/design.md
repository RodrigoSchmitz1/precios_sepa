# Design

## Context

- `/promos/super/{cadena}` une las sucursales a 3 km y asigna cada promo a una sola bandera (`_cadena_de_la_promo`), la más cercana. Filtrar esa respuesta por sucursal en el teléfono daría de menos: una promo de Market que también está en un Express más cercano no viene en Market.
- `indice.por_sucursal` ya tiene las promos de cada sucursal, ordenadas por descuento.
- Pesos medidos el 25-12 en Almagro, comprimidos: vidriera 8 KB, todo Día 112 KB, todo Express 44 KB.

## Goals / Non-Goals

**Goals:** ver en segundos lo que hay en un local; una sola pantalla; que la cantidad que se dice sea la que hay.

**Non-Goals:** la computadora; avisos por palabra; cambiar cómo se calculan las promos.

## Decisions

1. **Pedido nuevo `POST /api/promos/sucursales`.** Recibe el punto de la zona y, opcionales, `elegidas` (sucursales), `gondola`, `busqueda`, `productos` (hasta 100). Va por POST porque los productos de la persona no viajan en la dirección. Devuelve las sucursales cerca con su cantidad y, de las elegidas, cada góndola con su cantidad y sus primeras 4 ofertas. Con `gondola` o `busqueda`, la lista completa. Se descartó bajar todo de entrada: son 112 KB solo para Día.
2. **La sucursal se nombra con el código del mart** (`mart_mapa_sucursales.sucursal`), que hoy `armar_indice` no guarda. La posición en el índice cambia con cada corrida y no sirve para recordar una elección. Va en una lista aparte, para no copiarlo en cada promo.
3. **"Todos" es la sucursal más cercana de cada súper.** Un producto en varios aparece una vez, con el menor precio. La cantidad de cada góndola se calcula después de sacar los repetidos, y el total es la suma de las góndolas. La maqueta suma sin sacarlos (2.091): el número real será menor.
4. **Las góndolas son los rubros de la API**, los de `/promos/:rubro`. Condimentos y Aceites y grasas se muestran dentro de Almacén. El mapeo vive en un solo lugar, en la API. No se usa `utils/gondolas.ts`, que ordena la caminata de "Estoy en el súper".
5. **Farmacias afuera; las cadenas que casi no informan se nombran en una línea; los mayoristas van al final, marcados.** Las mismas reglas de la vidriera, con sus mismas funciones.
6. **Se reutiliza:** `figurita.ts` para el recorte (miniatura, solo lo que está por verse), `BotonAvisame`, `aclaracionesDeCompra`, `EVIDENCIA`, `useAnotar`, `compraHabitual`, `PromosBancariasHoy`, `useHoja`, y Leaflet cargado aparte. Un producto sin foto muestra su nombre en letra de cartel.
7. **Fluidez.** Las góndolas de abajo se montan de a una por cuadro; las posiciones se miden una vez y no en cada cuadro. En la maqueta, `content-visibility` empeoró el desplazamiento: 870 ms de layout contra 130 a 300 sin ella, con la CPU frenada 6 veces.
8. **La sucursal elegida se recuerda en `sessionStorage`**, por súper, como `superElegido.ts`, y se olvida al cambiar de zona.
9. **Sin resultados no se promete avisar por palabra**, como dibuja la maqueta: el aviso de hoy es por producto. Se ofrece buscar en todos los súper y en Mi compra.

## Risks / Trade-offs

- [El dato es del día anterior y el local puede tener otra cosa] → se dice la fecha de los datos al pie, como en el resto del sitio.
- [La cantidad de Express baja de cientos a decenas] → es la correcta; la dirección al lado lo explica.
- [Muchas fotos] → se piden solo al acercarse, y se mide en un Android barato antes del deploy.

## Migration Plan

La API primero acepta el pedido nuevo y conserva los de hoy, que siguen usando la computadora y las versiones ya abiertas. Volver atrás es volver a la revisión anterior.
