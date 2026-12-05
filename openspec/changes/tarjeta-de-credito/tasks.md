# Tasks

## 1. Sumar un gasto desde fuera de Mis gastos (arregla la compra online con cuenta)

- [x] 1.1 `sumarGastoDesdeAfuera`: hogar por defecto, `agregarGasto`, guardar y marcar pendiente con cuenta; test que falla hoy con `ConfirmarCompraOnline` en Mi compra y una cuenta (el gasto no queda pendiente)
- [x] 1.2 `ConfirmarCompraOnline` sin `onGuardar` y `GastosPage.guardar` usan la misma regla de hogar por defecto (tests)

## 2. Navegación

- [x] 2.1 `secciones.ts`: Tarjeta en `BARRA_CELULAR` en lugar de Buscar, Buscar primero en `MENU_MAS`, Tarjeta en `SECCIONES`; ruta `/tarjeta` perezosa (tests de barra, Más marcado en `/mismo-producto` y menú)

## 3. Modelo y lo que viene (funciones puras)

- [x] 3.1 `utils/tarjetaCredito.ts`: tipos, leer y guardar (`changuito.tarjeta.v1`, tope 2.000, validación al leer), mes de la primera cuota según el cierre (cierre 31 en meses cortos), cuotas en centavos con el resto en la primera (tests con los escenarios de la spec)
- [x] 3.2 `proximosPagos`: meses desde el actual, pesos y dólares aparte, por tarjeta, cuotas del mes y los que terminan; aritmética de meses sin `Date` (tests)
- [x] 3.3 Repetidos: misma tarjeta, fecha y monto (tests)

## 4. Pantalla Tarjeta

- [x] 4.1 `TarjetaPage`: sin tarjetas, explicación y alta de la primera (cierre 25); tus tarjetas (renombrar, cierre, sacar con confirmación y cantidad de consumos)
- [x] 4.2 Anotar y editar un consumo a mano con `CampoMonto`, cuotas 1-24, moneda, mes de la primera cuota corregible, aviso de repetido y última tarjeta recordada; borrar con confirmación (tests)
- [x] 4.3 Lo que viene: meses con su total, por tarjeta, dólares aparte, abrir un mes con sus cuotas y "Terminás: …" (tests)
- [x] 4.4 Sumar a Mis gastos: súper o rubro, `de_tarjeta` en el gasto, "En Mis gastos" mientras el gasto exista (tests)

## 5. Privacidad y cierre

- [x] 5.1 `/privacidad`: sección de la tarjeta (test)
- [x] 5.2 `docs/DECISIONES.md`: Buscar a Más, sin PDF (anotar a mano), aparte de Mis gastos
- [x] 5.3 vitest, tsc, eslint y recorrido a 414 px (sin desbordes; teclado numérico en montos)
