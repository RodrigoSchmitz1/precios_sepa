# Tasks

Antes de empezar: los grupos 1 y 2 de `estilo-nuevo-e-inicio` tienen que estar en un commit. Crear un worktree propio desde ese commit y correr `npm ci` en `frontend`. Abrir la maqueta `docs/maquetas/fitness-estilo/` a 390 px con un servidor local, probar todo y leer `design.md`, sobre todo las decisiones 5 y 12. No tocar la API ni BigQuery.

## 1. Preparar

- [ ] 1.1 Separar de `Hoy.tsx` el renglón y el formulario de metas en archivos propios, sin cambiar lo que se ve. Verificar que `Hoy.test.tsx` pasa sin tocarlo
- [ ] 1.2 Hoja común con foco atrapado y devuelto, Escape y página quieta, usada por `HojaDelAyudante`. Verificar con tests el foco y Escape
- [ ] 1.3 Confirmar en 21st.dev la licencia de las dos piezas copiadas. Verificar que el crédito queda en el código y en `design.md`

## 2. Los ayudantes y la barra

- [ ] 2.1 Pasar `marioneta.js` y las piezas del gorila a un componente con carga diferida, sin cambiar las medidas. Verificar en el build que no está en el paquete inicial y que con la coneja no se bajan las piezas del gorila
- [ ] 2.2 Dibujo actual mientras carga, sin WebGL 2 y con error. Verificar los tres casos con tests
- [ ] 2.3 Fluidez: nada corre fuera de pantalla. Verificar con la CPU frenada 6 veces que no hay cuadros de más de 50 ms al anotar, y pedirle a Rodrigo que lo pruebe en un teléfono
- [ ] 2.4 Los movimientos, al azar y al tocar, con la barra apoyada cuando hace falta. Verificar comparando los diez con la maqueta, y con tests que no se repite el último y que anotar lo interrumpe
- [ ] 2.5 Liberar la escena al salir. Verificar que cambiar 20 veces de pestaña no deja más de un contexto WebGL
- [ ] 2.6 Globo, panel y arrastrar para inclinar. Verificar con tests que arrastrar no abre el panel, y los casos con coneja y sin mascota

## 3. Hoy

- [ ] 3.1 Escenario con cifra, color por comida, frase y discos-botón. Verificar con tests: con meta, por encima, sin meta, sin comidas, otro día y sin momento
- [ ] 3.2 `Anotar` en la hoja con iconos en lugar de emojis, también en `FormularioProducto`; sacar los dos de la lista de `emojis.test.ts`. Verificar en el navegador buscar, código, hablar, del súper, cargar tabla y contar con palabras
- [ ] 3.3 Al anotar: guardar, disco, color y cifra. Verificar con tests que se guarda antes, "Deshacer" enseguida, dos seguidas y "Reducir movimiento"
- [ ] 3.4 Mazo, lista y detalle. Verificar con tests gramos, precio, copiar a hoy, borrar, sin foto, una sola carta y teclado
- [ ] 3.5 Arcos de nutrientes y costo. Verificar con tests sin meta de un nutriente y sin precios

## 4. Progreso y Alimentos

- [ ] 4.1 Progreso con la cifra, la curva que se recorre con el dedo, la semana y los desplegables. Verificar con tests sin peso, sin objetivo, con aviso de ajuste, sin anotaciones y con un día vacío
- [ ] 4.2 Alimentos con el primero en grande, la lista y la ficha en la hoja. Verificar con tests que siguen categoría, "Sumar a la compra", el buscador y todos los datos de la ficha
- [ ] 4.3 Esqueletos con la forma nueva. Verificar que al cargar no salta el contenido

## 5. Cierre

- [ ] 5.1 Unir `main` en el worktree. Verificar que no quedan conflictos
- [ ] 5.2 Correr en paralelo `npm test`, `npm run lint` y `npm run build` en `frontend`. Verificar que terminan sin errores
- [ ] 5.3 Comparar con la maqueta a 375 y 414 px, claro y oscuro, y a 360 × 640, con axe en las tres pestañas y la hoja. Verificar que no hay desplazamiento horizontal ni errores de consola
- [ ] 5.4 Registrar en `docs/DECISIONES.md` la barra, la marioneta, el descarte del 3D y "Código". Verificar que la entrada nombra este change
- [ ] 5.5 Dejar Fitness abierto en el panel y avisarle a Rodrigo

## Workflow follow-up

- Commit, push y deploy, solo con el OK de Rodrigo. Agregar los archivos por nombre, nunca `git add` entero.
- Archivar después de `estilo-nuevo-e-inicio`.
