# Proposal

## Why

El diseño todavía no convence. A Mi compra, Más barato y Mis gastos les falta estética y les falta decir lo que la gente quiere saber: dónde, cuándo y con qué pagar. Convi, la competencia mejor hecha, se reconoce de un vistazo por las fotos de producto.

Las promos bancarias, recién sumadas, cambian la respuesta a "dónde conviene": un viernes, con la Cuenta Digital, Market le gana a Día. Hoy ese dato queda plegado y no llega a la cifra principal. Las maquetas aprobadas están en `docs/maquetas/diseno-v2.html`.

## What Changes

- **Fotos de producto** por código de barras, desde Open Food Facts, que tiene foto para 22 de 30 básicos medidos y pesan unos 7 KB cada una.
  - Las sirve la API con caché propia, así el celular no le pide nada a terceros.
  - Se cargan a medida que se ven en pantalla.
  - Si un producto no tiene foto, va un ícono.
  - Se nombra a Open Food Facts como fuente.
- **Mi compra:**
  - La cifra de arriba incluye la mejor promo bancaria de hoy para tus tarjetas, con dos opciones lado a lado: sin promo bancaria y con tu tarjeta.
  - Cada producto lleva su foto, sus chips de promo de góndola y "Más barato en X".
  - "Otras opciones hoy" junta las demás cadenas, la compra en 2 súper y el día que conviene cada una.
- **Más barato**, como vidriera:
  - una tarjeta por categoría, con la foto de un producto típico y la cadena que gana con su color;
  - la cadena líder arriba, en una línea;
  - un selector Alimentos · Limpieza · Higiene;
  - el detalle, al tocar.
- **Mis gastos:**
  - **BREAKING (visual):** la dona de rubros pasa a ser barras con ícono.
  - Arranca por "Lo que ahorraste": promos de góndola de tus tickets más promos de tu banco o billetera, y cuánto más podías ahorrar.
  - "Lo que más compraste", con fotos.
  - Al cargar un gasto se puede marcar con qué se pagó (opcional). El ahorro del banco queda guardado con el gasto.
- **Portada:** el bloque de promos bancarias pasa a ser "Con qué pagar esta semana":
  - tu mejor opción de hoy (súper, tarjeta y total de tu lista);
  - chips por día que recalculan;
  - las promos que no podés usar, atenuadas.

## Capabilities

### New Capabilities
- `fotos-de-producto`: la foto de cada producto por su código de barras, servida y guardada en caché por la API, con su atribución y su reemplazo cuando falta.

### Modified Capabilities
- `tu-lista`:
  - la cifra de Mi compra incluye la promo bancaria de tus tarjetas;
  - los productos llevan foto;
  - "Otras opciones hoy" queda a la vista.
- `promos-bancarias`:
  - el bloque de la portada pasa a ser "Con qué pagar esta semana", con la mejor opción y chips por día;
  - "Con qué pagar" deja de estar plegado y alimenta la cifra.
- `mas-barato`: la vidriera de categorías con fotos y el selector por rubro.
- `mis-gastos`:
  - "Lo que ahorraste" arriba;
  - rubros en barras;
  - "Lo que más compraste" con fotos;
  - con qué pagaste cada gasto.

## Impact

- **API:**
  - un endpoint `GET /api/fotos/{id_producto}` que pide a Open Food Facts una sola vez por producto, guarda en memoria y responde con caché larga;
  - tests sin red.
- **Frontend:**
  - en Mi compra: `TuLista`, `ConQuePagar` y `ListaPage`;
  - en Más barato: `QuienGanaPage`;
  - en Mis gastos: `GastosPage`, `EnQueGastaste`, `AnotarMonto`, `CargarTicket` y `TicketGuardado`;
  - en la portada: `PromosBancariasHoy`;
  - un componente de foto nuevo y utilidades de ahorro.
  - `Gasto` suma un campo opcional `pago`; los gastos guardados siguen valiendo.
- **Costo:** sin BigQuery. Por las fotos, salida de red mínima en Cloud Run y una consulta a Open Food Facts por producto nuevo, respetando su límite.
- **Fuera de alcance:**
  - la carga de promos de diciembre (tarea operativa del 1/12);
  - los lectores automáticos;
  - el tope ya consumido.
