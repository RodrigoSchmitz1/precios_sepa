# Design

## Context

Estado al 14-12-2026, visto en el código:

- `api/tickets.py` lee con Gemini en dos pasos. El paso 1 (`PROMPT_LEER`) habla de "tickets de supermercados" y devuelve cabecera más líneas por foto. El paso 2 (`elegir_con_gemini`) vincula las líneas sin código. `limpiar_lectura` devuelve `{"legible": False}` si `es_ticket` es falso. `/gastos/ticket` en `api/main.py` arma la respuesta con `vincular`.
- Los rubros que no son del súper viven en `frontend/src/utils/rubrosNoSuper.ts`: 9 por defecto, una clave fija por rubro, la lista en `localStorage` (`changuito.rubros.v1`), un máximo de 20 y `problemaDelNombre`, que no deja repetir un rubro del súper. Un `Gasto` con `rubro` es un gasto que no es del súper. `resumenGastos.porRubro` los pone aparte con `PREFIJO_NO_SUPER`.
- Los rubros de producto del súper salen de `/gastos/estado` (categoría → rubro). Ya existen "Carnes", "Verdulería y frutas" y "Panadería".
- `utils/memoriaDeGastos.ts` (carga-rapida-en-gastos) recuerda el rubro por el texto del gasto: `descripcion` si tiene rubro, `cadena` si es del súper.

## Goals / Non-Goals

**Goals**: una foto de cualquier comercio se convierte en un gasto con rubro y total en uno o dos toques; la memoria y la creación del rubro en el momento; carnicería y verdulería comparables con lo que se compra en el súper.

**Non-Goals**: productos o líneas de comercios que no son súper, promos bancarias fuera del súper, share target de Android/iOS.

## Decisions

### D1. Una sola lectura, el modelo clasifica

El prompt del paso 1 pasa a decir "ticket, nota o comprobante de pago de un comercio de la Argentina" y suma dos campos: `tipo` (`"super"` o `"comercio"`) y `tipo_comercio` (enum cerrado: `carniceria`, `verduleria`, `panaderia`, `kiosco`, `farmacia`, `estacion_de_servicio`, `bar_restaurante`, `ferreteria`, `veterinaria`, `otro`), más `nombre_comercio` y `rubro_sugerido` (texto libre corto, por ejemplo "Kiosco", solo para el caso `otro` o sin rubro). Con `tipo = "comercio"` se ignoran las líneas y no se llama al paso 2. Así ese ticket cuesta un solo pedido.

*Alternativa descartada:* que el usuario elija antes "súper" u "otro comercio". Suma un toque en cada carga y se equivoca cuando la persona no sabe si el chino cuenta como súper. El modelo lo distingue mejor y el usuario corrige en la tarjeta.

*Regla para un ticket dudoso:* si la cadena coincide con una de SEPA (`cadenas_del_ticket` por CUIT o nombre), el ticket es de súper aunque el modelo diga `comercio`. El CUIT manda.

### D2. Respuesta de la API

`/gastos/ticket` devuelve `{"legible": true, "tipo": "super", "ticket": ...}` como hoy, o `{"legible": true, "tipo": "comercio", "comercio": {"tipo_comercio", "nombre", "fecha", "total", "comprobante", "rubro_sugerido"}}`. `limpiar_lectura` arma el objeto `comercio` solo con esos campos (la misma defensa que hoy contra DNI y tarjeta). `nombre` se corta a 40 caracteres. Si `total` falta, igual es `legible` con `total: null` y la página abre "Anotar el monto" (requirement "Foto que no se puede leer").

`tipo_comercio` fuera del enum pasa a `otro`.

### D3. Privacidad de los comprobantes de pago

El prompt agrega a la lista de cosas que no se transcriben: nombre, CVU, CBU, alias y número de cuenta de quien paga, y el número de operación. `nombre` es a quién se le pagó. Puede ser una persona física (un verdulero monotributista), pero el usuario lo ve, queda solo en su teléfono o en su hogar y él lo puede editar. Un test con un fixture de captura verifica que la respuesta no trae el CVU ni el nombre del pagador aunque el modelo los devuelva.

### D4. Mapa tipo de comercio → rubro, en un solo lugar

En `rubrosNoSuper.ts`:

```
RUBRO_DE_COMERCIO = {
  carniceria: "carniceria", verduleria: "verduleria",
  farmacia: "salud", estacion_de_servicio: "transporte",
  bar_restaurante: "salidas", ferreteria: "hogar", veterinaria: "mascotas",
  // panaderia, kiosco, otro: sin rubro, se pregunta
}
```

El orden para proponer es: memoria del comercio, después este mapa si la lista del usuario tiene esa clave, después nada. "Otros gastos" no se preselecciona: un gasto que cae ahí sin que nadie lo elija es un gasto mal clasificado.

### D5. Carnicería y Verdulería: rubros propios que suman en un rubro de producto

Se agregan dos claves por defecto, `carniceria` 🥩 "Carnicería" y `verduleria` 🥬 "Verdulería" (los nombres no chocan con `problemaDelNombre`: "Carnes" y "Verdulería y frutas" son distintos). Un mapa `RUBRO_PRODUCTO_DE = { carniceria: "Carnes", verduleria: "Verdulería y frutas" }` le dice a `porRubro` que sume esos gastos en la barra del rubro de producto y no en una fila aparte. `productosDeRubro` agrega un renglón por gasto con el nombre del comercio.

*Por qué no guardarlos como gasto del súper con una línea ficticia de categoría "Carnes":* se colarían en "Tu mes en la cadena más barata", en la cobertura de vinculación y en Mismo producto, que suponen productos de SEPA. Con un rubro propio esos cálculos ya los excluyen (tienen `rubro`).

*Usuarios con lista guardada:* no se reescribe su lista. La primera vez que llega un ticket de carnicería o verdulería y la clave falta, la tarjeta ofrece "Agregar Carnicería" con un toque (requirement "Carnicería y verdulería por defecto"). Si el usuario la renombró, se respeta el nombre: manda la clave.

### D6. Memoria por comercio

El gasto se guarda con `descripcion = nombre del comercio`, así que `memoriaDeGastos` ya lo recuerda sin cambios. Lo que se agrega es una normalización más floja para comparar nombres leídos por el modelo ("CARNICERIA DON PEPE S.R.L." contra "Carnicería Don Pepe"): sacar sufijos societarios (`srl`, `sa`, `sas`, `de`) además de mayúsculas y tildes. Va en `normalizarTexto`, que es la regla única.

### D7. Duplicados

La clave es el `comprobante` si existe. Si no, `normalizarTexto(nombre) + fecha + total`. Se reutiliza el aviso de "Un ticket no se carga dos veces".

### D8. Tarjeta `TicketDeComercio.tsx`

Va a 375 px: una fila con el ícono del rubro y el nombre (editable), el monto grande (`CampoMonto`), la fecha y un selector de rubro en chips horizontales con "+ Rubro nuevo" al final. "+ Rubro nuevo" despliega en el lugar el mismo editor de `TusRubros` (se extrae `EditarRubro` a un componente compartido). "Guardar" queda abajo y fijo. Si hay hogar, se usa el mismo selector de "quién pagó" que hoy.

## Risks / Trade-offs

- **El modelo clasifica mal un súper chico como comercio** → la regla del CUIT (D1) cubre las cadenas de SEPA. Para el resto, guardarlo como comercio es un mal menor: igual queda el total.
- **Costo de Gemini**: mismo tope por IP y por día. Un ticket de comercio usa un pedido en vez de dos. No toca BigQuery.
- **Nombre de una persona física como comercio** (D3): se acepta porque el dato es del propio usuario y no sale de su teléfono u hogar.
- **Carnes mezcla dos orígenes**: al abrir el rubro se ve de dónde vino cada peso, así que no se pierde precisión.

## Open Questions

- ¿Panadería suma en el rubro "Panadería" del súper, igual que la carne (un tercer rubro por defecto)? Hoy queda sin rubro y se pregunta. Es fácil agregarlo al mapa de D5.
- ¿Se aceptan capturas de comprobante de pago desde el primer día o en una segunda etapa? Están incluidas, pero se pueden recortar sin tocar el resto.
