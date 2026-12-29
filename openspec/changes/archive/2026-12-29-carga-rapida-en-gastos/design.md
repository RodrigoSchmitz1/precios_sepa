# Design

## Context

- `AnotarMonto.tsx` anota y edita los gastos a mano. Primero se elige el rubro (`select`) y después se escribe el súper (con un `datalist` fijo de 10 súper) o un detalle opcional de hasta 60 caracteres.
- Los gastos viven en `changuito.gastos.v1` (`utils/gastos.ts`). Con cuenta, cada cambio queda pendiente y `utils/sincronizar.ts` lo sube al espacio, al hogar o al personal. Los rubros viajan como un registro único `rubros`, con la lista entera.
- `api/espacio.py` valida cada registro. `_gasto_valido` no rechaza campos de más, y los ids tienen que cumplir `^[A-Za-z0-9_-]{1,64}$`.
- `GastosPage.actualizar` recalcula los topes, marca pendientes, guarda y avisa al sincronizador. Lo anotado nuevo pasa por `guardar`, que suma el hogar por defecto.

## Goals / Non-Goals

**Goals:** anotar un gasto conocido en dos toques, no volver a anotar el alquiler cada mes y no duplicar nada entre dos teléfonos.

**Non-Goals:** fijos del súper o con otra frecuencia, recordatorios o notificaciones, leer resúmenes del banco y aprender categorías de productos.

## Decisions

### D1. La memoria sale de los gastos, no de una clave nueva
`utils/memoriaDeGastos.ts` arma, con una función pura, un mapa `texto normalizado → { rubro | "super", total, creado }`. Normaliza a minúsculas, sin tildes y con los espacios colapsados. Gana el gasto más reciente por `creado`. Para un gasto del súper, el texto es `cadena` y para los demás, `descripcion`; los que no tienen texto no cuentan. Los 10 súper de la lista actual entran como "super" con prioridad menor que cualquier gasto.

Así no hay nada nuevo que guardar, sincronizar ni borrar: "Borrar todos" borra también la memoria, y en un hogar el otro teléfono aprende con los gastos que le llegan.

*Alternativa descartada:* una clave `changuito.gastos.memoria`. Sería otra pieza para sincronizar y para borrar, y podría contradecir a los gastos.

### D2. Un campo único, primero
El formulario queda así: botones para repetir (solo al anotar uno nuevo), "¿Dónde o en qué?" con un `datalist` de la memoria y los súper, rubro, fecha y monto. Al cambiar el texto, si coincide con la memoria, se pone el rubro. Un rubro elegido a mano queda mientras el texto no cambie. Al guardar, en Súper el texto es la `cadena` (obligatoria). En otro rubro es la `descripcion` (opcional, hasta 60): el `maxLength` del campo pasa a 60 solo para ese caso y la validación lo corta.

La guía del monto se muestra como `placeholder` ("$ 18.500"), no como valor: un monto que cambia (la luz) no se guarda sin mirarlo. Editar un gasto usa el mismo formulario, sin botones para repetir ni casilla de fijo.

### D3. Repetir completa, no guarda
`ultimosParaRepetir(gastos, 3)` devuelve los últimos gastos `origen === "mano"` sin `fijo`, por `creado`, sin repetir el par rubro y texto. Tocar uno completa el formulario y pone la fecha de hoy (`hoyEnArgentina`). Guardar sigue siendo un toque aparte, para que el monto se pueda corregir. "Repetir hoy" en `TicketGuardado` abre `AnotarMonto` con `semilla` (el gasto de base) en vez de `gasto` (el que se edita).

### D4. Fijos: plantilla, id determinista y meses salteados
Tipo `GastoFijo`:

```ts
{ id, rubro, descripcion: string | null, monto, dia /* 1-31 */,
  desde /* "AAAA-MM" */, saltear: string[] /* "AAAA-MM" */,
  pago_de?: string | null, reparto?: Record<string, number> | null, actualizado }
```

Se guarda en `changuito.gastos.fijos.v1`, con un máximo de 30 y lectura envuelta como en `gastos.ts`.

`fijosQueFaltan(fijos, gastos, hoy)` es pura. Para cada fijo, recorre los meses desde `max(desde, hoy − 11 meses)` hasta el mes de hoy. En cada mes calcula la fecha `AAAA-MM-` más `min(dia, días del mes)`, aritmética de texto sin `new Date("AAAA-MM-DD")`, y anota si esa fecha es ≤ hoy, el mes no está en `saltear` y no hay un gasto con id `fijo-<idFijo>-<AAAA>-<MM>`. El gasto lleva `origen: "mano"`, el rubro, la descripción, `total = monto`, `fijo: idFijo` y el quién pagó del fijo.

- **El id determinista** evita duplicados entre teléfonos. Si dos teléfonos lo anotan, suben el mismo id y el servidor queda con un registro.
- **`saltear`** evita que un mes borrado vuelva. Al borrar un gasto con `fijo`, su mes se suma al `saltear` del fijo (que se recorta a 13 meses) y el fijo se marca pendiente. Viaja con el fijo, así que el otro teléfono tampoco lo vuelve a anotar.

*Alternativa descartada:* un puntero "último mes anotado". Con dos teléfonos se pisa, y no distingue "lo borré" de "todavía no llegó".

**El primer mes.** Al guardar con "Se repite todos los meses", el gasto recibe el id `fijo-<id>-<mes de su fecha>` y `desde` es ese mes. El generador lo ve y sigue con los siguientes.

**Cuándo se anotan los que faltan.** En `GastosPage`, con un efecto: al montar, al cambiar los fijos y después de cada revisión de la sincronización. Corre solo si hay alguno que agregar, y entonces pasa por `actualizar`, que guarda, marca pendientes y recalcula los topes. No corre en "Solo míos" ni con el ejemplo: los fijos van al espacio actual.

**Editar.** Cambiar el monto o el día en "Tus gastos fijos" toca solo el fijo. "Usar este monto de acá en adelante", al editar un gasto con `fijo`, cambia también `monto` del fijo. Dejar de repetir borra el fijo y deja sus gastos.

### D5. Sincronizar los fijos como los rubros
Un registro `{ id: "fijos", tipo: "fijos", datos: { lista } }`. En la API: `"fijos"` en `TIPOS_DEL_TELEFONO` y `_fijos_validos`, que pide hasta 30 fijos con `id` que cumpla `_ID`, `rubro` que cumpla `_ID`, `descripcion` de hasta 60 o null, `monto` mayor que 0 y hasta 1e9, `dia` de 1 a 31, `desde` `AAAA-MM`, `saltear` de hasta 13 meses `AAAA-MM`, y `pago_de`/`reparto` con las mismas reglas que un gasto. No cuenta para el tope de registros (`CUENTAN_PARA_EL_TOPE`). En el teléfono, `registroDe` y `aplicarRegistros` lo tratan como `rubros`, y entrar o crear un hogar sube los fijos locales igual que los rubros.

El id del gasto, `fijo-` + id del fijo (≤ 20) + `-AAAA-MM`, entra holgado en los 64 caracteres.

## Risks / Trade-offs

- **Dos teléfonos cambian la lista de fijos a la vez:** gana el último que sube, como con los rubros. Un `saltear` puede perderse y el mes borrado volver una vez. Es raro y se ve, así que se acepta.
- **Un fijo creado hace más de 12 meses sin abrir la página:** se anotan solo los últimos 12. Lo dice la spec.
- **Memoria con un texto de dos rubros** ("Farmacity" súper o salud): gana el último. La persona lo cambia y queda aprendido.
- **Formulario reordenado:** los tests de `hogar.test.tsx` que usan `AnotarMonto` se ajustan a los nombres nuevos.
