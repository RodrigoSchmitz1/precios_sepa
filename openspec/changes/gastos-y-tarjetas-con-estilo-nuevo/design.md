# Diseño

## Context

- La maqueta manda en lo visual. Si omite un dato o una acción que hoy existe, mandan las specs y el código actual.
- `GastosPage.tsx` tiene 1.063 líneas: guardado, hogar, topes, comparaciones, puntos y pantalla, todo junto.
- `bloquesDeGastos.ts` ya decide qué bloque tiene datos; `proximosPagos` ya da las cuotas por mes y por tarjeta; `promosBancarias.ts` ya filtra por día, zona y tarjeta.
- Los rubros que creó la persona guardan un emoji como dato y viajan con la cuenta.
- La letra de cartel baja solo con cifras: no incluye "US".

## Goals / Non-Goals

**Goals:** que cada pantalla tenga una idea propia y reconocible, que ande en un Android barato y que no se pierda ninguna función.

**Non-Goals:** cambiar cálculos, sincronización o API, o mejorar el flujo del ticket.

## Decisions

**1. Primero separar, después vestir.** La lógica de `GastosPage` pasa a un hook propio sin cambiar lo que se ve, con los tests sin tocar. Recién ahí se cambia la pantalla. Hacer las dos cosas juntas volvería imposible saber qué rompió un test.

**2. La pila se mueve sin recalcular la página.** Todas las láminas miden lo mismo y solo se corren con `transform`; la siguiente tapa a la anterior. La altura del contenedor se cambia una vez por movimiento: antes si crece, después si se achica. Se descartó animar la altura de cada lámina, que obliga a recalcular la página en cada cuadro. Alto de cada una: 56 px más hasta 160 px según su parte.

**3. Qué agrupa la pila, en una función pura.** Entra el resumen del mes y salen hasta 8 láminas con rubro, total, parte y color. La regla de "solo súper" vive ahí, con sus tests. Sin esa regla, quien usa la app solo para el súper, el caso más común, vería un rectángulo violeta.

**4. Color por rubro.** Ocho tonos; el súper siempre es el violeta. Cada rubro tiene su tono preferido y, si ya lo usa una lámina mayor, toma el primero libre. El lima no se usa: es del ahorro. Texto oscuro sobre los claros y blanco sobre violeta, con 4,5:1 o más, comprobado en `contraste.test.ts`.

**5. La hoja es una sola.** Anotar un gasto, anotar una compra y la lista de reintegros usan la misma hoja, con foco atrapado, Escape y "atrás". `fitness-con-estilo-nuevo` (tarea 1.2) también crea una: la que se una primero queda como común y la otra la usa.

**6. El ticket no se toca.** `CargarTicket` y todo lo que abre siguen en la página, arriba de la pila, y se muestran al llegar con `?cargar=1` y fotos prendidas o al elegir la foto desde la hoja. Meter ese flujo largo en la hoja arriesga perder una lectura al cerrarla sin querer.

**7. La rueda es CSS 3D con resorte de Motion.** Tarjetas sobre un cilindro de 340 px de radio, a 48 grados una de otra. Con menos radio, la vecina atraviesa a la del frente (pasó en la maqueta). Con dos tarjetas se repiten, así siempre hay una a cada lado; las copias no existen para el lector de pantalla. Primero gira y 280 ms después se rearman las cuotas: juntas trababan. Motion se descarga al abrir Tarjetas; hasta entonces se cambia de tarjeta sin girar. No hace falta `three`.

**8. Colores estables.** El de una compra sale de su id, así no cambia al borrar otra. El de una tarjeta sale de su lugar en la lista, como hoy. Los fondos pasan a plenos con curvas de nivel dibujadas.

**9. El banco es un campo más de la tarjeta.** `entidad`, opcional, en el mismo guardado: lo viejo se lee igual. Se propone comparando nombres sin mayúsculas ni tildes, pero solo cuenta si la persona guarda. No se mezcla con "Mis tarjetas" de las promos: marcar un banco ahí significa otra cosa (débito, QR). La promo sale de las que ya trae la app, sin pedidos nuevos a BigQuery.

**10. Pestañas que son direcciones.** Son enlaces a `/gastos` y `/tarjeta`, no estado interno. El nombre "Tarjeta" pasa a "Tarjetas" en `secciones.ts`; la dirección no cambia.

**11. Emojis.** Se van de las pantallas. El emoji que la persona eligió para un rubro propio se conserva como dato y se sigue eligiendo en "Tus rubros". `utils/rubrosNoSuper.ts` queda en la lista de `emojis.test.ts` por eso.

**12. En la computadora**, las dos pantallas siguen en una columna de hasta 768 px.

## Risks / Trade-offs

- **Fluidez.** Medido en la maqueta con la CPU frenada 6 veces, en una PC con otras tareas: abrir láminas casi no pasa de 50 ms; cambiar de mes y girar llegan a 150 y 100 ms por momentos. → Correr solo la cifra del total, y no la de cada lámina; medir en un Android barato. Si la rueda no llega, queda deslizable y plana; si la pila no llega, se abre sin movimiento.
- **Es un cambio grande sobre una pantalla con muchos casos.** → Tareas en orden, cada una con sus tests; `GastosPage.test.tsx` se adapta, no se reescribe.
- **Tres sesiones tocan el frontend.** → Worktree propio. No tocar `TicketRecienLeido`, `components/portada` ni `components/fitness`. `index.html` y `secciones.ts`, al final.
- **El cierre real se mueve unos días.** → La frase aclara que es según el cierre cargado, y el mes se puede corregir en cada compra.
- **Una promo de otro plan puede ilusionar.** → Se dice siempre el plan y el tope.

## Migration Plan

Solo frontend. El campo nuevo es opcional: volver atrás es revertir el commit, y la versión vieja ignora el banco guardado.

## Open Questions

Ninguna que frene el comienzo.
