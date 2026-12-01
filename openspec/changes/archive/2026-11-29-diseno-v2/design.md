# Design

## Context

Las maquetas aprobadas están en `docs/maquetas/diseno-v2.html`.

Lo que hay hoy:
- **Mi compra** (`ListaPage`, `TuLista`) arma su cifra con `cifraDeLista` (`utils/listaEnZona.ts`). Las promos bancarias se calculan aparte, en `ConQuePagar`, que va plegado.
- **Promos y tarjetas:** `utils/promosBancarias.ts` tiene `pagoConPromo`, `opcionesDeCadena` y `promosDelDia`. "Mis tarjetas" vive en `utils/tarjetas.ts`.
- **Más barato** (`QuienGanaPage`) muestra una lista de categorías con su ganador. Las filas de `/api/quien-gana` traen `rubro`.
- **Mis gastos** (`GastosPage`) usa `EnQueGastaste` (con la dona de `GraficosDelMes`), `productosDelMes` y `porRubro`. El tipo `Gasto` no guarda con qué se pagó.
- **Fotos:** la medición del 27-11 encontró foto en Open Food Facts para 22 de 30 básicos, de unos 7 KB cada una (entre 4 y 13). Las fotos tienen licencia CC BY-SA y piden atribución.
- **Portada:** el bloque de promos bancarias es `PromosBancariasHoy`, con chips Hoy y Mañana.

## Goals / Non-Goals

**Goals:**
- Que las listas se reconozcan de un vistazo, con fotos y sin costo.
- Que la cifra principal responda "dónde y con qué pagar", con las dos cifras separadas cuando es reintegro.
- Que Mis gastos arranque por lo que ahorraste.
- Una sola regla de cálculo para la portada, Mi compra y Mis gastos.

**Non-Goals:**
- La carga de las promos de diciembre: es una tarea operativa del 1/12.
- Lectores automáticos de promos.
- El tope ya consumido.
- Fotos para todos los productos: donde Open Food Facts no tiene, va un ícono.

## Decisions

### 1. Las fotos pasan por la API, con caché en memoria
`GET /api/fotos/{id_producto}`:
1. Valida el código: dígitos, de 8 a 14.
2. Busca en un `OrderedDict` con tope de 3.000 entradas (unos 20 MB en el peor caso). Guarda tanto los bytes como el "no tiene".
3. Si no está, pide `https://world.openfoodfacts.org/api/v2/product/{ean}.json?fields=image_front_small_url` y después la imagen. Lleva un timeout de 5 s y un User-Agent con el nombre de la app, sin datos personales.
4. Un semáforo limita a 4 pedidos simultáneos a Open Food Facts, para no pasar su límite.

Respuestas:
- **Con foto:** 200 con `Cache-Control: public, max-age=604800`.
- **Sin foto:** 404 con `max-age=86400`.
- **Si falla la red:** 503 sin guardar, para reintentar más tarde.

Alternativa descartada: que el celular pida directo a Open Food Facts. Le diría a un tercero qué productos mira cada persona, y la app promete que los datos quedan en el teléfono. La salida de red de Cloud Run por unas fotos de 7 KB es mínima.

### 2. Un componente `FotoProducto`
`<img loading="lazy" decoding="async" width height src="/api/fotos/{id}">` con tamaño fijo y fondo blanco. Con `onError` cambia a un ícono del mismo tamaño, así la fila no salta. Las páginas que muestran fotos llevan al pie "Fotos de productos: Open Food Facts (CC BY-SA)".

### 3. Una regla para "con tu tarjeta"
En `utils/promosBancarias.ts`:

- **`costoFinal(pago)`** = `pagaEnCaja − teDevuelven`. Se usa solo para ordenar las opciones. En pantalla, el reintegro se sigue mostrando aparte.
- **`opcionesDelDia(completas, promosDelDia, tarjetas)`**: para cada cadena completa, su total, la mejor promo calculable y el costo final, ordenadas por costo final.
- **`cifraConTarjeta(...)`**: la primera opción es la cifra principal. Si la mejor sin promo bancaria es otra cadena, o la misma más cara, va al lado como "sin promo bancaria".
- **`mejorDiaDeCadena(total, cadena, promos, tarjetas)`**: recorre los 7 días y devuelve el día de mayor ahorro, para "Otras opciones hoy".

La portada, Mi compra y Mis gastos leen de acá. Sin tarjetas marcadas no se aplica ninguna promo: la cifra queda como hoy, y "Otras opciones" sugiere marcar las tarjetas.

### 4. Una cotización compartida por visita
Un hook `useCotizacionLista(lista, cadenasZona)` guarda en caché del módulo, por clave, la promesa de `cotizarLista`. Así la tarjeta de la portada, "Con qué pagar esta semana" y Mi compra no piden la misma lista tres veces.

### 5. Más barato como vidriera
- **Un producto típico por categoría:** `GET /api/mismo-producto/ejemplos-por-categoria` devuelve `{categoria: id_producto}`. Es el producto con más empresas de cada categoría, sacado del índice en memoria y armado una vez por índice.
- **Selector por rubro:** a partir del `rubro` de cada fila.
  - Limpieza = Limpieza.
  - Higiene = Higiene y Bebés.
  - Otros = No alimentario y Mascotas.
  - Alimentos = el resto.
- **Color de cada cadena:** el de `colorDeCadena`.
- **Detalle:** el de hoy, que se abre al tocar la tarjeta.

### 6. Mis gastos: con qué pagaste y lo que ahorraste
- **Dato nuevo en `Gasto`:** `pago?: { entidad: string; tipo: "descuento" | "reintegro"; porcentaje: number; ahorro: number }`.
  - Al guardar (desde `AnotarMonto` y `CargarTicket`), si el usuario eligió una entidad, se busca la promo vigente de esa entidad para la cadena (`cadenas_sepa` o la cadena elegida) y el día de la semana de la fecha, y se guarda el ahorro con `pagoConPromo`.
  - Queda congelado en el gasto: el archivo de promos cambia todos los meses y los gastos viejos no tienen que recalcularse.
- **"Lo que ahorraste"** suma los descuentos de los tickets (ya existe) y `pago.ahorro`.
- **"Podías ahorrar más"** suma, en los tickets con foto y comparación posible, lo que salía de menos en la cadena más barata (`compararConPrecios`) más la mejor promo de ese día en esa cadena con las tarjetas del usuario. Solo los positivos.
- **Rubros como barras con ícono**, con un mapa de rubro a emoji en un solo lugar. La dona se quita.
- **"Lo que más compraste"**: los primeros 4 de `productosDelMes`, con `FotoProducto` cuando hay `id_producto`.

### 7. Portada: "Con qué pagar esta semana"
- `PromosBancariasHoy` pasa a tener 7 chips de día, con hoy elegido.
- Arriba va "Tu mejor opción" con `cifraConTarjeta` sobre la cotización compartida (solo si hay lista y tarjetas).
- Las promos con un segmento que no marcaste se ven con opacidad baja y la marca "solo Plan Sueldo".
- Sigue debajo de las promos del día.

## Risks / Trade-offs

- **[Open Food Facts lento o caído]** → Timeout de 5 s, 503 sin guardar y el ícono en el frontend. La página nunca espera una foto.
- **[Memoria de Cloud Run]** → El tope es de 3.000 fotos (unos 20 MB) sobre 1 GiB. Se mide en el deploy, como pide la memoria del proyecto.
- **[El ahorro bancario de un gasto viene de un dato curado]** → Se guarda con la fecha y la promo usada. Si después resulta que estaba mal, se corrige el gasto a mano: no se reescriben gastos solos.
- **[Promos incompletas hasta diciembre]** → Sin tarjetas o sin promos, todas las pantallas caen a la versión sin promo bancaria, sin huecos.

## Migration Plan

- `Gasto.pago` es opcional: los gastos guardados no cambian y la clave de almacenamiento es la misma.
- Los dos endpoints son nuevos y no cambian los existentes.
- Volver atrás es revertir el commit.

## Open Questions

- ¿El rubro "Otros" del selector de Más barato vale la pena, o se esconde? Por defecto se muestra, con las categorías no alimentarias.
