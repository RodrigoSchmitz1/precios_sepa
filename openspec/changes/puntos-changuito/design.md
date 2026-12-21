## Context

- Los tickets se leen en `POST /gastos/leer-ticket` (público, sin cuenta, `api/tickets.py`). La lectura limpia a una lista blanca; hoy devuelve `cuit_comercio` y `comprobante` solo para súper, y no devuelve el CAE (el prompt solo le dice que no confunda su vencimiento con la fecha).
- Las cuentas y el espacio sincronizado viven en el almacén de `cuenta.py` / `espacio.py` (con topes de escrituras por día). Las invitaciones son las del hogar (`/hogar/invitar`, 7 días).
- El distintivo de fundador es un registro `fundador` con el mes de alta; la fecha de cierre ya está pensada en una sola constante (`socios-fundadores`).
- `ahorro-por-ticket` define qué es un ticket de súper y cuándo se guarda; los puntos dependen de él y no lo cambian.

## Goals / Non-Goals

**Goals:** saldo simple con historial; sumar por ticket de súper confirmado y por el primer ticket de una invitada; doble para fundadores; sin tope diario; una vez por ticket; antifraude básico con CAE; todo apagable; costo cero en BigQuery.

**Non-Goals:** canje, premios, vencimiento, transferencias, rachas/niveles/insignias, validar el CAE contra ARCA (requiere un servicio externo), puntos para Changuito Empresas, depender de la foto del plato.

## Decisions

**D1. El libro de puntos vive en el almacén de cuentas, no en BigQuery.** Colección `puntos/{uid}` con `saldo` y `movimientos` (fecha, motivo, cantidad, puntos base y si fue doble), escrita en una transacción junto con la clave del ticket. Alternativa descartada: una tabla en BigQuery (rompe costo cero y no es transaccional).

**D2. Se suma en un endpoint nuevo, con sesión: `POST /puntos/ticket`.** El cliente manda los datos del ticket ya confirmado (CUIT, comprobante, CAE, fecha, tipo). No se suma desde `leer-ticket` porque es público y solo lee. Los puntos se deciden en el servidor; el cliente no manda cantidades ni marcas. Riesgo asumido: un cliente puede inventar el ticket; el antifraude lo limita, no lo elimina (ver Riesgos).

**D3. Clave de ticket: `sha256(cuit|comprobante)` en `tickets_contados/{clave}`, global.** Crear el documento con `create` (falla si existe) garantiza "una sola vez" aunque lo suban dos personas a la vez. Se guarda además `sha256(cae)` para frenar el mismo CAE con otro comprobante. Se guardan solo los resúmenes, nunca el CUIT ni el comprobante. No se borran con la cuenta.

**D4. El lector pasa a devolver `cae` y su vencimiento** (lista blanca de `limpiar_lectura` y prompt, que sigue prohibiendo datos de la persona). El CAE es dato del comercio, no personal. Solo suman tickets de súper con CUIT + comprobante + CAE legibles; los de otros comercios no suman, así que no hace falta ampliar su lectura.

**D5b. Plausibilidad del ticket:** CUIT con dígito verificador, total mayor que cero y hasta `MAXIMO_TOTAL_TICKET` ($ 5.000.000; no es un tope diario, es un error de lectura o un abuso), y los importes de líneas (antes de descuentos) no pueden pasar del total más los descuentos más un 5 %; el cliente manda la suma de descuentos. Las rutas exigen que la cuenta exista y no esté borrándose (`cuenta_o_falla`).

**D5. Reglas del CAE (sin red):** 14 dígitos; no todos iguales ni secuencia trivial; vencimiento ≥ fecha de compra; fecha de compra no futura y de hasta `DIAS_MAXIMOS_TICKET` días; CAE no repetido. Valor inicial 30 días, a confirmar con Rodrigo.

**D6. Valores en `api/puntos.py`, un solo bloque de constantes**, que la API entrega al frontend junto con el nombre: `NOMBRE_PUNTOS`, `PESOS_POR_PUNTO` (1.000), `PUNTOS_INVITADA` (20), `DIAS_MAXIMOS_TICKET` (30), `TEXTO_CANJE` y `FECHA_CIERRE_FUNDADORES` (se reusa la de `socios-fundadores`). El texto del canje es fijo y habla del concepto ("los puntos no tienen valor en dinero..."), no del nombre; el nombre se usa solo donde se muestra la marca (saldo, "+N", encabezados).

**D6b. Puntos por marca, con detalle por producto.** El cliente manda las líneas confirmadas (`id_producto`, `importe`); el servidor busca la marca y el producto en el índice en memoria (el de `_indice_mismo_producto`, sin BigQuery) y descarta lo que no esté o no tenga marca. La marca se normaliza (mayúsculas, sin tildes, espacios). Los importes de las líneas no pueden sumar más que el total del ticket (con tolerancia por redondeo). Por marca se guarda `puntos_por_marca/{uid}/marcas/{marca}` con `pesos_acumulados`, `puntos` y un mapa `productos` (`id_producto` -> `pesos`, `tickets`). Puntos de la marca = piso(pesos_acumulados / 1.000); cada ticket suma la diferencia, así el resto no se pierde. No se guarda el comercio ni la sucursal: el dato útil para las marcas es qué producto, no dónde. El saldo es la suma de los puntos de las marcas más los de invitaciones.

**D7. Invitada: quien invita suma cuando la invitada confirma su primer ticket válido.** Se usa la invitación del hogar ya aceptada (`espacio.py`). Se guarda en el perfil de la invitada `invitada_por` y `primer_ticket_contado`. No suma si la cuenta de la invitada tiene tickets contados anteriores a la invitación, ni si invitante e invitada son el mismo uid. Supuesto: la suma es para quien invita, no para quien es invitada (el pedido no lo aclara).

**D8. Fundadores: multiplicador ×2 al sumar** (sobre los puntos que da el ticket, no sobre los pesos acumulados) si la cuenta de la persona se creó antes de `FECHA_CIERRE_FUNDADORES` y hoy es anterior a esa fecha (sin fecha = abierto). Lo decide el servidor con `cuentas/<uid>.creado`; no se lee el registro `fundador` que sube el teléfono, que cualquiera puede inventar. El borde es el mismo que el del cartel y el distintivo: el día del cierre ya no. Aplica a marcas e invitación. Se guarda en el movimiento si fue doble: nada se recalcula después.

**D9. Sin tope diario (decisión de Rodrigo): una compra grande no se limita.** El freno al abuso es por ticket (D3, D5) y, para invitaciones, el primer ticket válido y no contar cuentas con actividad previa.

**D10. Interruptor `PUNTOS_ACTIVOS`** por variable de entorno, apagado por defecto (patrón de `SENALES_ACTIVAS`). Apagado: los endpoints responden vacío y el frontend no pinta nada.

**D11. Pantalla mínima:** una línea de saldo en Mis gastos, "+N" en el resumen tras guardar un ticket (con motivo si no sumó) y una pantalla de historial con el texto fijo. Sin animaciones ni cifras decorativas.

## Risks / Trade-offs

- **Fraude por tickets inventados o ajenos**: el CAE sin validar contra ARCA frena repetidos y datos absurdos, no tickets falsos bien armados. Sin tope diario el fraude no se frena por volumen; mitigación: puntos sin valor en dinero y no hay canje. Antes de que haya canje hay que revisar este punto (¿validación contra ARCA? ¿señales de uso? ¿un control por ticket?).
- **Cuentas múltiples para cobrar invitaciones**: se limita con el primer ticket válido y no contar cuentas con actividad previa; abuso residual aceptado porque no hay canje.
- **Escrituras del almacén**: un ticket que suma escribe el libro, las claves y un documento por marca (un ticket de súper puede tener muchas marcas); entra en `escrituras_por_dia` de `cuenta.py`. Si se agota la cuota de escrituras del día, ese ticket no suma y se avisa (no es un tope de puntos).
- **Lectura del CAE por el modelo**: puede fallar; falla seguro (no suma). Hay que medir con tickets reales antes de encender.
- **Legal**: vencimiento, cierre de la app e intransferibilidad no están decididos; por eso el interruptor apagado y sin vencimiento visible.
- **Cambia una spec de promesa**: `socios-fundadores` hoy prohíbe mencionar puntos; se modifica con cuidado para no prometer montos.

## Open Questions

1. ¿Los 20 puntos de invitación son para quien invita (supuesto) o también para la invitada?
2. Nombre final de los puntos (constante, no bloquea).

Decididas: antigüedad máxima 30 días; sin cuenta no suma; sin tope diario.
