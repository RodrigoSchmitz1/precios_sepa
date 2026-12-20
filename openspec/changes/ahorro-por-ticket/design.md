# Design

## Context

- `utils/comparacionTicket.ts` ya compara lista contra lista y elige la cadena completa más barata. Se usa al abrir un ticket, en los movimientos y en "Tu mes"; nada se guarda.
- `utils/ahorroDelMes.ts` suma descuentos impresos y `pago.ahorro`. `ahorroAcumulado` (tuMes) reusa esa suma, aunque la spec `tu-mes` ya pedía la diferencia con la cadena más cara: el código no la calcula.
- La cotización (`POST /mismo-producto/lista`) devuelve precios por cadena desde un índice en memoria y ya descarta precios no creíbles.
- El servidor de sincronización valida el gasto sin cerrar la lista de campos.

## Goals / Non-Goals

**Goals:** un solo lugar para calcular el ahorro; una cifra que no cambie sola con el tiempo.

**Non-Goals:** cambios en la API o el pipeline; puntos; rellenar tickets viejos; tickets de otros comercios (no tienen líneas) y compras online confirmadas (no son un ticket).

## Decisions

1. **Se guarda la foto de la comparación, no el total del ahorro.** Campo opcional en `Gasto`:
   `comparacion?: { cara: {cadena, total}, barata: {cadena, total}, pagado, productos, productos_del_ticket }`.
   El total se deriva al leer (`diferencia de zona + descuentos + ahorroDelBanco`), así un reintegro marcado como no llegado o un tope reasignado se reflejan solos. Alternativa descartada: congelar un número `ahorro`, que quedaría viejo. No se guarda la zona (es un dato de ubicación que no hace falta).
2. **La regla vive en `comparacionTicket.ts`.** `compararTicket` devuelve además la cadena completa más cara y cuántas completas hay; una función arma la foto y aplica los umbrales (cobertura mínima de siempre, 2 cadenas completas, 7 días). `ahorroDelMes` suma `zona = max(0, cara.total − pagado)`, y por él pasan Mis gastos, Tu mes y la imagen para compartir.
3. **Se compara contra el precio de lista pagado.** `pagado` es el de las líneas vinculadas antes de descuentos, como hoy. Los descuentos y el banco se suman aparte, sin contar dos veces.
4. **Plazo de 7 días.** La cotización es de hoy; para un ticket más viejo, la diferencia mezclaría la suba de precios con el ahorro.
5. **Cuándo se calcula.** Un solo efecto en Mis gastos cotiza juntos los tickets propios que se pueden comparar y todavía no tienen la comparación: cubre el recién guardado, la zona elegida después y la cotización que falló. El guardado del gasto no espera a la cotización, y no hay un pedido por ticket.
6. **La cadena "más cara" no tiene tope propio.** El índice ya contrasta cada precio contra la mediana entre empresas; con 2 cadenas completas como mínimo. Se mide con los tickets reales antes de dar por buena la regla (tarea 1.4).
7. **Editar líneas o total.** Hoy no existe: solo se editan a mano los gastos sin líneas, que nunca tienen comparación. No se agrega código; si aparece una edición de tickets guardados, tiene que borrar el campo.
8. **"Tu mes"**: el bloque de ahorro sube debajo de "Lo que te queda" y usa `CifraAnimada`, que ya respeta "Reducir movimiento".

## Risks / Trade-offs

- [Medir contra la más cara infla la cifra] → es la definición pedida; la pantalla dice siempre "frente a la más cara de tu zona, a precio de lista", y el desglose separa lo que de verdad se descontó (promos y banco).
- [Un precio mal cargado titula el extremo] → filtro de precios creíbles, mínimo de cadenas completas y medición con tickets reales.
- [Los precios son por cadena para todo el país, no por sucursal] → se dice en "Cómo se calcula".
- [Dos teléfonos con distinta versión] → el campo es opcional; una versión vieja puede perderlo al reescribir un gasto y el ticket suma solo promos.

## Migration Plan

Solo frontend, sin migración de datos. Volver atrás es desplegar la versión anterior: el campo extra se ignora.
