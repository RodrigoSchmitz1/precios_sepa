# Design

## Context

`RevisarTicket`, dentro de `CargarTicket.tsx`, ya recibe el `TicketLeido` y arma el gasto con `gastoDeTicket`. Muestra `nombre ?? descripcion`, solo permite sacar renglones y los descuentos pasan sin revisar. Las fotos achicadas existen en memoria (`mandar(fotos)`) pero no llegan a la revisión. `FOTOS_DE_TICKETS` está apagado en producción.

El caso del 18-12 (`dia_3011`) no se reproduce siempre: la corrida guardada en `datos_privados/tickets/resultados/` salió bien y no quedó la lectura mala. Se sabe que tomó el descuento "25% CREMA LA SERENIS" como producto, corrió los nombres y la suma cerró. El diseño no supone si los códigos se corrieron junto con los nombres.

## Goals / Non-Goals

**Goals:** confirmar en un toque; hacer visible un nombre corrido; arreglarlo sin reescribir el ticket.

**Non-Goals:** ver proposal.md. Tampoco se guarda un borrador de la revisión: si el teléfono recarga la página, se vuelve a sacar la foto, como hoy.

## Decisions

**Texto leído como principal, producto como secundario.** Con el nombre del catálogo arriba no se puede comparar contra el papel, y un vínculo equivocado se ve creíble. Alternativa descartada: mostrar solo el texto; se pierde ver si se reconoció el producto.

**Mostrar la foto que ya está en el teléfono.** Pasa del estado de `CargarTicket` a la revisión como `data:` URL y se descarta al guardar o cancelar. No toca la API ni la privacidad. Alternativa descartada: marcar renglones dudosos pidiéndole confianza al modelo o releyendo con otro; cuesta más y no hay medición de que detecte este caso.

**Edición en el lugar, un renglón abierto por vez.** La fila se expande con sus campos (16 px, teclado decimal con `CampoMonto`). Cerrada, no hay campos: la lista queda corta. Al cambiar el importe, `precio_unitario = importe / cantidad`.

**Funciones puras en `utils/revisionDeTicket.ts`** para corregir, pasar a descuento y correr nombres. La "identidad" de un renglón es `descripcion, codigo, id_producto, nombre, categoria, vinculo`; los "números" son `cantidad, precio_unitario, importe`. Correr mueve identidades y deja los números. La suma sigue saliendo de `diferenciaConTotal`, la única regla.

**Deshacer de un solo nivel** para correr, sacar y pasar a descuento, en vez de diálogos de confirmación: suman un toque en el camino normal.

**Encabezado compacto y barra de guardar fija.** Súper, fecha y total en una línea que se abre al tocarla; se abre sola si falta un dato. "Con qué pagaste" y "Quién pagó" quedan debajo de la lista, opcionales; si "Quién pagó" tiene un problema, la barra lo dice. El aviso de ticket repetido y "Guardar igual" van en la barra. La barra tiene que convivir con la barra inferior del celular sin taparla.

## Risks / Trade-offs

- [La persona confirma sin mirar] → El texto leído y los importes en orden son lo primero que ve. No se agrega fricción: es la decisión pedida. No se mide cuántos corrigen (señales anónimas apagadas).
- [Un nombre corregido pierde el vínculo con SEPA y no entra en comparaciones ni en Fitness] → Se acepta: sin producto es mejor que con el producto equivocado. Volver a vincular queda para otro cambio.
- [Correr nombres hacia abajo descarta el último] → "Deshacer".
- [La foto ampliada en un iPhone de 375 px] → Probar en WebKit; la imagen se desplaza dentro de su caja, la página no se desplaza horizontalmente.

## Migration Plan

Solo frontend, sin cambios en los gastos ya guardados. Sale con el próximo deploy sin efecto visible mientras `FOTOS_DE_TICKETS` siga apagado. Volver atrás es desplegar la revisión anterior.
