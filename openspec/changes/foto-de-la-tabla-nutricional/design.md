## Context

- `POST /gastos/leer-ticket` recibe fotos en base64, achicadas en el teléfono con `achicarFoto` (unos 400 KB). Tiene un tope de 2,5 MB por foto, un interruptor y `tickets.Topes`: 20 por hora por IP y 2.000 por día. Lee con Gemini (`MODELO_GEMINI`), con JSON y temperatura 0, y `limpiar_lectura` arma la respuesta con campos conocidos.
- `FormularioProducto.tsx` ya maneja "cada 100 g" o "por porción" y valida con los umbrales de la API.
- Las tablas compartidas (`tablas_usuarios.py`) siguen apagadas por interruptor.

## Goals / Non-Goals

**Goals:**
- Cargar un producto sin tabla en menos de 20 segundos.
- No guardar nunca la foto ni datos que no sean la tabla.

**Non-Goals:**
- Reconocer un plato de comida.
- Ingredientes, alérgenos y octógonos.
- Subir la tabla leída a las tablas compartidas sin que el usuario lo pida. Sigue el botón "Compartir la tabla" de siempre.

## Decisions

### Un módulo nuevo y no un caso más de tickets
`api/tabla_del_envase.py` tiene:
- el prompt;
- `leer_con_gemini(cliente, foto)`;
- `limpiar_tabla(crudo)`, que devuelve `{legible, base: "100g" | "100ml" | "porcion", gramos_porcion, tabla, nombre}`.

`limpiar_tabla` acepta solo números entre 0 y 1.000, convierte el sodio a mg si viene en g y descarta todo campo que no conozca. Con `kcal` o `proteinas` faltantes, la lectura es ilegible. Si el envase da kJ y kcal, gana kcal; si da solo kJ, se divide por 4,184.

### El endpoint
`POST /nutricion/leer-tabla` recibe una sola foto, con los mismos límites de tamaño y decodificación. El interruptor es `fotos_de_tickets_activas()`. Los topes salen del mismo objeto `_topes_tickets`, porque el costo de Gemini es uno solo. No valida con `tabla_valida`: devuelve lo que leyó y el formulario valida al guardar, así el usuario ve y corrige el error en vez de perder la lectura.

### En el teléfono
El botón usa `<input type="file" accept="image/*" capture="environment">`, como los tickets, y `achicarFoto`. Mientras lee, el formulario queda deshabilitado con "Leyendo la tabla…". Al volver, completa los campos y marca en color los que vinieron de la foto, para que se revisen.

### Tests sin red
`TABLA_FALSA=porcion|ilegible|kj` sirve lecturas de `fixtures/tablas/`, como `TICKET_FALSO`. Los tests de la API cubren:
- la limpieza: kJ, sodio en g y campos de más;
- los topes;
- el interruptor.

## Risks / Trade-offs

- **Lectura con errores**, como confundir la columna de % VD con los gramos → el usuario revisa antes de guardar y la validación ataja la mayoría. El prompt pide la columna de cantidad y no la de % VD.
- **Costo de Gemini** → comparte los topes con los tickets, y el día que se llega al tope se completa a mano.
- **Envases con dos columnas**, por 100 g y por porción → se prefiere la de 100 g.
