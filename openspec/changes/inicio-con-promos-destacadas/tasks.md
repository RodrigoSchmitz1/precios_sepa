# Tasks

Antes de empezar: `estilo-nuevo-e-inicio` ya está archivado. Crear un worktree propio desde `main` y correr `npm ci` en `frontend`. Abrir `docs/maquetas/inicio-estilo/index.html` a 390 px, probar todos los casos del panel y leer `design.md`. No consultar BigQuery. Los tests largos se corren en partes y en paralelo.

## 1. Fotos

- [x] 1.1 `lado=480` en `GET /api/fotos/{id}`, con su memoria y su tope. Verificar con tests 160 por defecto, 480, 422 con otro valor, "no tiene" compartido, producto que se pesa y tope
- [x] 1.2 Recorte en un worker, con la regla de confianza. Verificar con tests botella con cartel, cartel encima, envase blanco, fondo de color, huecos y navegador sin `OffscreenCanvas`
- [x] 1.3 Muestra de 60 destacadas reales de varias zonas, en una hoja para mirar. Verificar que ninguna se ve cortada ni con huecos, y anotar en `design.md` cuántas van con tarjeta blanca
  - Muestra de 53, no 60: es lo que dieron seis zonas. 29 recortadas sin cortes a la vista y 24 con tarjeta blanca.
  - 29-12: 72 de doce zonas. Aparecieron tres envases blancos mordidos y un dibujo de cámara como foto; con el arreglo, 48 recortadas sin cortes, 23 con tarjeta blanca y 1 sin foto. Anotado en `design.md`.

## 2. Las promos destacadas

- [x] 2.1 Función que reparte arriba y abajo. Verificar con tests sin repetidas, zanahoria por kilo, sin código, ninguna con foto, API sin `destacadas` y tope de 6
- [x] 2.2 La promo en grande, quieta: súper en fila, descuento, producto, datos y "Agregar". Verificar con tests agregar, sacar, aclaraciones, vigencia y foto que falla, y con `contraste.test.ts` 4,5:1 o más
- [x] 2.3 Pasar con el dedo, con teclado y con lector de pantalla. Verificar con tests primera, última y anuncio, y en el navegador que deslizar hacia abajo mueve la página y que "Día" se puede tocar a 360 px
  - Probado con mouse a 360 y 414 px y `touch-action: pan-y` confirmado. Falta deslizar con el dedo en un teléfono.
  - 29-12: toque emulado en Chrome a 360 y 414 px: primera, última, anuncio, flechas, "Anterior", bajar la página y tocar "Día". Falta un teléfono real.
- [x] 2.4 Caída y rebote, al llegar y al cambiar de súper. Verificar con tests dos súper seguidos, agregar mientras rebota, "Reducir movimiento" y que al volver a Inicio no rebota
- [x] 2.5 La ficha crece desde el producto y vuelve a él. Verificar que `ficha.test.tsx` pasa, con el foco de vuelta en la promo

## 3. El resto de Inicio

- [x] 3.1 Buscador, fila del ahorro con sus tres casos, avisos, tarjetas y enlaces, en el orden nuevo. Verificar con tests los tres casos, puntos apagados, sin avisos y sin más promos
- [x] 3.2 Carga, error y sin promos con la forma nueva. Verificar con tests los tres, y que al llegar los datos nada salta
- [x] 3.3 La bienvenida como comienzo de la página, con el encabezado y la barra ocultos. Verificar con tests saltar, llegar al final, irse antes, enlace directo y "Reducir movimiento"
- [x] 3.4 Probar la bienvenida en WebKit con inercia y volviendo a subir. Verificar que no salta; si salta, usar la salida de `design.md`
  - En WebKit, desplazando por pasos, se retira sin saltar. La inercia y volver a subir solo se prueban en un iPhone.
  - 29-12: en WebKit a 360, 375 y 414 px, al retirarse la promo se mueve menos de 1 px, y al subir no vuelve. La inercia del iPhone real queda para la prueba de Rodrigo.

## 4. Ver todo lo de un súper

- [x] 4.1 Tarjeta de Inicio con pie opcional, y modo tarjeta en `ListadoPromos` solo para esta página en el celular. Verificar con `vidriera.test.tsx` filtros, órdenes, tandas, "Avisame" sin abrir el producto, y que el mapa, las categorías y la computadora no cambian

## 5. Cierre

- [x] 5.1 Unir `main` en el worktree. Verificar que no quedan conflictos
- [ ] 5.2 Correr en paralelo `npm test`, `npm run lint` y `npm run build` en `frontend`, y los tests de `api`. Verificar que terminan sin errores y que el paquete inicial no crece más de 5 KB comprimido
  - Tests (1547 front, 860 API), lint y build pasan. El paquete inicial creció unos 6,4 KB comprimidos, más de los 5 KB pedidos.
  - 29-12: pruebas, lint y build pasan. El exceso de 1,4 KB sobre los 5 KB pedidos sigue: falta que Rodrigo lo acepte.
- [x] 5.3 Actualizar el e2e `ciclo` y agregar bienvenida, destacada y "Ver todo". Verificar que pasa en Chrome y WebKit, con la revisión de accesibilidad
  - El recorrido pasa en Chrome y WebKit salteando el paso 4 (tarjeta), que falla igual en `main`. La revisión de accesibilidad de "Ver todo" no llegó a marcar más problemas.
  - 29-12: `ciclo` completo, con el paso 4 y la revisión de accesibilidad, pasa en Chrome y WebKit.
- [ ] 5.4 Medir bienvenida, pasar, cambiar de súper y abrir la ficha con la CPU frenada 6 veces. Verificar que no hay cuadros de más de 50 ms, salvo la ficha, o usar la salida de `design.md`
  - Bienvenida y pasar: sin cuadros lentos. Cambiar de súper: hasta 100 ms, aun cayendo dos. Ficha: hasta 133 ms.
  - 29-12: lo de abajo se pinta después de responder al toque. Cambiar de súper bajó de 117 a 67 ms en el peor caso; bienvenida, sin cuadros de más de 50 ms; ficha, hasta 150 ms. Pasar dio cuadros lentos en una de dos tandas, con la PC ocupada. Falta que Rodrigo acepte los 67 ms.
- [x] 5.5 Comparar con la maqueta a 360 × 640, 375 × 812 y 414 px, claro y oscuro, y mirar la computadora. Verificar que no hay desplazamiento horizontal ni errores de consola
  - Vistas 360x640, 375x812 y 414 en oscuro, y la computadora. Falta mirar lado a lado cada caso del panel de la maqueta.
  - 29-12: comparada a 360 × 640, 375 × 812 y 414 px, claro y oscuro, y vista en la computadora: sin desplazamiento horizontal ni errores. Cambian a propósito la barra, "Con qué pagar hoy" y el aviso de Coto, que son posteriores a la maqueta.
- [x] 5.6 Registrar en `docs/DECISIONES.md` la regla del efecto en pocas promos, el ahorro en una fila, el recorte en el teléfono y la bienvenida. Verificar que la entrada nombra este change
- [x] 5.7 Dejar Inicio y "Ver todo lo de Carrefour" abiertos en el panel y avisarle a Rodrigo

## Workflow follow-up

- Rodrigo prueba en su teléfono y en un Android barato antes del deploy.
- Commit, push y deploy, solo con su OK. Agregar los archivos por nombre, nunca `git add` entero. API y app se despliegan juntas.
- Después del deploy, mirar el uso de memoria de la API.
