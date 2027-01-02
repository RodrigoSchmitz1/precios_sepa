# Tasks

Antes de empezar: crear un worktree propio desde `main`, correr `npm ci` en `frontend` y leer `design.md`. No consultar BigQuery. Las pruebas largas se corren en partes y en paralelo. Commit y deploy, solo con OK de Rodrigo. Los grupos 1 y 2 se pueden publicar sin el 3.

## 1. De dónde salen las fotos

- [x] 1.1 Formas de un código y comparación sin ceros en `item_en_catalogo`. Verificar con tests 8 dígitos con relleno, 12 dígitos, sin ceros (un solo pedido), código distinto, y el carrito con un alfajor
- [x] 1.2 Medir con 30 códigos reales de 9 a 12 dígitos si la forma de 12 encuentra alguno. Verificar que el resultado queda en `design.md`; si no encuentra ninguno, sacar la forma
- [x] 1.3 Sacar Open Food Facts y Vea de las fuentes de fotos, con sus constantes y tests. Verificar con tests que no se les pide nada, y que las pantallas de nutrición siguen nombrando a Open Food Facts
- [x] 1.4 `FOTOS_APAGADAS`, documentada en `DEPLOY.md`. Verificar con tests una cadena, todas, un nombre desconocido y que el carrito no cambia
- [x] 1.5 Repetir la medición con unos 300 productos reales y mirar en una hoja los que antes usaban Open Food Facts. Verificar que ninguna foto tiene manos ni mesas, y anotar la cobertura en `docs/DECISIONES.md`

## 2. Cuando no hay foto

- [x] 2.1 Ícono por góndola en `FotoProducto`, pasando la categoría desde quienes la tienen. Verificar con tests cada góndola, sin categoría, ícono propio y foto que falla
- [x] 2.2 Revisar los lugares con reemplazo propio (Ficha, FichaDePromo, PromoDeInicio, Plato, Mazo). Verificar en el navegador a 375 px que ninguno muestra un hueco ni el carrito gris
- [x] 2.3 Texto de `AtribucionFotos` sin Open Food Facts. Verificar con su test

## 3. Fotos genéricas

- [x] 3.1 Lista de las unas 60 imágenes: las 48 frutas y verduras, y las demás según cuántas cadenas las venden. Verificar que Rodrigo aprobó la lista
- [x] 3.2 Escribir el pedido único para Gemini y probarlo con zanahoria, lechuga, queso cremoso y carne picada. Verificar que Rodrigo aprobó las cuatro juntas en una hoja
- [x] 3.3 Con las imágenes que genere Rodrigo, script que las deja en 160 y 480 px sobre blanco y controla peso y fondo. Verificar que pesan hasta 10 y 40 KB, que todas tienen origen y licencia, y que Rodrigo aprobó la hoja completa
- [x] 3.4 `fotos_genericas.json` y la función que elige. Verificar con tests zanahoria, cebolla en escamas, cebolla de verdeo, batata y papa, puré, rubro de promos y empate
- [x] 3.5 Usarla en `GET /api/fotos/{id}` en los dos tamaños. Verificar con tests que se pesa, envasado sin foto, sin genérica, índices sin cargar (503, sin anotar y sin cargarlos) y que no se consulta a ningún catálogo por lo que se pesa
- [x] 3.6 Revisar a mano qué imagen recibe cada fresco del índice. Verificar que no queda ninguna equivocada y anotar la cobertura en `docs/DECISIONES.md`
- [x] 3.7 Aclarar en `AtribucionFotos` que las de lo suelto son ilustrativas. Verificar con su test
- [x] 3.8 Comprobar que marcas y destacadas de Inicio siguen sin elegir productos que se pesan. Verificar con sus tests

## 4. Cierre

- [x] 4.1 Unir `main` y correr en paralelo `npm test`, `npm run lint`, `npm run build` y los tests de `api`. Verificar que terminan sin errores
- [x] 4.2 Recorrer a 375 px Inicio, Mi compra, Ofertas y Gastos buscando zanahoria, Lenguetazo y Flynn Paff. Verificar en el navegador que los tres tienen foto

## Workflow follow-up

- Deploy con OK de Rodrigo, mirando la memoria con tráfico. Después, probar en su iPhone: las fotos viejas pueden quedar hasta 7 días en el teléfono.
- Archivar el cambio.
