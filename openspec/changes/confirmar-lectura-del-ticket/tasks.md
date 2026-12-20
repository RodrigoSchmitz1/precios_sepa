# Tasks

## 1. Reglas de corrección

- [x] 1.1 Crear `frontend/src/utils/revisionDeTicket.ts` (corregir renglón, pasar a descuento, agregar, correr nombres arriba/abajo) y verificar con tests de vitest: el nombre cambiado desvincula, cantidad o importe conservan el producto, correr no cambia importes y el caso de seis renglones de `dia_3011` queda bien

## 2. Pantalla de revisión

- [x] 2.1 Mover `RevisarTicket` a `components/gastos/RevisarTicket.tsx` con el texto leído como principal, encabezado compacto, aviso de fecha no leída y barra "Está bien, guardar"; verificar con tests del componente (un toque guarda, suma que no cierra, ticket repetido, "Quién pagó" con problema)
- [x] 2.2 Edición por renglón, descuentos editables, agregar renglón, correr nombres y "Deshacer"; verificar con tests del componente que el gasto guardado lleva las correcciones y que un renglón sin nombre no deja guardar
- [x] 2.3 Pasar las fotos de `CargarTicket` a la revisión y mostrarlas ampliables; verificar con un test que se ven, que al cerrar se conservan las correcciones y que el gasto guardado no las incluye

## 3. Integración

- [x] 3.1 Actualizar `frontend/e2e/ticket.spec.ts` (guardar en un toque, y un recorrido que corrige y corre nombres) y verificar que pasa en Chrome y WebKit con `TICKETS_FALSOS=1`, con `revisarPantalla` sobre la revisión, la edición y la foto
- [x] 3.2 Probar a 375 px en el navegador con un ticket de 20 renglones: botón de guardar visible sin desplazar, sin desplazamiento horizontal, campos de 16 px; dejar captura
- [x] 3.3 Anotar en `docs/DECISIONES.md` qué ataja la revisión y qué no (la persona que confirma sin mirar), y verificar que `npm test`, `npm run lint` y `npm run build` pasan
- [x] 3.4 Quitar la columna del IVA del final del nombre en `api/tickets.py`, con test de lo que se saca y lo que se conserva
