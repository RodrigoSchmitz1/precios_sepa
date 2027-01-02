## 1. Los últimos precios

- [x] 1.1 Script de ingesta: busca quién falta, toma su último archivo del respaldo y lo sube una vez. Verificar: pruebas sin red de ZIP ausente, archivo ya cargado y falla que no corta la carga.
- [x] 1.2 Modelos `ultimos_precios_de_ausentes` y `ultimas_promos_de_ausentes`, con las macros de siempre y `vigente_hasta`. Verificar: pruebas de dbt con leyenda vigente, vencida, sin fecha y con otro formato; la estimación da menos de 1 GiB.
- [x] 1.3 `dias_maximos_aviso_ausente` en 60. Verificar: los tests de ausentes pasan y ningún texto dice 30.
- [x] 1.4 Con OK de Rodrigo, cargar el 19/12 de Coto. Verificar: unos 14.800 productos y 121 sucursales; diez productos al azar coinciden con el ZIP.

## 2. La API

- [x] 2.1 `precios_viejos` en el índice, aparte de `precios`, también para lo que vende solo esa cadena. Verificar: con y sin Coto cargado, Más barato, "Te conviene", el ahorro de un ticket y los niveles por cadena dan exactamente lo mismo.
- [x] 2.2 Buscador, ficha y lista devuelven esos precios con su fecha, solo de cadenas de la zona. Verificar: pruebas de un producto que solo vende Coto y de una zona sin Coto.
- [x] 2.3 Ofertas e Inicio de esa cadena, por sucursal, filtrando por la fecha de hoy. Verificar: una oferta hasta el 2/1 está el 2 y no el 3, sin corrida en el medio.
- [x] 2.4 Medir la memoria y el arranque antes y después. Verificar: los números quedan en `docs/DECISIONES.md`; ninguna visita consulta BigQuery.

## 3. Las pantallas

- [x] 3.1 El cartel, en un solo lugar. Verificar: prueba con precios, sin precios y con dos cadenas que faltan.
- [x] 3.2 Coto en Inicio y en Ofertas: cartel, ofertas vigentes y productos a precio de lista. Verificar: el cartel se lee antes del primer precio a 320 px y Coto no aparece en "Todos".
- [x] 3.3 Buscador y ficha, con "del 19/12" al lado de su precio. Verificar: nunca lleva la marca del más bajo.
- [x] 3.4 Mi compra: su total después de los que están al día, y armar la compra ahí. Verificar: una prueba donde Coto es el más barato y "Te conviene" sigue siendo otro.

## 4. Revisión

- [x] 4.1 Mirar Inicio, Ofertas, buscador, ficha y Mi compra con Coto en WebKit a 320, 390 y 414 px, claro y oscuro. Verificar: capturas mostradas a Rodrigo.
- [x] 4.2 Correr todas las pruebas de la app, la API, la ingesta y dbt, `tsc` y `eslint`. Verificar: todo pasa.
- [x] 4.3 Simular que Coto vuelve. Verificar: se van el cartel y los precios viejos, y vuelve a competir.
- [x] 4.4 Anotar lo decidido en `docs/DECISIONES.md` y en Cómo se calcula. Verificar: están los 60 días y que un precio viejo no compite.
