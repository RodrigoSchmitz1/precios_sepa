## 1. API

- [x] 1.1 Tipos `comidas_dia`, `comidas_metas`, `producto_propio` y `comida_guardada` en `espacio.py`, aceptados solo en el espacio personal
- [x] 1.2 Validación de cada tipo, con `nutricion.tabla_valida` en cada tabla, y tope `registros_comidas_por_espacio` en `cuenta.py`
- [x] 1.3 Tests con `AlmacenMemoria`: subir y bajar un día, rechazo en un hogar, gramos imposibles, tabla que no cierra, tope, y que borrar la cuenta borra las comidas

## 2. Teléfono

- [x] 2.1 `comidasGuardadas.ts` marca como pendiente cada día, meta, producto propio o comida guardada que cambia
- [x] 2.2 Ciclo de comidas en `sincronizar.ts`, siempre contra `p_{uid}`, con su propia versión guardada
- [x] 2.3 Al bajar un día con cambios pendientes, juntar las anotaciones por id y volver a subir
- [x] 2.4 "Borrar todo" con sesión sube los borrados
- [x] 2.5 Tests: teléfono nuevo recibe 90 días, usuario en un hogar sube al personal, conflicto de dos teléfonos sin perder anotaciones, borrar todo

## 3. Pantalla y textos

- [x] 3.1 En Mis comidas, una línea con el estado del respaldo: "Respaldado en tu cuenta" o "Solo en este teléfono", con el link para iniciar sesión
- [x] 3.2 Privacidad: qué se guarda de Mis comidas en la cuenta y quién lo ve
- [x] 3.3 `docs/DECISIONES.md`: un registro por día, solo en el espacio personal, conflictos y cuota

## 4. Cierre

- [x] 4.1 Tests de API y frontend, build y `openspec validate comidas-en-la-cuenta`
- [ ] 4.2 Probar entre dos teléfonos con cuentas en modo prueba
- [x] 4.3 Commit, deploy y archivado solo con el OK de Rodrigo
