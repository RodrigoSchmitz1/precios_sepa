## Context
La maqueta aprobada es `docs/maquetas/comunidad-estilo/plana.html` (con `plana.js`). Tiene tres casos: ya sigue marcas, carga sus compras, recién llega. Reemplaza a `marcas.html`.

Hoy `ComunidadPage.tsx` arma la pared, tres solapas según `?v=` y una pila de páginas de marca con su dirección. La lógica de datos ya está y no cambia: `useCuantas`, `useOfertasSeguidas`, `useHabituales`, `useMisMarcas`, `ordenar`, `buscar` y `programarPedidos`. Comunidad está apagada en producción (`VITE_COMUNIDAD`) y se ve en desarrollo.

## Goals / Non-Goals

**Goals:**
- Contestar en la primera pantalla qué marcas propias están en oferta cerca.
- Que se vea como Ofertas, con sus mismas piezas, y ande igual de fluida.
- No perder nada de lo que hoy se puede hacer.

**Non-Goals:**
- Tocar la API, `misMarcas.ts` (lo guardado en el teléfono) o la demostración.
- Puntos, perfiles, avisos con la app cerrada y prenderla en producción.

## Decisions

**Una pantalla y tres piezas.** `EstanteDeMarcas` (frase, estante y estados), `PedirDesafio` y `TodasLasMarcas` reemplazan a `ParedDeMarcas` y a las tres `Solapa*`. El orden es ese, salvo para quien no sigue ni compra ninguna: ahí `TodasLasMarcas` va segunda. El orden se decide al entrar y no cambia mientras está en la pantalla, para que seguir la primera marca no mueva el buscador bajo el dedo.

**El estante es el de Ofertas, no una copia.** Las reglas `.ofertas-estantes`, `.ofertas-pared` y `.ofertas-estante` y sus colores pasan a un CSS que importan las dos secciones. Ofertas tiene que quedar idéntica: se comparan capturas de antes y después. El estante chico, de a cuatro, es nuevo.

**Cuántas en grande.** Las que tienen oferta, de a pares, hasta 6. La que sobra va al estante chico con "En oferta". Con una sola, va en grande y el lado vacío lleva pared y estante (Ofertas ya lo resuelve así con un `li` oculto). Mientras cargan las ofertas se ven en el estante chico; al llegar cambia la altura, así que se reserva el alto según cuántas de las seguidas figuran en `useCuantas`, si ya llegó.

**Qué precio.** `mejor` de `/marcas/ofertas` ya trae el producto, el precio, el anterior, la cadena y el descuento. La foto es la de ese producto, no la de la marca: un precio nunca va al lado de otro producto.

**Seguir sin mover la pantalla.** Seguir desde la grilla agrega una fila arriba. Safari no corrige el desplazamiento solo, así que se mide el alto del estante antes y después y se compensa en el mismo cuadro (la maqueta lo hace en `refrescar`). Las ofertas de la marca nueva llegan después y también pueden cambiar el alto: misma corrección.

**Enlaces viejos.** `?v=desafios` y `?v=siguiendo` se leen una vez, llevan a esa parte y se reemplazan por `/comunidad`. Los usa gente con el ícono en el inicio.

**La campanita va a la página de la marca**, al lado de "Siguiendo", solo si la sigue. En el estante sería un botón chico más por producto para algo que se usa una vez.

**El punto** se apaga cuando llegan y se muestran las ofertas, no al abrir la pantalla: si no cargaron, no se vieron.

**Sin color de envase.** `estiloDe` y `colorDeMarca` dejan de usarse en la Comunidad real. Se borran solo si la demostración tampoco los usa. El color que calcula `figurita` se deja.

**Movimiento.** Solo tres: el producto se apoya al seguirlo (300 ms, `transform` y `opacity`), los botones responden al toque y la página de la marca entra como hoy con `Capa`. Nada de `backdrop-filter`.

Qué se tomó de las referencias: de Impeccable, que en una pantalla de uso el movimiento avisa y no decora; de Emil Kowalski, tiempos por debajo de 300 ms y nada que arranque de cero; de Taste, empezar por la respuesta; de Cosmos y Savee, los productos sueltos como protagonistas y poco texto alrededor.

## Risks / Trade-offs
- [Sin la pared la primera impresión es más sobria] → el estante con fotos grandes la sostiene; se aprobó en la maqueta.
- [Muchas marcas seguidas alargan la pantalla] → 6 en grande, 8 chicas y "Ver las N".
- [Mover el CSS de Ofertas rompe Ofertas] → capturas antes y después, y su recorrido de pruebas.
- [La persona no encuentra "Siguiendo"] → es lo primero que ve; los enlaces viejos siguen andando.

## Migration Plan
Es solo frontend y la sección está apagada en producción: se vuelve atrás con el commit. Lo guardado en el teléfono no cambia de forma.
