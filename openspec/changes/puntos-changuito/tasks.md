## 1. Constantes y reglas puras

- [x] 1.1 Crear `api/puntos.py` con el bloque de constantes (nombre, pesos por punto, 20 de invitada, 30 días máximos, texto de canje) y `PUNTOS_ACTIVOS` apagado por defecto
- [x] 1.2 Función pura que agrupa las líneas de un ticket por marca (marca y producto salen del índice, normalizando la marca) y calcula puntos con resto acumulado y doble de fundadores (fecha de cierre sin definir = abierto)
- [x] 1.3 Función pura `validar_cae(cae, fecha_compra, vto, hoy)` y claves irreversibles `clave_ticket` y `clave_cae`
- [x] 1.4 Tests unitarios: varias marcas, resto que se acumula, línea sin vincular o sin marca, importes que superan el total, otro comercio no suma, fundador antes y después del cierre, CAE inválido/repetido/viejo, ticket futuro

## 2. El lector devuelve el CAE

- [x] 2.1 Agregar `cae` y su vencimiento al prompt y a la lista blanca de `limpiar_lectura`
- [x] 2.2 Actualizar fixtures de `api/fixtures` y `test_tickets.py`; verificar que ningún dato de la persona (DNI, tarjeta, nombre) pasa la lista blanca
- [ ] 2.3 Medir lectura del CAE con tickets reales de varias cadenas y anotar el resultado en `docs/DECISIONES.md`

## 3. Libro de puntos

- [x] 3.1 Colecciones `puntos/{uid}`, `puntos_por_marca/{uid}/marcas/{marca}` (pesos acumulados, puntos y mapa de productos con pesos y tickets) y `tickets_contados/{clave}`; suma en transacción con `create` de la clave (una vez por ticket, también entre dos personas)
- [x] 3.2 Sin tope diario: una compra grande suma completa; el test lo fija con un ticket de $ 250.000
- [x] 3.3 Suma 20 puntos a quien invita en el primer ticket de súper válido de la invitada (una vez, sin autoinvitación, sin cuentas con actividad previa)
- [x] 3.4 Endpoints `GET /puntos` (saldo, marcas) y `POST /puntos/ticket` con sesión; apagados devuelven vacío; el cliente no manda cantidades ni marcas
- [x] 3.5 Contar las escrituras en los topes de `cuenta.py` y sumar los datos al borrado de cuenta (borra saldo, historial y detalle por marca, conserva las claves)
- [x] 3.6 Tests: marca con varios productos y su detalle, duplicado, concurrencia de dos personas, ticket grande sin tope, invitada, fundador, interruptor apagado, borrar cuenta, sin consultas a BigQuery

## 4. Frontend

- [x] 4.1 Leer nombre, valores y texto de canje de la API (nunca escritos a mano) y no pintar nada con el interruptor apagado
- [x] 4.2 Línea de saldo en Mis gastos y "+N" con motivo en el resumen tras guardar un ticket; mensaje claro si no sumó (otro comercio, duplicado, viejo, sin CAE, sin cuenta)
- [x] 4.3 Pantalla de historial con saldo, puntos por marca (al abrir una, lo que aportó cada producto), movimientos y el texto fijo; sin botón de canje, premios, vencimiento, rachas, niveles ni insignias
- [x] 4.4 Cartel de socios fundadores: sumar el doble cuando los puntos están activos, sin montos ni fechas
- [ ] 4.5 Probar en 375-414 px (iPhone WebKit) con foco en que no haya desplazamiento horizontal ni objetivos chicos

## 5. Cierre

- [x] 5.1 Agregar los puntos y el CAE a la página de privacidad (qué se guarda, la clave irreversible, el detalle por marca y producto, qué pasa al borrar la cuenta)
- [x] 5.2 Registrar en `docs/DECISIONES.md` valores elegidos, supuestos y el pendiente legal (vencimiento, cierre de la app, intransferibilidad)
- [ ] 5.3 Correr `/auditar` sobre lo tocado y los tests de la API y del frontend
- [ ] 5.4 No encender `PUNTOS_ACTIVOS` ni desplegar a producción hasta tener los términos revisados por un abogado y el OK de Rodrigo
