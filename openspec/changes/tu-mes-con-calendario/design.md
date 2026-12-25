# Design

## Context

- Todos los números ya existen en `utils/tuMes.ts`, una función pura por bloque, y se calculan en el teléfono.
- El ahorro frente a otro súper se mide contra **el más caro** de la zona, no contra el promedio ni contra otra compra real.
- La maqueta usa datos de ejemplo y no cubre todos los casos. Donde no coincide, mandan las especificaciones.

## Goals / Non-Goals

**Goals:** ver el ahorro apenas se abre; una sola vista de las fechas del mes; menos bloques; un menú que informe sin entrar.

**Non-Goals:** cambiar cálculos o umbrales; mandar datos a la API; comparar con otras personas.

## Decisions

1. **La cifra de arriba es la del mes** (`ahorroDeUnMes`), con opción al acumulado (`ahorroAcumulado`). El mes cambia con cada ticket; el acumulado queda a un toque. Las dos opciones aparecen solo si hay gastos de un mes anterior. Si el mes todavía suma $ 0 y el acumulado no, abre en el acumulado. `ahorroDeUnMes` hoy devuelve solo el total: tiene que devolver también las partes y lo pendiente.
2. **La parte de la zona se llama "Frente al súper más caro".** Decir que es por elegir el más barato sería falso si se compró en uno intermedio.
3. **Compartir sigue siendo un toque.** La hoja con la imagen previa que dibuja la maqueta agrega un paso, y el menú del teléfono ya la muestra. Se cambia solo el dibujo de la imagen (`ahorroImagen.ts`), con los textos de hoy, enlace incluido. El botón aparece desde `AHORRO_MINIMO_PARA_COMPARTIR`; hoy, en el acumulado, aparece siempre, contra lo que pide `compartir-mi-ahorro`.
4. **El calendario es del mes en curso y "Lo que viene" son los próximos 7 días.** A fin de mes, lo que cae en el mes siguiente está en la lista y no en el calendario. Las barras son lo gastado en el súper por día, con un mínimo visible. `mesCompleto` pasa a devolver el monto y las compras de cada día.
5. **Una promo que se repite en días seguidos va en un renglón.** Se agrupa por entidad, porcentaje, cadenas y detalle. La lista muestra 6 renglones y "Ver todo".
6. **Un día futuro sin nada dice "Nada anotado".** La maqueta ofrece anotar algo para ese día, y eso no existe como acción suelta.
7. **`/gastos?fecha=AAAA-MM-DD` abre la hoja de anotar con esa fecha**, también con la lectura de fotos prendida: la hoja ya ofrece la foto. Una fecha inválida o futura se ignora y se usa hoy.
8. **Comparaciones sin repetir.** "En otro súper salía menos" junta lo pagado de más por rubro y los grupos de "Lo que comprás seguido". Si un grupo y un rubro comparten productos, queda el grupo, que es más concreto. "Contra <mes anterior>" lleva los rubros que cambiaron. Los umbrales no se tocan.
9. **El menú calcula al abrirse**, con las mismas funciones que cada pantalla: el ahorro del mes, el próximo cierre o vencimiento y los miembros del hogar. Es un diálogo con `useHoja`, no un `role="menu"`, porque tiene un interruptor y datos.
10. **"Tu cuenta" queda en el menú**, aunque la maqueta no la dibuja: desde ahí se cierra sesión y se borra la cuenta.
11. **El texto de Datos anónimos no cambia.** Sirven para estadísticas; no se promete otra cosa.
12. **Iconos Lucide en lugar de emojis**, y `GRUPOS` se queda con el nombre.

## Risks / Trade-offs

- [Se pierde la línea del gasto acumulado] → la frase dice lo mismo: cuánto por día y cómo termina el mes.
- [Un mes flojo muestra poco ahorro] → se muestra igual; no se rellena ni se reta.
- [Muchos bancos marcados llenan la lista] → los mismos días se agrupan y hay un tope de 6 renglones.

## Migration Plan

Solo cambia el frontend y no se tocan los datos guardados. Volver atrás es volver a la revisión anterior.
