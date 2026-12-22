# Tasks

Antes de empezar: abrir `docs/maquetas/estilo/index.html` a 375 px, tocar todo y leer `design.md`. Es una tarea de frontend: no tocar la API ni BigQuery.

## 1. Base común

- [x] 1.1 Tokens `lima`, `sobre-lima`, `campo` y `plato` en claro y oscuro, curvas de movimiento, utilidad `cifra` y `fondo-marca` pleno en `index.css`. Verificar con `contraste.test.ts` ampliado: lima sobre `campo` y sobre `panel`, y `sobre-lima` sobre lima, con 4,5:1 o más
- [x] 1.2 Letra Sofia Sans Extra Condensed en `index.html` solo con los caracteres de las cifras. Verificar en el navegador que `$ 23.400`, `−38%` y `$ 2.512,50` se dibujan enteros con esa letra y que pesa menos de 15 KB
- [x] 1.3 Instalar `lucide-react`, crear `Icono` y pasar `secciones.ts` a componentes de icono, con sus usos en la barra y en "Más". Verificar con `npm run build` que compila y anotar cuánto creció el paquete inicial. Medido: el inicial pasó de 680,07 a 687,43 kB (198,48 a 201,44 kB comprimido)
- [x] 1.4 `FotoProducto` usa un icono cuando falta la foto; se conserva el `icono` de rubro que le pasan otras pantallas. Verificar con un test el caso sin foto
- [x] 1.5 Test que frena emojis nuevos, con la lista de archivos que todavía los tienen. Verificar que falla al agregar uno a `BarraCelular.tsx` y pasa al sacarlo

## 2. Encabezado y barra

- [x] 2.1 Encabezado del celular: zona a la izquierda y "Más" a la derecha, sin logo, sobre papel en todas las secciones y sobre violeta en Inicio. La computadora no cambia. Verificar a 375 px en Inicio, Gastos, Fitness y Mi compra que la zona y "Más" caen en el mismo lugar
- [x] 2.2 Barra: Inicio, Gastos, Escanear, Fitness y Mi compra con su contador; con Comunidad visible, Comunidad ocupa el lugar de Mi compra. Verificar con tests con fotos prendidas (cinco) y apagadas (cuatro)
- [x] 2.3 Menú "Más": Tu mes, Tarjeta, Buscar, Comunidad o Mi compra según corresponda, Más barato, Inflación, Cómo se calcula y Privacidad. Verificar con tests el orden y que "Más" queda marcado en Tarjeta y no en Fitness

## 3. Inicio en el celular

- [x] 3.1 Campo violeta con la frase del ahorro en sus tres casos y el buscador. Verificar con tests: con ahorro, con zona y sin ahorro, sin zona, puntos apagados sin la palabra "puntos"
- [x] 3.2 Súper en fila con la raya que se mueve, sin cambiar qué cadenas aparecen. Verificar que siguen pasando los tests de cambio de súper de `portada.test.tsx`
- [x] 3.3 Carrusel de hasta 6 promos con foto, descuento, nombre, precio, lista y aclaraciones de compra. Verificar con tests: promo sin foto, sin `id_producto`, de mayorista y "llevando varios"
- [x] 3.4 Estados de carga, error y sin promos con la forma nueva. Verificar con tests los tres, y que al cargar no salta el contenido
- [x] 3.5 Quitar lo que quede sin uso en `PortadaCelular`. Verificar con lint y con una búsqueda de los nombres viejos

## 4. La ficha que crece

- [x] 4.1 Ficha como capa con `/?ver=<id>`: abrir, cerrar con la flecha, Escape y atrás, foco de ida y vuelta, y enlace directo sin promo. Verificar cada caso con tests
- [x] 4.2 "En otros súper" con `obtenerProducto`, las cadenas de la zona y la aclaración del precio. Verificar con tests: con datos, cargando, con error y sin otras cadenas
- [x] 4.3 "Agregar a mi compra" y su estado "En tu compra". Verificar con un test que el contador de la barra sube
- [x] 4.4 Instalar `motion`, sumar el crecimiento con carga diferida y adelanto. Verificar en el build que Motion no está en el paquete inicial, y con "Reducir movimiento" que la ficha aparece sin animación

## 5. Cierre

- [x] 5.1 Actualizar los e2e que nombran secciones o pasan por Inicio. Verificar que pasan en local, con la revisión de accesibilidad. Queda un fallo que ya estaba sin este cambio: el paso 4 de `ciclo.spec.ts` no encuentra "Banco del Sol" en la lista; sin esa comprobación el recorrido pasa
- [x] 5.2 Registrar en `docs/DECISIONES.md`: iconos, letra, color, barra con Tarjeta en "Más" y Motion diferido. Verificar que la entrada nombra este change
- [x] 5.3 Correr en paralelo `npm test`, `npm run lint` y `npm run build` en `frontend`. Verificar que terminan sin errores
- [x] 5.4 Comparar con la maqueta a 375 y 414 px, claro y oscuro, y a 360 × 640. Mirar además Gastos, Fitness, Mi compra, Tarjeta, `/ofertas` y la portada de la computadora por el violeta pleno. Verificar que no hay desplazamiento horizontal ni errores de consola. Corregido al revisar: textos sobre el violeta pleno en `/ofertas` y computadora (recuadros oscurecidos y `fondo-marca` usa `campo`) y la zona en modo oscuro. Quedan avisos de axe en archivos sin tocar: enlace sobre blanco del encabezado y etiquetas azules en oscuro, y listas y enlaces chicos en Fitness
- [x] 5.5 Medir abrir y cerrar la ficha con la CPU frenada 6 veces. Verificar que no hay cuadros de más de 50 ms, o usar el fundido. Hay cuadros de más de 50 ms, con y sin animación; Rodrigo decidió el 22-12 que la ficha siga creciendo desde la tarjeta
- [x] 5.6 Dejar Inicio abierto en el panel y avisarle a Rodrigo

## Workflow follow-up

- Commit, push y deploy, solo con el OK de Rodrigo. Agregar los archivos por nombre, nunca `git add` entero.
- Seguir con `ticket-con-estilo-nuevo`, que usa esta base.
