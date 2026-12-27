# Tasks

Trabajar en un worktree propio desde `origin/main`. Mirar la maqueta `docs/maquetas/producto-estilo/index.html` a 390 px en sus cinco casos, claro y oscuro. La maqueta manda en el aspecto; en los datos, los textos y lo que no dibuja mandan las especificaciones y `design.md`.

## 1. Cálculos

- [x] 1.1 `utils/detalleDeProducto.ts`: precio de arriba, filas, título y plegados. Verificar con tests cada caso de `titularDelProducto`, con y sin oferta, y que la diferencia de cada fila es su precio menos el de arriba
- [x] 1.2 Agrupar por precio igual. Verificar con tests: empresas distintas, fechas distintas, no creíble, farmacia, tienda online y cambios de precio distintos dentro del grupo
- [x] 1.3 La última compra. Verificar con tests: varias compras, más de 90 días, por peso, cantidad 2, con descuentos, estimada, de ejemplo, sin vincular y precio fuera de rango
- [x] 1.4 La frase para compartir. Verificar con tests: con zona, sin zona, con oferta, casi lo mismo y una sola cadena

## 2. La pantalla

- [x] 2.1 El producto, el precio y dónde. Verificar con tests: con foto, foto entera, sin foto, nombre de 3 líneas y precio de $ 123.456
- [x] 2.2 Sumar, la cantidad y el vuelo. Verificar con tests y con teclado: sumar, llegar a cero, ya estaba en la lista, y con "Reducir movimiento"
- [x] 2.3 "Avisame" y compartir. Verificar que sus tests pasan y que el tope de 50 y el "no se pudo guardar" se leen
- [x] 2.4 La lista con barras, los cambios y los avisos de otro día. Verificar con tests: diferencia chica, precio fuera de la comparación, arrastrado y menos de 3 sucursales
- [x] 2.5 Lo plegado: otras ofertas, resto del país, mayoristas y "Sobre este precio". Verificar con tests: sin zona, sin nada cerca y mayorista cerca
- [x] 2.6 La nutrición en cuatro números. Verificar con tests: con tabla, sin tabla, sin azúcar informada, con alternativa y con el pedido caído
- [x] 2.7 Cargando, sin conexión, producto que ya no existe y reintentar. Verificar con tests que la pantalla no salta al llegar los datos
- [x] 2.8 Volver y el encabezado del celular, con la zona en la lista. Verificar con tests: desde Ofertas, desde un enlace, y pasar de una alternativa a otra
- [x] 2.9 La computadora en dos columnas. Verificar a 1280 px
- [x] 2.10 Sacar de la página lo que ya no se usa. Verificar que `TiraDePuntos` y `FilaDeCifras` siguen en Inflación y en el mapa donde se usen

## 3. Cierre

- [x] 3.1 Correr en paralelo `npm test`, `npm run lint` y `npm run build` en `frontend`, y los recorridos `e2e`. Verificar que terminan sin errores
- [x] 3.2 Comparar con la maqueta a 360 × 640, 375, 390 y 414 px, claro y oscuro, con axe, WebKit y "Reducir movimiento". Verificar que no hay desplazamiento horizontal, que los botones miden 44 px o más y que no quedan emojis
- [x] 3.3 Probar con 20 productos reales de rubros distintos y tres zonas. Verificar que ningún nombre, foto o precio rompe la pantalla, y anotar los que se vean mal
- [x] 3.4 Medir la apertura y el vuelo con la CPU frenada 6 veces, y que la portada no descarga este código. Anotar los números
- [x] 3.5 Registrar en `docs/DECISIONES.md` por qué la oferta pasó a ser el precio grande y por qué se agrupa por precio. Verificar que la entrada nombra este change

## Workflow follow-up

- Commit, push y deploy, solo con el OK de Rodrigo. Es un deploy solo de frontend.
- Antes del deploy, probar en un teléfono real la fluidez y compartir.
- Archivar después de `mi-compra-con-buscar`, que cambia otros requisitos de `mismo-producto`.
