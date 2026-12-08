# Tasks

## 1. Lógica pura

- [x] 1.1 `types`: `Gasto.fijo?: string` y `GastoFijo`
- [x] 1.2 `utils/memoriaDeGastos.ts`: `normalizarTexto`, `memoriaDeGastos(gastos)`, `rubroRecordado(memoria, texto)` y `ultimosParaRepetir(gastos, n)`, con tests (tildes, mayúsculas, último gana, súper conocido, sin texto, fijos y fotos afuera)
- [x] 1.3 `utils/gastosFijos.ts`: leer y guardar (envuelto, tope 30), `fechaDelMes(mes, dia)`, `mesesEntre`, `fijosQueFaltan(fijos, gastos, hoy)`, `idDelGastoFijo`, `saltearMes` y `fijoDesdeGasto`, con tests (antes del día, mes corto, febrero bisiesto, tope de 12 meses, `saltear`, id existente, dos generaciones dan los mismos ids)

## 2. API

- [x] 2.1 `api/espacio.py`: `fijos` en `TIPOS_DEL_TELEFONO` y `_fijos_validos`
- [x] 2.2 Tests: lista válida, más de 30, día 0 o 32, monto negativo, `desde` mal formado, `reparto` que no suma 100, id distinto de "fijos"

## 3. Sincronizar

- [x] 3.1 `utils/sincronizar.ts`: `registroDe` y `aplicarRegistros` con `fijos`; al crear o entrar a un hogar se suben los fijos locales
- [x] 3.2 Tests: subir, recibir, no pisar un pendiente y un mismo id de gasto fijo desde dos lados

## 4. Formulario

- [x] 4.1 `AnotarMonto`: campo "¿Dónde o en qué?" primero con `datalist`, rubro que se pone solo y se respeta a mano, guía del monto, botones para repetir, `semilla`, casilla "Se repite todos los meses" (solo nuevo y no súper) y casilla "Usar este monto de acá en adelante" (solo al editar un gasto con `fijo`)
- [x] 4.2 `TicketGuardado`: "Repetir hoy" en los gastos a mano y la etiqueta "Fijo"
- [x] 4.3 `TusGastosFijos.tsx`: lista, cambiar monto y día, dejar de repetir con confirmación, vacía sin mostrarse
- [x] 4.4 `GastosPage`: estado de fijos, generar los que faltan, borrar un gasto fijo saltea el mes, guardar con fijo crea la plantilla y la marca pendiente
- [x] 4.5 Tests de componentes y de página: Edenor recuerda Servicios, repetir y guardar, crear un fijo y ver el mes siguiente (con `hoy` simulado), borrar y no vuelve, monto de acá en adelante y ajustes de `hogar.test.tsx`

## 5. Cierre

- [x] 5.1 `docs/DECISIONES.md`: memoria derivada, id determinista y `saltear`
- [x] 5.2 `npm run lint`, `npm test`, `npm run build` y los tests de la API en verde
- [x] 5.3 Probar a 414 px (WebKit): anotar, repetir, fijo y Movimientos sin desplazamiento horizontal
