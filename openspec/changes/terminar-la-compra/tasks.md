# Tasks

Antes de empezar: el cambio de la barra de la computadora (`BarraEscritorio.tsx`, 23-12) tiene que estar en `main`, porque toca los mismos archivos. Después, trabajar en un worktree propio desde `main`. Mirar la maqueta `docs/maquetas/compra-estilo/index.html` a 390 px: lista armada, vacía, desde Inicio, en un hogar y "La pide Sofía"; y probar terminar con las tres salidas, "Todavía no", "Corregir" y "Bajá el total".

## 1. API

- [x] 1.1 Retiro y envío en `carrito.py`, con el punto de la zona redondeado. Verificar con tests: Día cobra por producto, ChangoMás por franja, punto sin retiro, un producto sin retiro, más de 10 km, 6 s de tope y falla de red; el link sale siempre
- [ ] 1.2 Probarlo contra los sitios reales en Almagro, Mar del Plata y una zona sin retiro, y mirar a mano si Carrefour lo ofrece. Verificar que los costos coinciden con los del sitio, y anotarlos con la fecha (29-12, a medias: el envío coincide con el total de cada sitio; el retiro quedó sin confirmar porque los sitios cortaron el acceso. Carrefour en Almagro ofrecía retiro y la app no lo encontraba, arreglado; su link ahora pide iniciar sesión y la pantalla lo avisa. Ver `docs/DECISIONES.md`)
- [x] 1.3 El registro `compra` en `espacio.py`, con su tope. Verificar con tests: formato, no miembro, tope, el resto de la tanda entra y el borrado de una cuenta no deja su uid
- [x] 1.4 `/mismo-producto/parecidos`. Verificar con tests los casos de la especificación, que no consulta BigQuery y que con 50 productos tarda menos de 300 ms
- [x] 1.5 Revisar a mano 100 cambios propuestos con datos reales. Verificar que al menos 95 son buenos; si no, ampliar la lista de palabras y repetir

## 2. Reglas en el teléfono

- [x] 2.1 "Te estará faltando" y "Repetir la última compra", como funciones puras. Verificar con tests: dos fechas, recién comprado, hogar, cambio de mes y sin `new Date("AAAA-MM-DD")`
- [x] 2.2 El súper que conviene para cada salida, con su costo. Verificar con tests: el envío cambia el orden, faltantes, costo desconocido y el elegido antes
- [x] 2.3 La compra pendiente con modo y estado, y qué sale de la lista al pagar. Verificar con tests: una guardada con el formato de hoy, cantidad cambiada y dos confirmaciones
- [x] 2.4 Elegir los cambios de "Bajá el total". Verificar con tests: mínimos, hasta 5, el parecido ya está en la lista y lo destildado

## 3. La barra

- [x] 3.1 El orden nuevo en `utils/secciones.ts`, para `BarraCelular` y `BarraEscritorio`. Verificar con tests: fotos apagadas y Comunidad visible
- [x] 3.2 El centro, que cambia en Mi compra. Verificar con tests con y sin dictado, y con lector de pantalla
- [x] 3.3 El dictado en `Layout` y el toque largo. Verificar en WebKit y Chromium que no abre el menú del navegador, no selecciona texto y no navega; y con el permiso negado

## 4. Mi compra

- [x] 4.1 "¿Cómo la terminás?" y la hoja de retiro o envío; sacar `LlevarAlSuper` de "¿Dónde la comprás?". Verificar con tests: cargando, sin red, sin retiro, sin zona y compra en dos
- [x] 4.2 "¿Ya pagaste?", "Corregir", "Sin pagar en" y "Ya la tengo". Verificar con tests volver a los 5 minutos y a los 4 días
- [x] 4.3 "Te estará faltando" y "Repetir la última compra". Verificar con tests con y sin compras
- [x] 4.4 "Bajá el total". Verificar con tests aceptar una parte y deshacer
- [x] 4.5 "Voy yo" y "Seguir en el súper". Verificar que los tests de hoy del modo siguen pasando
- [x] 4.6 La computadora: el mismo botón y las mismas salidas. Verificar a 1024 y 1280 px

## 5. Gastos y hogar

- [x] 5.1 El gasto estimado y el ticket que lo reemplaza. Verificar con tests: mismo súper, otro súper, 8 días y en un hogar
- [x] 5.2 Quién pidió cada producto. Verificar con tests: propio, ex miembro y que no viaja en el link
- [x] 5.3 La compra en curso y por retirar en todos los teléfonos. Verificar con dos navegadores: empezar, arrepentirse, pagar, "Ya la tengo", sin conexión y vencida
- [x] 5.4 La página de privacidad. Verificar con su test

## 6. Cierre

- [x] 6.1 Correr en paralelo los tests de `api`, y `npm test`, `npm run lint` y `npm run build` en `frontend`, y los recorridos `e2e`. Verificar que terminan sin errores
- [x] 6.2 Comparar con la maqueta a 375, 390 y 414 px, claro y oscuro, y a 360 × 640, con axe y en WebKit. Verificar que no hay desplazamiento horizontal ni errores de consola
- [x] 6.3 Contar los toques: con la lista armada, llegar al sitio del súper en 3 y guardar la compra a la vuelta en 1. Verificar con un recorrido `e2e`
- [x] 6.4 Registrar en `docs/DECISIONES.md` la barra nueva, la regla del retiro y la de productos parecidos. Verificar que la entrada nombra este change

## Workflow follow-up

- Commit, push y deploy, solo con el OK de Rodrigo. La API y la app van juntas.
- Antes del deploy, probar en teléfonos reales: el micrófono en Android y iPhone, un retiro hasta la página de pago y el hogar entre dos teléfonos.
- Averiguar con cada súper si puede retirar otra persona, y pedir que el retiro llegue elegido y que Jumbo, Disco, Vea y Coto abran el carrito armado.
- El dictado en la app de Android va en otro change, antes de publicarla.
- Archivar después de `dictar-la-lista`, `lista-compartida-en-vivo`, `gastos-compartidos` y `mi-compra-con-buscar`: modifica reglas suyas.
