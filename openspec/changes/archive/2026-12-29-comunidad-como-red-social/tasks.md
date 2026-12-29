# Tasks

Antes de empezar: crear un worktree propio desde `main` y correr `npm ci` en `frontend`. Abrir `docs/maquetas/comunidad-estilo/index.html` a 390 px, probar todos los casos del panel y leer `design.md`. No consultar BigQuery ni tocar la API. No prender la sección en producción. Los tests largos se corren en partes y en paralelo.

## 1. Datos y direcciones

- [x] 1.1 Tipos, ejemplos con fechas relativas (uno cerrado y uno sin videos) y `ProveedorComunidad` con seguir, avisar, me gusta y sumar, en memoria. Verificar con tests cada acción, "cierra hoy", cerrado, y que al recargar vuelve el ejemplo
- [x] 1.2 Validación del link. Verificar con tests Instagram, TikTok, `vm.tiktok.com`, sin `https://`, con parámetros, `google.com`, `instagram.com.otrositio.com`, `javascript:` y un perfil en lugar de un video
- [x] 1.3 Direcciones de solapas y pantallas, con la principal montada debajo. Verificar con tests "atrás", enlace directo, dirección inexistente y tres pantallas seguidas; y que con la sección oculta `/comunidad` no existe

## 2. La pared

- [x] 2.1 `Figura` y `Dibujo`, con el color según la persona. Verificar en una hoja con las 16 personas y todos los objetos, en claro y oscuro, que ninguna queda cortada
- [x] 2.2 La pared en WebGL, con respaldo plano, frenar y pausa sola. Verificar con un test que frenada, fuera de la vista y con otra pantalla encima no dibuja ningún cuadro, y que sin WebGL se ve plana
- [x] 2.3 Tocar y lista accesible. Verificar con tests de la función pura centro, borde, hueco entre filas y fila de abajo; y en el navegador que arrastrar no abre un perfil y que deslizar hacia arriba mueve la página

## 3. Las solapas

- [x] 3.1 Barra de solapas fija, con la marca de novedades. Verificar con tests teclado y dirección, y a 360 px que no tapa el primer renglón
- [x] 3.2 "Para vos". Verificar con tests que solo hay publicaciones de personas, "Sumá tu video" y "Ganó el premio"
- [x] 3.3 "Desafíos", apiladas. Verificar con tests orden, "Participás", "Cierra hoy" y sin desafíos; y en el navegador que el botón de la tarjeta que se lee no queda tapado a 360 × 640
- [x] 3.4 "Siguiendo" y los avisos. Verificar con tests seguir, dejar de seguir, ninguna, "Nuevo", campanita, llave general y aviso solo para quien sigue

## 4. Las pantallas de adentro

- [x] 4.1 Abrir y volver: crecer desde la tarjeta o entrar como pantalla. Verificar con tests el foco al volver, "Volver" a mitad de camino y "Reducir movimiento"
- [x] 4.2 Publicación, con me gusta y su chispa. Verificar con tests sumar y restar, desafío cerrado y "Ver en TikTok" de ejemplo
- [x] 4.3 Desafío, con los tres pasos y el premio que se arma. Verificar con tests los tres casos, cerrado, sin videos y puntos apagados
- [x] 4.4 Sumar un video y la tilde. Verificar con tests link malo, sin título, título con `<img onerror>` como texto, y que "atrás" no vuelve al formulario
- [x] 4.5 Perfil de persona, perfil propio y marca. Verificar con tests sin permiso, llave apagada al principio, puntos apagados y marca sin desafío

## 5. Cierre

- [x] 5.1 Borrar `AcordeonDeMarcas`, `fotos.ts` y `assets/comunidad/`. Verificar que nada los importa y que `npm run build` termina
- [x] 5.2 Unir `main` en el worktree. Verificar que no quedan conflictos
- [x] 5.3 Correr en paralelo `npm test`, `npm run lint` y `npm run build` en `frontend`. Verificar que terminan sin errores, que la descarga inicial no crece y que la compilación normal no incluye Comunidad en la barra
- [x] 5.4 Recorrido e2e con la sección prendida: pared, video, desafío, sumar, seguir y aviso. Verificar que pasa en Chrome y WebKit, con la revisión de accesibilidad
- [x] 5.5 Medir pared, bajar, solapas y abrir, con la CPU frenada 6 veces. Verificar que la pared y las listas no tienen cuadros de más de 50 ms ni abrir de más de 100 ms, o usar la salida de `design.md`
- [x] 5.6 Comparar con la maqueta a 360 × 640, 375 × 812, 390 y 414 px, claro y oscuro, y mirar la computadora. Verificar que no hay desplazamiento horizontal ni errores de consola, y que "Ejemplo" está a la vista
- [x] 5.7 Registrar en `docs/DECISIONES.md` la red social sin comentarios ni videos propios, las tres solapas, seguir solo marcas y por qué el servidor queda para después. Verificar que la entrada nombra este change
- [x] 5.8 Dejar Comunidad abierta en el panel y avisarle a Rodrigo

## Workflow follow-up

- Rodrigo prueba en su teléfono y en un Android barato.
- Commit, push y deploy, solo con su OK. Agregar los archivos por nombre, nunca `git add` entero.
- Archivar después de `inicio-con-promos-destacadas`: los dos cambian "Movimiento medido", y este ya incluye el texto de aquel.
- Con la primera marca confirmada, proponer el servidor, la moderación y las notificaciones, con el abogado.
