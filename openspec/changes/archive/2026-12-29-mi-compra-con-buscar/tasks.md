# Tasks

Antes de empezar: `inicio-con-promos-destacadas` tiene que estar en main. Mirar la maqueta `docs/maquetas/compra-estilo/index.html` a 390 px con lista armada, vacía y en el súper, y probar buscar, dictar, "En dos", tachar y terminar.

## 1. Reglas

- [x] 1.1 La regla de dónde conviene en `utils/listaEnZona.ts`, usada por `cifraDeLista` y por la cifra de la portada. Verificar con tests los casos de la especificación, incluido el del azúcar, y que Inicio y Mi compra nombran el mismo súper
- [x] 1.2 La compra en dos, como función pura. Verificar con tests que cubre todo, que no se ofrece si no baja y que con 50 productos tarda menos de 5 ms
- [x] 1.3 `utils/gondolas.ts`. Verificar con un test que ninguna categoría de la API queda sin góndola
- [x] 1.4 El súper elegido, guardado en el teléfono. Verificar con tests que se olvida al terminar, vaciar y cambiar la zona

## 2. El changuito

- [x] 2.1 La física, separada del dibujo. Verificar con tests que con 1, 12 y 24 productos termina quieta en menos de 3 s y ninguno queda fuera
- [x] 2.2 El componente, con el recorte de `utils/figurita.ts` a 160 px. Verificar con tests sin foto, recorte dudoso, cambio del hogar y "Reducir movimiento"
- [x] 2.3 Que deje de dibujar quieto, fuera de la vista y en segundo plano. Verificar contando cuadros

## 3. Mi compra

- [x] 3.1 La respuesta de arriba, con tarjeta, casi lo mismo, con faltantes, sin zona (con la mención a las promos cerca), nada en la zona, cargando y con error. Verificar cada caso con un test
- [x] 3.2 La lista, "Lo de siempre", quitar, vaciar y deshacer. Verificar con tests con y sin compra habitual
- [x] 3.3 La búsqueda, la ficha, dictar y escanear, con sus direcciones. Verificar con tests sin resultados, sin red, pegar una lista y sin micrófono
- [x] 3.4 "¿Dónde la comprás?", con dos súper, promos bancarias, compra online y mayoristas. Verificar con tests elegir otro súper y una zona con una sola cadena
- [x] 3.5 Lista recibida por link y compartir. Verificar que los tests de hoy siguen pasando
- [x] 3.6 Las dos columnas de la computadora. Verificar a 1024 y 1280 px

## 4. En el súper

- [x] 4.1 El modo, por góndola o por súper. Verificar con tests volver más tarde, "atrás", producto que no está y sin zona
- [x] 4.2 Terminar y pasar a Gastos. Verificar con tests un hogar, dos súper, sin tachados, deshacer y la lectura de tickets apagada
- [x] 4.3 El control de deslizar, también con teclado. Verificar con axe y con la tecla Enter

## 5. Lo que se va

- [x] 5.1 `/mismo-producto` solo con el detalle, y las direcciones viejas. Verificar con tests `?q=`, `?p=`, con zona y desde los avisos de oferta
- [x] 5.2 Quitar Buscar de los menús. Verificar con los tests de navegación
- [x] 5.3 Borrar `ArmadoRapido`, `ArmarCompra`, `DeTuCanasta`, `EmpezarConCanastaBasica`, `EjemploDeCompra`, `DondeComprarLista`, `CuantoConvieneComparar` y lo que solo ellos usan. Verificar que no quedan importaciones y que la lista propia de un teléfono viejo sigue ahí

## 6. Cierre

- [x] 6.1 Correr en paralelo `npm test`, `npm run lint` y `npm run build` en `frontend`, y los recorridos `e2e`. Verificar que terminan sin errores
- [x] 6.2 Comparar con la maqueta a 375, 390 y 414 px, claro y oscuro, y a 360 × 640, con axe y en WebKit. Verificar que no hay desplazamiento horizontal ni errores de consola
- [x] 6.3 Medir con la CPU frenada 6 veces al abrir, sumar 9, entrar al súper y tachar. Verificar que no hay cuadros de más de 50 ms (29-12: quedan cuadros sueltos de 67 a 100 ms; Rodrigo aceptó ese límite, números en `docs/DECISIONES.md`)
- [x] 6.4 Registrar en `docs/DECISIONES.md` la regla de dónde conviene y lo que se sacó. Verificar que la entrada nombra este change

## Workflow follow-up

- Commit, push y deploy, solo con el OK de Rodrigo.
- Probar en un Android barato y en un iPhone antes del deploy.
- `gastos-y-tarjetas-con-estilo-nuevo` no se puede archivar como está: renombró el escenario "Tarjeta desde el menú". Hay que devolverle ese título.
- Archivar `dictar-la-lista` y `lista-compartida-en-vivo` antes que esta.
