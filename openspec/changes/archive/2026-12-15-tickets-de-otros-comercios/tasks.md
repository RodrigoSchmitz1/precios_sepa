# Tasks

Supuestos para las Open Questions de design.md (cambiarlos antes de aplicar si Rodrigo decide otra cosa): Panadería no suma en el rubro de producto y se pregunta; las capturas de comprobante de pago entran desde el primer día.

## 1. Lectura en la API

- [x] 1.1 `api/tickets.py`: ampliar `PROMPT_LEER` (ticket, nota a mano o comprobante de pago; `tipo`, `tipo_comercio` con enum cerrado, `nombre_comercio`, `rubro_sugerido`; no transcribir nombre, CVU, CBU, alias, cuenta ni número de operación de quien paga) y una constante `TIPOS_DE_COMERCIO`. Verificar con un test que el prompt nombra cada tipo de la constante
- [x] 1.2 `limpiar_lectura`: con `tipo = "comercio"`, devolver solo `{tipo_comercio, nombre (≤ 40), fecha, total | null, comprobante, rubro_sugerido (≤ 30)}`; un tipo desconocido pasa a `otro`. Tests en `api/test_tickets.py`: carnicería, captura de Mercado Pago con CVU y nombre del pagador en el crudo (no salen), nota sin total, tipo inventado
- [x] 1.3 Regla del CUIT (D1): si `cadenas_del_ticket` encuentra una cadena de SEPA, el ticket es `super` aunque el modelo diga `comercio`. Test con un crudo de Coto marcado `comercio`
- [x] 1.4 `api/main.py` `/gastos/ticket`: con `comercio` responder `{"legible": true, "tipo": "comercio", "comercio": ...}` sin llamar a `vincular` ni a `elegir`; con súper agregar `"tipo": "super"`. Fixtures nuevos en `api/fixtures/tickets/` (carniceria.json, mercadopago.json) y modo `tickets_falsos` que los pueda servir. Verificar con un test de endpoint que el paso elegir no se llama
- [x] 1.5 `docs/DECISIONES.md`: un pedido en vez de dos para comercios, la regla del CUIT y qué no se transcribe de un comprobante

## 2. Rubros y resumen (frontend, lógica pura)

- [x] 2.1 `types`: `RespuestaLecturaTicket` con la variante `tipo: "comercio"` y el tipo `ComercioLeido`
- [x] 2.2 `utils/rubrosNoSuper.ts`: Carnicería 🥩 y Verdulería 🥬 en `RUBROS_NO_SUPER` (antes de "Otros gastos"), `RUBRO_DE_COMERCIO`, `RUBRO_PRODUCTO_DE` y `rubroPropuesto(comercio, rubros, memoria)` con el orden de D4. Tests: memoria gana, mapa con clave presente, clave sacada → null, kiosco → null, nunca "otros"
- [x] 2.3 `normalizarNombre`: sacar sufijos societarios (srl, sa, sas) además de tildes y mayúsculas. Tests: "CARNICERIA DON PEPE S.R.L." = "Carnicería Don Pepe", y que no se rompan los casos de carga-rapida
- [x] 2.4 `utils/resumenGastos.ts`: `porRubro` suma Carnicería en "Carnes" y Verdulería en "Verdulería y frutas"; `productosDeRubro` agrega un renglón por gasto con el nombre del comercio. Tests con el escenario de $ 15.000 + $ 18.400 = $ 33.400, y un rubro renombrado que sigue sumando por clave
- [x] 2.5 Duplicados (D7): `yaCargado` reconoce un gasto de comercio por comprobante o por nombre normalizado + fecha + total. Tests con y sin comprobante

## 3. Pantalla

- [x] 3.1 Extraer `EditarRubro` de `TusRubros.tsx` a un componente compartido sin cambiar su comportamiento (los tests de Tus rubros siguen en verde)
- [x] 3.2 `components/gastos/TicketDeComercio.tsx`: nombre editable, `CampoMonto`, fecha, chips de rubro con el propuesto marcado, "+ Rubro nuevo" con el nombre sugerido y el tope de 20, "Agregar Carnicería/Verdulería" si falta la clave, quién pagó si hay hogar y "Guardar". Guarda `{origen: "foto", rubro, descripcion: nombre, lineas: [], total, fecha, comprobante}`. Tests: guardar con un toque, cambiar rubro, crear rubro, lista llena, sin rubro propuesto el botón espera la elección
- [x] 3.3 `CargarTicket.tsx`: según `tipo`, la revisión de súper de hoy o `TicketDeComercio`; sin total, abrir `AnotarMonto` con `semilla` del nombre y rubro; aviso de duplicado. Textos de la pantalla de fotos: "Ticket, nota o comprobante de cualquier comercio". Tests en `GastosPage.test.tsx` con la API simulada para los tres caminos
- [x] 3.4 Revisar a 375 y 414 px con el WebKit de Playwright (`reference_probar_en_iphone`): la tarjeta sin desplazamiento horizontal, campos de 16 px y "Guardar" visible con el teclado abierto
- [x] 3.5 Editar un gasto de otro comercio ya guardado (pedido de Rodrigo, 14-12): `puedeEditarseAMano` acepta los de foto con rubro y sin líneas; pasado al súper queda `origen: "mano"`. Tests de la regla y de la pantalla

## 4. Cierre

- [ ] 4.1 Probar con fotos reales (una carnicería, una verdulería con nota a mano, una captura de Mercado Pago y un kiosco) en el entorno local con Gemini real, y anotar el resultado en `docs/DECISIONES.md`
- [x] 4.2 `npm run lint`, `npm test`, `npm run build` y `pytest api` en verde

## Workflow follow-up

- Deploy solo con el OK de Rodrigo (`--source`, sin `--set-env-vars`).
- Archivar el change después de probarlo en producción con un ticket real.
