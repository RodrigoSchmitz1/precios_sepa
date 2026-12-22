# Tasks

Antes de empezar: `estilo-nuevo-e-inicio` tiene que estar en un commit. Crear un worktree propio desde ese commit y correr `npm ci` en `frontend`. Abrir `docs/maquetas/gastos-estilo/index.html` a 390 px, probar todos los casos del panel y leer `design.md`. No tocar la API ni BigQuery. Los tests largos se corren en partes y en paralelo.

## 1. Preparar

- [ ] 1.1 Pasar la lógica de `GastosPage` a un hook, sin cambiar lo que se ve. Verificar que `GastosPage.test.tsx` y `hogar.test.tsx` pasan sin tocarlos
- [ ] 1.2 Hoja común con foco, Escape, "atrás" y página quieta; si Fitness ya la unió, usar esa. Verificar con tests foco de ida y vuelta, Escape, "atrás" y tocar afuera con algo escrito
- [ ] 1.3 Cifra que entra siempre en un renglón. Verificar con tests de $ 0 a $ 99.999.999, y en el navegador a 360 px
- [ ] 1.4 Mirar en 21st.dev la licencia de "Web3 Bento", "Hover Stack", "3D Card Carousel" y "Holo Card". Verificar que el crédito queda en el código

## 2. Mis gastos

- [ ] 2.1 Función que arma las láminas: agrupar, tope de 8, partes y colores. Verificar con tests los escenarios de "La pila de rubros" y "Hasta ocho láminas", que suma el total y que no repite color
- [ ] 2.2 Colores de las láminas en `index.css`. Verificar con `contraste.test.ts` 4,5:1 o más en todos
- [ ] 2.3 La pila: abrir, cerrar, crecer y achicarse. Verificar con tests una sola abierta, teclado, borrar el último gasto de un rubro y "Reducir movimiento"
- [ ] 2.4 Lo de adentro: movimientos, presupuesto, lo que más compraste, productos y "Otros rubros". Verificar con tests que editar, repetir, borrar y cambiar quién pagó siguen andando desde una lámina
- [ ] 2.5 Mes, total, variación, "Ver tu mes" e indicadores. Verificar con tests un mes salteado, presupuesto cerca y pasado, y reintegro vencido
- [ ] 2.6 "Por día" con el color de cada rubro, y "Ver el gasto" desde el ticket. Verificar con tests los dos
- [ ] 2.7 `AnotarMonto` en la hoja con iconos, y la carga por foto sin cambios. Verificar con tests anotar, repetir, fijo, otro mes y `?cargar=1` con fotos prendidas y apagadas
- [ ] 2.8 Saldo del hogar con la barra, para dos o más miembros. Verificar con tests a mano, uno debe, varios deben y un ex miembro
- [ ] 2.9 Filas del final con todo lo que hoy está suelto. Verificar con una lista contra `GastosPage` en `main` que no falta ninguna función ni aviso
- [ ] 2.10 Ejemplo, vacío, "Solo míos" y esqueletos con la forma nueva. Verificar con tests los cuatro, y que al cargar no salta el contenido

## 3. Tarjetas

- [ ] 3.1 `entidad` opcional en la tarjeta, con la propuesta por nombre en el formulario. Verificar con tests guardado viejo, coincide, no coincide y sacarla
- [ ] 3.2 Funciones para el mes de entrada, cuándo se paga lo de hoy y la promo de la tarjeta. Verificar con tests el día de cierre, cierre 31 en meses cortos, fin de año, sin vencimiento, promo de otro día, vencida, de débito y de otro plan
- [ ] 3.3 La rueda, el dorso y su versión sin movimiento. Verificar con tests una, dos y tres tarjetas, teclado y puntos, y en el navegador que deslizar hacia abajo desplaza la página
- [ ] 3.4 Los meses en bloques y recorrerlos con el dedo. Verificar con tests dólares, mes solo en dólares, más compras de las que entran, 12 meses y todas juntas
- [ ] 3.5 `AnotarConsumo` en la hoja, y los bloques nuevos al guardar. Verificar con tests cuotas, repetido, corregir el mes y el tope de 2.000
- [ ] 3.6 Lista del mes, todas las compras, y agregar o cambiar tarjetas. Verificar con tests editar, borrar, sumar a Mis gastos y sacar una tarjeta
- [ ] 3.7 Primera vez, con la tarjeta de ejemplo. Verificar con un test que no se ven campos hasta tocar "Cargar mi tarjeta"

## 4. Entre las dos

- [ ] 4.1 Pestañas, nombre "Tarjetas" y "Gastos" marcado en la barra. Verificar con tests "atrás", enlace directo y qué queda marcado
- [ ] 4.2 Sacar los archivos de las dos pantallas de la lista de `emojis.test.ts`, menos `utils/rubrosNoSuper.ts` y los del ticket. Verificar que el test pasa
- [ ] 4.3 "US" en la letra de `index.html`. Verificar en el navegador que "US$ 20" se dibuja con esa letra

## 5. Cierre

- [ ] 5.1 Unir `main` en el worktree. Verificar que no quedan conflictos
- [ ] 5.2 Correr en paralelo `npm test`, `npm run lint` y `npm run build` en `frontend`. Verificar que terminan sin errores y que Motion no está en el paquete inicial
- [ ] 5.3 Actualizar los e2e `ciclo` y `hogar`. Verificar que pasan en Chrome y WebKit, con la revisión de accesibilidad
- [ ] 5.4 Medir abrir una lámina, cambiar de mes y girar la rueda con la CPU frenada 6 veces. Verificar que no hay cuadros de más de 50 ms, o usar la salida de `design.md`
- [ ] 5.5 Comparar con la maqueta a 375 y 414 px, claro y oscuro, a 360 × 640 y en la computadora. Verificar que no hay desplazamiento horizontal ni errores de consola
- [ ] 5.6 Registrar en `docs/DECISIONES.md` la pila, la regla de solo súper, la rueda, el banco de la tarjeta y las pestañas. Verificar que la entrada nombra este change
- [ ] 5.7 Dejar las dos pantallas abiertas en el panel y avisarle a Rodrigo

## Workflow follow-up

- Rodrigo prueba la fluidez en un Android barato antes del deploy.
- Commit, push y deploy, solo con su OK. Agregar los archivos por nombre, nunca `git add` entero.
- Archivar después de `estilo-nuevo-e-inicio`, porque las dos cambian "Menú Más arriba a la derecha".
