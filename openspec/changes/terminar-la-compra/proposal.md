# Terminar la compra con el menor esfuerzo

## Why

Changuito dice dónde conviene, pero la persona todavía tiene que acordarse de lo que falta, abrir el bloque escondido que lleva el carrito al súper y anotar el gasto. Lo que más valor da es ahorrarle tiempo: decir lo que falta cuando se acuerda, y terminar la compra en pocos toques, sin que nadie en la casa la repita.

## What Changes

La referencia visual es `docs/maquetas/compra-estilo/`.

- **El logo en el centro de la barra.** Abre Mi compra; ahí adentro es el micrófono. Mantenerlo apretado dicta desde cualquier pantalla. "Escanear" pasa a la derecha.
- **"Terminar la compra".** Un botón con tres salidas: la retiro, me la traen o voy yo, cada una con su súper y su total, con retiro o envío incluido.
- **A la vuelta, un toque.** "¿Ya pagaste?" guarda la compra en Gastos, y lo que ese súper no tenía sigue en la lista.
- **En el hogar.** Todos ven quién pidió cada producto, quién está haciendo la compra y qué hay para retirar. Quien la retira la cierra para todos.
- **"Te estará faltando".** Lo que en la casa ya toca comprar de nuevo, según cada cuánto lo compran. Con la lista vacía, "Repetir la última compra".
- **"Bajá el total".** Cambios por otra marca del mismo producto y tamaño, que se ven y se aceptan juntos.

Fuera de alcance: anotar con una foto de la lista en papel; avisos con la app cerrada; sumar a alguien al hogar sin cuenta; pagar adentro de Changuito; acuerdos con los súper que hoy no abren el carrito (Jumbo, Disco, Vea y Coto); el dictado en la app de Android, que pide un complemento nativo y va en otro change antes de publicarla.

## Capabilities

### New Capabilities

- `compra-en-curso`: lo que el hogar ve de una compra empezada, pagada o por retirar.

### Modified Capabilities

- `navegacion`: el centro de la barra y el lugar de Escanear.
- `tu-lista`: el botón para terminar, el micrófono, "Te estará faltando", repetir y "Bajá el total".
- `carrito-del-super`: retiro y envío con su costo, y qué se recuerda de la compra.
- `mis-gastos`: guardar la compra de un toque y no duplicarla con el ticket.
- `lista-compartida`: quién pidió cada producto.
- `privacidad`: qué se guarda y qué recibe el súper.

## Impact

- **Frontend:** `BarraCelular`, `utils/secciones.ts`, `components/compra/`, `utils/{compraOnline,compraHabitual,sincronizar}.ts`. `LlevarAlSuper` y `ConfirmarCompraOnline` se reparten en las hojas nuevas.
- **API:** `carrito.py` suma retiro y envío; un pedido nuevo de productos parecidos; un tipo de registro más en `espacio.py`. Nada consulta BigQuery ni cuesta plata.
- **Orden del deploy:** la API y la app van juntas.
- **Depende de** `mi-compra-con-buscar`, ya en main, y de la barra nueva de la computadora (`BarraEscritorio`), todavía sin commit. Las cuentas y el hogar siguen en modo prueba: sin cuenta todo anda en el teléfono.
- Sin dependencias nuevas.
