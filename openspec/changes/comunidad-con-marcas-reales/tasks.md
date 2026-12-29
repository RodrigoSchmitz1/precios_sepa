# Tasks

Trabajar en un worktree propio desde el `main` local. Antes, mirar la maqueta `docs/maquetas/comunidad-estilo/marcas.html` a 390 px, en claro y oscuro: la pared, las tres solapas, Desafíos al pedir, Siguiendo vacío y con marcas, y la página de una marca. No tocar `docs/maquetas/ayudantes-originales/`. Sin commit, push ni deploy sin el OK de Rodrigo.

## 1. La lista de marcas

- [x] 1.1 Mudar la regla de marca a `api/marcas.py` y que `puntos.py` la use. Verificar que los tests de puntos siguen pasando
- [x] 1.2 La clave sin espacios y `datos/marcas.json`: lo que no es marca, uniones, líneas de cadena y excepciones. Verificar con tests: "LAY S", "HELLMANN S", "NO APLICA MARCA", "ELABORACION PROPIA", Carrefour Classic y una excepción
- [x] 1.3 Revisar a mano, con los datos del día, todas las uniones y las 300 marcas más vistas: nombre, rubro y producto principal. Verificar que no queda ninguna repetida ni falsa entre ellas, y anotar en `docs/DECISIONES.md` cuántas quedaron
- [x] 1.4 Elegir las 16 de la pared y las categorías sin pedido. Verificar con un test que las 16 existen en la lista, y con otro que cerveza, vino y fórmula infantil no se pueden pedir

## 2. La API

- [x] 2.1 `GET /marcas` y `GET /marcas/{id}`. Verificar con tests: `ETag`, umbral, 30 de 80, id inválido y marca que no existe; y que el listado comprimido pesa menos de 60 KB
- [x] 2.2 `POST /marcas/ofertas`, compartiendo el recorrido con `promos_de_productos`. Verificar con tests: mismo resultado que el detalle del producto, promo vencida, sin sucursales cerca, más de 50 marcas, y menos de 300 ms con todas las marcas en Almagro
- [x] 2.3 `POST /marcas/de-productos`. Verificar con tests: tope de 30, código desconocido y producto sin marca
- [x] 2.4 `POST /marcas/pedido`, con `PEDIDOS_ACTIVOS`, los topes y el script que los cuenta. Verificar con tests y el almacén en memoria: repetido, deshacer, número ajeno, marca inventada, sin pedido permitido, topes, apagado, y que lo guardado tiene solo marca y fecha
- [x] 2.5 Verificar con un test que ninguna de las cinco consulta BigQuery ni escribe marcas, códigos o zona en los registros, y medir la memoria antes y después

## 3. Separar la demostración

- [x] 3.1 Mudar lo inventado a `components/comunidad/demo/` y `/comunidad/demo`, con `COMUNIDAD_DEMO`. Verificar que sus tests y `e2e/comunidad.spec.ts` siguen pasando en la dirección nueva
- [x] 3.2 Verificar con un test que el `Dockerfile` no la prende, y que una compilación de producción no contiene los premios ni los nombres de ejemplo
- [x] 3.3 La pared con tarjetas propias e identificadores de texto. Verificar con tests el toque en las dos, y a ojo que la demostración se ve igual

## 4. En el teléfono

- [x] 4.1 `utils/misMarcas.ts`: seguidas, silenciadas, pedidos y ofertas vistas. Verificar con tests: tope, sin poder guardar, datos rotos y otra visita
- [x] 4.2 La cola de pedidos. Verificar con tests: sin conexión, arrepentirse antes y después de mandar, reintento y tope del día
- [x] 4.3 `utils/colorDeMarca.ts`, dentro del worker del recorte. Verificar con tests un contraste de 4,5 o más en envases amarillo, blanco, negro y rojo, y que Inicio y Mi compra se ven igual

## 5. Las pantallas

- [x] 5.1 La página con la pared de marcas y las tres solapas. Verificar con tests: enlace directo, atrás a la misma altura, foco, sin fotos y sin WebGL
- [x] 5.2 Marcas: "Estas las comprás seguido", buscador, rubros y grilla. Verificar con tests los casos de la especificación, y que al bajar 200 marcas no hay cuadros de más de 50 ms con la CPU frenada 6 veces (29-12: quedan cuadros sueltos de 67 a 100 ms; Rodrigo aceptó ese límite, números en `docs/DECISIONES.md`)
- [x] 5.3 La página de una marca. Verificar con tests: ofertas, sin ofertas, sin zona, llevar más de uno, sumar y sacar de Mi compra, lista llena y más de 30
- [x] 5.4 Desafíos vacío y pedir. Verificar con tests: pedir, deshacer, varias seguidas y reducir movimiento; y que no aparece ningún premio, persona ni cantidad
- [x] 5.5 Siguiendo. Verificar con tests: dos con ofertas, ninguna, sin zona, sin red y reintentar, silenciada y una marca que ya no está
- [x] 5.6 El punto en la barra y en la solapa. Verificar con tests: oferta nueva, ya vista, silenciada, sin zona; y que no se pide nada antes de que Inicio esté dibujado
- [x] 5.7 El contacto y la página de privacidad. Verificar con su test, con Comunidad prendida y apagada

## 6. Cierre

- [x] 6.1 Comparar con la maqueta a 360, 375, 390 y 414 px y en la computadora, claro y oscuro, en Chromium y WebKit. Verificar que no hay desborde, botones de menos de 44 px ni textos cortados, y mostrarle las capturas a Rodrigo
- [x] 6.2 Un recorrido e2e en Android e iPhone simulados: buscar, seguir, ver Siguiendo, abrir la marca, sumar un producto, pedir y volver. Verificar que pasa
- [x] 6.3 Correr todas las pruebas de la API y del frontend, lint y build. Verificar que la primera descarga no creció más de 2 KB
- [x] 6.4 Escribir en `docs/DECISIONES.md` la regla de marca, el umbral y por qué el pedido va aparte de las señales. Verificar que las cifras son las medidas

## Workflow follow-up

- Que Mi compra siga en la barra con Comunidad prendida lo resuelve `terminar-la-compra`. Este change no toca el orden de la barra; al prender se comprueban los dos juntos.
- Prender en producción: después de `terminar-la-compra`, con el OK de Rodrigo, siguiendo el Migration Plan.
- Archivar después de `comunidad-como-red-social`: este change modifica requisitos que ese agrega.
