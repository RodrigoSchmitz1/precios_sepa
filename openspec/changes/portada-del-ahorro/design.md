## Context

`PromosPage` arma `Presentacion` (cabecera, buscador, `TarjetaTuLista`, ejemplo, cifras de zona con una sola cadena), después las promos del día, `PromosBancariasHoy` y las filas. La cifra de tu compra compara con la **siguiente** cadena (`cifraDeLista`). El ahorro del mes sale de `ahorroDelMes` sobre los gastos guardados en el teléfono. La canasta se cotiza con `cotizarCanastaPorCadena` y es mensual, para un adulto.

## Goals / Non-Goals

**Goals:** una cifra propia y honesta arriba de todo; tres ofertas y el botón de ticket en la primera pantalla a 375 px.
**Non-Goals:** cambiar la API, guardar datos nuevos, puntos, lectura de fotos.

## Decisions

1. **Una sola regla para la cifra**, en `utils/cifraDeAhorro.ts` (función pura), en este orden: (a) ahorro del mes > 0 → "ahorraste"; (b) lista propia o de ejemplo con al menos dos cadenas de la zona completas → más cara menos más barata; (c) sin lista, canasta de la zona → (más cara menos más barata) / `SEMANAS_POR_MES` (4,3); (d) sin zona → invitar a elegirla; (e) una sola cadena, sin datos o diferencia < $ 1 → sin cifra.
2. **Más barata contra más cara**, decisión de Rodrigo: es la misma vara del documento ("el súper más caro de tu zona"). La tarjeta nombra las dos cadenas y de dónde sale la cuenta.
3. **La canasta solo vale si la API contesta `ambito === "zona"`.** Con precios del país no se dice "en tu zona". Mayoristas afuera, como el resto de los titulares.
4. **"Hoy conviene" = las tres primeras de `vidriera.fuertes`**, sin una regla nueva de "oferta fuerte". La promo de banco sale de `promosDelDia` para la cadena de la oferta: de las tarjetas marcadas si hay; sin canal online, sin rubros limitados y sin segmentos no marcados. Se muestra "20% con X", sin calcular un precio final (topes y mínimos lo harían inexacto).
5. Las tres tarjetas van **apiladas y compactas**, no en carrusel, para que se vean las tres.
6. **El botón** reusa el destino y el texto del botón central de la barra según la lectura de fotos ("Subir ticket" o "Anotar mi compra").

## Risks / Trade-offs

- [Las cadenas grandes tienen precios parecidos: la cifra puede ser chica] → se muestra la real; medirla en varias zonas antes de publicar.
- [La cadena más cara puede tener un precio mal informado e inflar la cifra] → solo listas completas; revisar extremos al medir.
- [La frase promete puntos y fotos que no andan] → aceptado por Rodrigo; `puntos-changuito` y `prender-lectura-de-tickets` lo cierran.
- [La primera pantalla no entra a 375 × 812] → se mide con un test de navegador; las tarjetas de "Hoy conviene" son de dos renglones.
- [La cifra del país pasando a la de la zona delante de los ojos] → mientras carga se ve un lugar reservado, no otra cifra.
