# Diseño

## Context

La maqueta manda en lo visual. `foco.ts` ya calcula los hábitos y los días cumplidos, y `periodo`, `diasSeguidos`, `costoDelPeriodo` y `recientesYFrecuentes` están en `utils/comidas.ts`. Hoy, el ayudante y la hoja salen de `fitness-con-estilo-nuevo`.

## Goals / Non-Goals

**Goals:** que Progreso sea tan propio como Hoy y que ningún texto califique lo que alguien comió o pesa.

**Non-Goals:** cambiar cálculos, consejos o metas; ocultar las calorías por completo.

## Decisions

**1. Regla de textos.** Las calorías y el peso son datos: nunca se dice cuánto falta, sobra o se pasó, ni se usa color o festejo por llegar a una meta de calorías. El ayudante festeja anotar y cumplir el foco. La proteína sí puede decir "Te faltan 30 g", porque invita a comer. La meta de calorías se ve en Nutrientes como "2.200, tu meta".

**2. Textos a cambiar.** En `preguntas.ts`, "¿Qué ceno?" deja de abrir con "Te quedan…" y "que entre en lo que te queda": dice "Ideas para la cena:" y sigue eligiendo igual. En `objetivo.ts`, sin "al revés de tu objetivo": queda el ritmo solo. En `consejos.ts` se saca "dia-alto", que habla de haberse pasado el día anterior. `frasesDeMeta` pierde el caso de pasarse; si no la usa nadie, se borra. Buscar otros con `te quedan|te pasaste|al revés|de más` en Fitness.

**3. El foco abre la pantalla.** Es una conducta, no un número del cuerpo. Un disco por día cumplido, con la marioneta de Hoy. Un día sin cumplir es un círculo vacío, sin cruz ni rojo. Si falta decidirlo, se ve la propuesta con "Me sumo", "Otro foco" y "Sin foco", como hoy. Sin foco, la cifra son los días anotados de la semana.

**4. El estante.** SVG propio: el grosor del disco son las calorías o proteínas de esa comida, sobre el máximo del período. Sin línea de meta. Los discos caen al entrar en pantalla, solo con `transform` y `opacity`. Lo anotado sin comida asignada va en un disco gris. Un día vacío es el palo solo. Encima va un botón por día, para teclado y lector.

**5. El mes.** Un disco por día repartido por comida, y un punto en los días sin anotar. Se toca igual que la semana.

**6. Lo que más comiste.** Los tres alimentos con más anotaciones en 30 días, con foto o icono. Con menos de tres, se muestran los que haya; sin ninguno, no va.

**7. El peso, cerrado.** Se abre con un toque y se cierra al salir de la pestaña. Cerrado no muestra ningún número. Adentro están el promedio, el ritmo, la curva, el objetivo y anotar. El aviso de ajuste de meta usa el peso, así que va adentro. En Hoy, anotar el peso no muestra el anterior.

**8. Una sola escena.** Hoy y Progreso usan el mismo componente del ayudante; al cambiar de pestaña se libera el anterior.

## Risks / Trade-offs

- **Quien sigue su meta de cerca pierde la resta a la vista** → la meta sigue en Nutrientes.
- **El peso queda a un toque** → es a propósito; anotarlo sigue también en Hoy.

## Migration Plan

Solo frontend. Volver atrás es revertir el commit.

## Open Questions

Ninguna.
