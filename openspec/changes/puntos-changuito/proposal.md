## Why

Changuito necesita una razón para que la gente suba sus tickets, y cada ticket confirmado alimenta el ahorro (`ahorro-por-ticket`) y los datos de precios. Un saldo de puntos, simple como el de un banco, premia esa acción sin juego ni gasto, y deja armado el terreno para cuando haya marcas que premien. Se propone ahora, apagado, para llegar al lanzamiento con las reglas ya probadas y revisadas por un abogado.

## What Changes

- Un **saldo de puntos** por persona con cuenta, con su historial de movimientos (suma y nada más: no hay canje).
- Suman **solo los tickets de supermercado** confirmados: **1 punto por cada $ 1.000 gastados en una marca**. Los tickets de otros comercios no suman.
- Los productos de una misma marca se **juntan en esa marca**, y se guarda **cuánto aportó cada producto** (en pesos) para poder hablar con las marcas.
- Quien invita **suma 20 puntos** cuando la persona invitada sube y confirma **su primer ticket de súper**. Instalar la app o aceptar la invitación sola no suma.
- Los **socios fundadores suman el doble** hasta `FECHA_CIERRE_FUNDADORES` (hoy sin fecha: sigue abierto).
- **Sin tope diario**: una compra grande suma completa. **Un ticket cuenta una sola vez** (mismo comprobante y CUIT, aunque lo suban dos personas).
- **Antifraude básico con el CAE**: el lector pasa a devolver el CAE del ticket y la API lo valida (formato, vigencia respecto de la fecha, no repetido).
- El **canje no se muestra**. Texto fijo: "los puntos no tienen valor en dinero; el canje se habilita cuando sumemos marcas".
- El **nombre** ("puntos Changuito", "changos" o "monedas") vive en **una sola constante**; todo texto lo lee de ahí.
- Todo detrás de un interruptor `PUNTOS_ACTIVOS`, **apagado** hasta que un abogado revise los términos (vencimiento, cierre de la app, que no se transfieren).
- Sin rachas, niveles, insignias ni celebraciones. No depende de la foto del plato ni de datos personales. Costo cero en BigQuery.
- Cambia la spec `socios-fundadores`: hoy el cartel no puede mencionar puntos; pasa a poder decir que suman el doble.

## Capabilities

### New Capabilities
- `puntos-changuito`: saldo y movimientos, suma por marca (1 punto cada $ 1.000), detalle por producto, invitación de 20 puntos, doble para fundadores, deduplicación, antifraude con CAE, texto de canje, nombre en una constante, interruptor.

### Modified Capabilities
- `socios-fundadores`: el cartel puede decir que los fundadores suman el doble de puntos; sigue sin montos ni premios concretos.

## Impact

- `api/tickets.py`: el lector devuelve `cae` y su vencimiento; las líneas vinculadas llevan la marca del producto. Lista blanca y prompt actualizados.
- Nuevo `api/puntos.py` (reglas, constantes, endpoints `/puntos` y `/puntos/ticket`), registrado en `api/main.py`.
- Almacén de cuentas (el mismo de `cuenta.py`/`espacio.py`): colecciones `puntos`, `puntos_por_marca` y `tickets_contados`; entran en los topes de escrituras y en el borrado de cuenta.
- `api/espacio.py`: marca de "primer ticket" de quien aceptó una invitación.
- Frontend: una línea de saldo en Mis gastos, el "+N" tras guardar un ticket, y la pantalla del historial.
- `docs/DECISIONES.md`: valores elegidos y pendientes legales.
- Sin cambios en dbt ni consultas a BigQuery. Changuito Empresas no se toca.
