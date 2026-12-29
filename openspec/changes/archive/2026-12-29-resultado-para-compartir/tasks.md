# Tasks

## 1. Texto

- [x] 1.1 Reusar `diaDeLaSemana` de `utils/promosBancarias.ts` (UTC, sin parsear el texto) para "domingo 6 de diciembre"; si la fecha está mal formada, la línea queda sin fecha
- [x] 1.2 `utils/compartir.ts`: `textoDelResultado` reemplaza a `textoDeLista`, con tests: tres cadenas de cuatro, una sola, faltan productos, sin zona, sin cadena completa, precios de hoy, sin fecha y 14 productos

## 2. Mi compra

- [x] 2.1 `TuLista.tsx`: `datosParaCompartir()` con las completas de la zona, `comparados`, `fecha_datos` y la zona; el botón de arriba la usa
- [x] 2.2 "Mandar el resultado" en la tarjeta de la cifra, sin tarjeta y con tarjeta
- [x] 2.3 Tests de componente: el texto que recibe `navigator.share` desde cada botón, y sin zona

## 3. Cierre

- [x] 3.1 `docs/DECISIONES.md`: sin promos en el mensaje y la fecha del dato
- [x] 3.2 `npm run lint`, `npm test` y `npm run build` en verde
- [x] 3.3 Probar a 414 px (WebKit): el botón entra en la tarjeta sin desbordar
