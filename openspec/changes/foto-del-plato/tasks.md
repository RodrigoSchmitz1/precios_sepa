## 1. Base de platos

- [x] 1.1 `orquestacion/scripts/armar_platos.py` y `api/datos/platos.json`: unos 85 platos con valores de FoodData Central (SR Legacy o FNDDS), unidades y `fdc`; todos pasan `nutricion.tabla_valida`
- [x] 1.2 Controlar contra la UNLu (solo para comparar) y anotar las diferencias en el script y en `docs/DECISIONES.md`
- [x] 1.3 `GET /nutricion/platos` con tests (milanesa, un plato inválido descartado, sin BigQuery) y los platos en el buscador de Mis comidas

## 2. API de la foto

- [x] 2.1 `api/foto_del_plato.py`: prompt con el catálogo cerrado, `leer_con_gemini` y `limpiar_plato` (claves desconocidas, gramos entre 5 y 1.000, hasta 8 partes, solo campos conocidos)
- [x] 2.2 `POST /nutricion/leer-plato` con límites, interruptor y topes compartidos
- [x] 2.3 `PLATO_FALSO` con `fixtures/platos/` y tests: milanesa con puré, parte desconocida, foto sin comida, topes, interruptor apagado y texto de más descartado

## 3. Pantalla

- [x] 3.1 "Foto del plato" en `Anotar.tsx` y `components/comidas/FotoDelPlato.tsx`: aviso, partes con gramos editables, cambiar el alimento, sacar, sumar, total y "Anotar todo"
- [x] 3.2 Partes "sin valores" afuera de "Anotar todo" hasta elegir; marca `desde: "foto"` en la anotación
- [x] 3.3 Tests: milanesa con puré, corregir gramos, cambiar el alimento, parte desconocida y foto sin comida

## 4. Medir y cerrar

- [ ] 4.1 10 fotos reales con la comida pesada: cuántas partes reconoce bien y el error de gramos. Anotar en `docs/DECISIONES.md`; si reconoce mal, proponer a Rodrigo otro modelo con su precio
- [x] 4.2 Privacidad y Cómo se calcula: la foto no se guarda, los valores salen de las bases y los gramos son estimados
- [x] 4.3 Tests, build y `openspec validate foto-del-plato`; probar a 375 y 414 px
- [ ] 4.4 Commit, deploy (con `FOTOS_DE_TICKETS=1` si Rodrigo decide prenderlo) y archivado solo con su OK

## 5. Estimar lo que no está en la base

- [x] 5.1 `por100` en el prompt y `limpiar_estimado` (validación de tablas); origen `estimado` y `desde: "foto"` aceptados en el respaldo de la cuenta
- [x] 5.2 Partes estimadas en la pantalla: aviso, nombre, gramos y valores editables, cambiar el alimento; sin valores solo si no cierran
- [x] 5.3 Tests de la API y de la pantalla (estimada, editada, que no cierra, cambiar por una de las bases)
- [ ] 5.4 Medir con las 10 fotos reales qué tan cerca estima la IA los platos que no están en la base
