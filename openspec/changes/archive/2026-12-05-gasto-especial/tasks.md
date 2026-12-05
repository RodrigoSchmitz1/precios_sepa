# Tasks

## 1. API

- [x] 1.1 `api/especial.py`: interruptor `ESPECIALES_ACTIVOS`, `GET /api/especiales/estado`, crear (id, clave, hash, participantes validados), leer con `X-Clave-Especial` y el mismo 404 para clave mala o inexistente
- [x] 1.2 Operaciones en una transacción: anotar, editar, borrar, saldar, sumarme, cerrar, reabrir; cerrado rechaza cambios de gastos; validación de largos, montos y fechas
- [x] 1.3 Topes en `TOPES` (participantes, gastos, creaciones por IP por día), `UsoDiario` compartido, cuerpo de 8 KB, `purgar_en` renovado sin escribir en cada apertura y purga diaria
- [x] 1.4 Tests con el almacén en memoria: crear y leer, clave mala, dos anotaciones a la vez no se pisan, cerrado, cada tope con su motivo, purga a los 180 días, apagado responde 404

## 2. Frontend: datos y saldo

- [x] 2.1 `utils/especial.ts`: cliente (estado, crear, leer, cambiar), lista del teléfono `changuito.especiales.v1`, link con la clave en el `#`
- [x] 2.2 `saldoDelEspecial`: convierte gastos y pagos y llama a `saldoDelHogar` (tests con los escenarios de la spec: cabaña, cena y saldar)

## 3. Frontend: pantallas

- [x] 3.1 Mis gastos: tarjeta "Gastos especiales" (solo con el servicio prendido), crear con nombre y participantes, lista del teléfono y sacar de la lista; no suma al mes (tests)
- [x] 3.2 `EspecialPage` en `/especial/:id` (perezosa): quién sos, sumarse, anotar/editar/borrar con `CampoMonto` y "entre quiénes", saldo y "Saldado", cerrar y reabrir, compartir y actualizar; errores y apagado (tests con la API simulada)

## 4. Privacidad y cierre

- [x] 4.1 `/privacidad`: sección de gastos especiales (test)
- [x] 4.2 `docs/DECISIONES.md`: un documento por gasto especial, la clave en el `#`, sin cuenta
- [x] 4.3 pytest, vitest, tsc, eslint y recorrido a 414 px con la API local en memoria
