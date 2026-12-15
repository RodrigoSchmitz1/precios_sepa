# Proposal

## Why

Mis gastos quiere registrar todo lo que gasta la casa, y gran parte no pasa por el súper: la carnicería, la verdulería, el kiosco o la farmacia. Hoy la foto solo sirve para tickets de supermercado. El lector busca productos de SEPA, y un ticket de la carnicería termina "ilegible" o con líneas sin vincular. Lo único que queda es anotar el monto a mano, que es justo la carga que hace abandonar una app de gastos.

En estos comercios no importa cada producto. Importan el comercio, el rubro, la fecha y el total. Eso se puede resolver con una sola lectura y una confirmación de un toque.

## What Changes

- **Un solo botón de foto para cualquier comercio.** El usuario no elige antes qué tipo de ticket es. El lector dice si el ticket es de un súper o de otro comercio y de qué tipo (carnicería, verdulería, panadería, kiosco, farmacia, estación de servicio, bar o restaurante, ferretería, veterinaria, otro). Un ticket de súper sigue el camino de hoy, sin cambios.
- **Ticket de otro comercio = un gasto con rubro y total.** Para estos tickets se leen solo el nombre del comercio, la fecha y el total, sin líneas ni vínculo con SEPA. La página muestra una tarjeta corta: "Carnicería Don Pepe · $ 18.400 · hoy" con el rubro ya puesto y el botón "Guardar". Se puede cambiar el rubro, el monto y la fecha.
- **Carnicería y verdulería suman en los rubros del súper.** La carne comprada en Coto y la de la carnicería van a la misma barra "Carnes". La fruta de la verdulería va a "Verdulería y frutas". Así la vista Rubros responde "cuánto gasto en carne" sin importar dónde se compró. Al tocar el rubro, el gasto de la carnicería aparece como un renglón más, con el nombre del comercio.
- **El rubro se propone solo y se aprende.** El tipo de comercio que lee el modelo propone un rubro: farmacia a Salud, estación de servicio a Transporte, bar a Salidas, ferretería a Casa y arreglos. Si el usuario ya guardó un gasto de ese mismo comercio, gana el rubro de la última vez, con la memoria de carga-rapida-en-gastos. La segunda foto de "Carnicería Don Pepe" se guarda con un toque.
- **Crear el rubro en el momento.** Si nada encaja, por ejemplo con un kiosco, la tarjeta pide elegir el rubro y ofrece "+ Rubro nuevo" en el mismo lugar. El nombre viene propuesto por el modelo ("Kiosco") y se le elige un ícono. Si el usuario había sacado Carnicería o Verdulería de su lista, la tarjeta se la ofrece de nuevo con un toque.
- **También papelitos y comprobantes de pago.** En la verdulería o la carnicería muchas veces no hay ticket fiscal. Hay un papel escrito a mano o se paga con QR o transferencia. El lector acepta las tres cosas: ticket fiscal, nota a mano y captura del comprobante de Mercado Pago o del banco. De la captura se toma a quién se le pagó, la fecha y el monto. Los datos de quien paga (nombre, CVU, CBU o cuenta) no se transcriben.
- **Duplicados.** Un ticket ya cargado se reconoce por comercio, fecha y total, o por el comprobante si lo tiene. Se avisa igual que con los tickets del súper.

## Capabilities

### New Capabilities

Ninguna: todo vive en Mis gastos.

### Modified Capabilities

- `mis-gastos`: leer tickets y comprobantes de cualquier comercio y guardarlos como un gasto con rubro y total, proponer el rubro y crearlo en el momento, y sumar carnicería y verdulería a los rubros de producto.

## Impact

- API: `api/tickets.py` (el prompt de lectura distingue súper de otro comercio y devuelve el tipo de comercio; la limpieza de un ticket de otro comercio sin líneas; no se llama al paso "elegir") y `api/main.py` (`/gastos/ticket` devuelve `tipo: "super" | "comercio"`), con sus tests y fixtures nuevos (`api/fixtures/tickets/`).
- Frontend: `components/gastos/CargarTicket.tsx` (la rama de otro comercio), una tarjeta nueva `TicketDeComercio.tsx`, `utils/rubrosNoSuper.ts` (Carnicería y Verdulería por defecto, el mapa tipo de comercio → rubro y el de rubro propio → rubro de producto), `utils/resumenGastos.ts` (`porRubro` suma Carnicería en Carnes y Verdulería en Verdulería y frutas), `utils/memoriaDeGastos.ts` (recordar por nombre del comercio) y `types`.
- Sin cambios en dbt ni en BigQuery. Los topes de lectura de hoy (20 por hora por IP, 2.000 por día) cubren estos tickets. Cuestan menos que uno de súper porque usan un solo pedido a Gemini y no dos.
- Fuera de alcance: las líneas y los productos de tickets que no son del súper, "Con qué pagaste" y las promos bancarias en otros comercios, compartir una captura desde Mercado Pago a la app (share target) y leer resúmenes de tarjeta.
