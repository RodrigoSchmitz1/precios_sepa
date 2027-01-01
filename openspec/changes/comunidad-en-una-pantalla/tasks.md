## 1. El estante compartido

- [ ] 1.1 Antes de tocar nada, sacar capturas de Ofertas en WebKit a 390 px, claro y oscuro. Verificar: quedan en una carpeta temporal para comparar.
- [ ] 1.2 Pasar las reglas del estante de `ofertas.css` a un archivo que usen Ofertas y Comunidad. Verificar: las capturas de Ofertas son iguales a las de 1.1 y pasan sus pruebas.
- [ ] 1.3 Sumar el estante chico, de a cuatro, con nombre y "En oferta". Verificar: a 320 px ningún nombre se corta ni hay desplazamiento horizontal.

## 2. Tus marcas

- [ ] 2.1 `EstanteDeMarcas`: la frase y el reparto en grandes y chicas, como función pura. Verificar: pruebas con 0, 1, 2, 5 y 20 con oferta, y con una que ya no está en los precios.
- [ ] 2.2 Sus estados: sin zona, buscando, sin conexión con "Reintentar", ninguna con ofertas, foto que no carga. Verificar: una prueba por estado; sin conexión no se lee "no tienen ofertas".
- [ ] 2.3 "Estas marcas las comprás seguido" y "Seguir a las N" en el mismo lugar. Verificar: al tocar, la frase y los precios cambian sin salir de `/comunidad`.
- [ ] 2.4 El punto se apaga al mostrar las ofertas. Verificar: prueba con ofertas que llegan y con ofertas que fallan.

## 3. Desafíos y todas las marcas

- [ ] 3.1 `PedirDesafio`: la frase, 3 marcas, "Ver más marcas" hasta 12, "Pedir" y "Pedido". Verificar: una cerveza seguida no aparece, pedir no reordena y el pedido se manda una vez.
- [ ] 3.2 `TodasLasMarcas`: buscador, rubros y grilla de a tres sin color de envase, con la carga de a tandas que ya existe. Verificar: pasan las pruebas actuales de buscar, rubro recordado y tope.
- [ ] 3.3 Seguir desde la grilla sin mover la pantalla. Verificar en WebKit y Chromium: la posición de la tarjeta tocada cambia menos de 2 px, también cuando llegan sus ofertas.

## 4. La pantalla y la marca

- [ ] 4.1 `ComunidadPage` sin pared ni solapas, con el orden según la persona y los enlaces viejos. Verificar: pruebas de los tres casos de la maqueta y de `?v=desafios` y `?v=siguiendo`.
- [ ] 4.2 `PaginaMarca` con encabezado violeta, estante y campanita. Verificar: silenciar no prende el punto; volver deja la misma altura y el foco.
- [ ] 4.3 Borrar `ParedDeMarcas`, las tres `Solapa*` y el CSS que quedó sin uso. `motorDeLaPared` y la demostración no se tocan. Verificar: `tsc`, `eslint` y las pruebas de la demostración pasan; no queda `backdrop-filter` en `marcas.css`.
- [ ] 4.4 Cambiar los textos que nombran "Siguiendo" ("Vas a ver las ofertas de X en Siguiendo"). Verificar: no queda ninguno fuera de la demostración, ni en la página de privacidad.

## 5. Revisión completa

- [ ] 5.1 Adaptar `e2e/marcas.spec.ts` a una pantalla: seguir, ver la oferta, abrir la marca, sumar a Mi compra, pedir y volver. Verificar: pasa en todos los navegadores configurados.
- [ ] 5.2 Mirar los tres casos en WebKit y Chromium a 320, 390 y 414 px, claro y oscuro, al lado de la maqueta, con letra agrandada y "Reducir movimiento". Verificar: capturas mostradas a Rodrigo.
- [ ] 5.3 Medir los cuadros por segundo al bajar en un Android emulado, contra los 28-37 de la pared. Verificar: el número queda en `docs/DECISIONES.md` junto con lo decidido.
- [ ] 5.4 Correr todas las pruebas del frontend, `tsc`, `eslint` y la compilación con y sin `VITE_COMUNIDAD`. Verificar: todo pasa y apagada no pesa en la primera descarga.
