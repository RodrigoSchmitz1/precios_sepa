# Design

## Context

- `saldoDelEspecial` ya calcula en centavos cuánto puso cada uno, su parte y los pagos mínimos, con la regla del hogar. Se reutiliza sin cambios.
- `Hoja`, `useDictado`, `Dictado`, `compartir()`, `CampoMonto` y los colores `tono-*` ya existen.
- Cada gasto guarda la lista fija de entre quiénes se reparte. Si alguien crea el viaje solo y anota la cabaña antes de que entren los demás, hoy quedaría toda a su cargo.
- `ver-invitacion` pide sesión: sin cuenta no se puede saber quién invita.
- El gasto especial está apagado en producción y el hogar está en modo prueba.

## Goals / Non-Goals

**Goals:** crear un viaje con dos datos; entrar con un toque; saber cuánto debés sin leer una lista.

**Non-Goals:** cambiar el cálculo del saldo; prender servicios; dejar de pedir cuenta para el hogar.

## Decisions

1. **La maqueta manda en el aspecto; las especificaciones, en los textos, los datos y lo que no dibuja.** Diferencias conocidas: el título de la invitación es "¿Te sumás al hogar de Sofi?", que ya es la regla; Apple aparece solo cuando esté configurado; y se suman la pregunta por los gastos anteriores, "Sumar a alguien", los pagos ya hechos y cuánto puso cada uno.
2. **El mínimo baja a 1 participante** en `MINIMO_PARTICIPANTES`. La alternativa era cargar nombres de más y corregirlos después. Con una sola persona, la pantalla no dice "Están a mano": invita a mandar el link.
3. **`sumarme` acepta `a_los_anteriores`, falso si no viene.** En la misma transacción, el servidor agrega a la persona a cada gasto que era entre todos los que estaban antes de ella. Así no cambia lo guardado y una app vieja sigue andando. La alternativa, guardar "entre todos" como marca, cambiaría cuentas ya saldadas sin que nadie lo pida. Con el viaje terminado no toca los gastos.
4. **La pregunta sale solo si hay gastos entre todos**, con "Entrar en los gastos que ya hay" y "Solo en los que vengan", ninguna preelegida. La misma pregunta sale al sumar a otra persona desde "Sumar a alguien", que no cambia quién es el teléfono.
5. **El nombre propio viene puesto** con el de la cuenta o, si no hay, con el último usado en otro gasto especial del teléfono. No se guarda nada nuevo.
6. **Compartir después de crear puede fallar**, porque el navegador exige un toque reciente y crear espera al servidor. Se intenta abrir el menú; si no se puede, no se copia ni se avisa un error: queda "Mandar el link al grupo" como segundo botón. `compartir()` hoy copia en ese caso: hace falta una opción para no hacerlo.
7. **Una función pura, `utils/especialEnPantalla.ts`, arma la respuesta y las columnas** desde el saldo. El título, las columnas y los pagos no pueden contradecirse.
8. **Las columnas usan el neto.** Entran cinco: la propia y las de mayor diferencia, y "Y 3 más". Los montos van sin "$" y desde un millón se abrevian ("1,23 M"). La altura es `transform: scaleY`; anotar un pago las mueve una vez. Es el único efecto de la pantalla. Un lector de pantalla recibe una frase por persona.
9. **El color sale del orden en la lista de participantes**, con los seis tonos de `TarjetaSaldo`, que pasan a un lugar común. El nombre va siempre: el color no informa solo.
10. **El dictado se interpreta en el teléfono**, con una función pura que separa el monto y la descripción ("nafta 42 mil", "cuarenta y dos mil de nafta"). Completa la hoja y no guarda: un monto mal oído afecta a todo el grupo. No usa Gemini, así no tiene costo. Si no hay reconocimiento de voz, el micrófono no aparece. `Dictado` recibe su texto de ejemplo.
11. **Las sugerencias de qué fue son cinco fijas**: Comida, Nafta, Súper, Alojamiento y Salida. Son la descripción, no un rubro: no se guarda otra cosa.
12. **"Terminar" en pantalla es la operación `cerrar`.** El aviso del servidor pasa a decir "terminado".
13. **El color de los pagos y las columnas no usa lima:** acá nadie ahorra.
14. **La casa es un SVG propio** con 4 ventanas hasta 4 personas y 8 hasta el tope de 8. La ventana lleva la inicial y la lista de abajo, el nombre. Al sumarse, la propia pasa de apagada a prendida cambiando `opacity`.
15. **Sin sesión, la casa está a oscuras y no se nombra a nadie.** Mostrar quién invita sin cuenta expondría un nombre a cualquiera con el link. Por eso una invitación usada se descubre después de entrar, como hoy.
16. **"Pedir otra" comparte un texto sin link ni código.** Con el hogar lleno, el botón es "Ir a Gastos": pedir otra no sirve.
17. **`/gastos/hogar` es la pantalla "Tu hogar".** Desde Gastos queda una fila que lleva ahí; el menú "Más" de `tu-mes-con-calendario` también, si ya está. Con las cuentas apagadas o sin hogar, manda a Gastos.
18. **`/especial/nuevo` va antes de `/especial/:id`** en las rutas. No choca con un id, que tiene 12 caracteres.
19. **Crear, elegir quién sos e invitaciones van sin barra ni pie en el celular**, como "En el súper": son pasos cortos con el botón abajo.

## Risks / Trade-offs

- [Un viaje de una sola persona que nadie abre] → el tope de 20 por día y el borrado a los 180 días ya lo cubren.
- [Dos personas se suman a la vez y dicen "en los que ya hay"] → cada una se aplica sobre la última versión; la segunda ve a la primera entre "todos". Va con test.
- [Alguien se suma con otro nombre y queda dos veces] → antes de sumarse ve la lista. Sacar participantes queda fuera de este change.
- [Entrar en los gastos anteriores cambia cuentas ya saldadas] → la pregunta dice cuántos gastos son y cuánto le tocaría.

## Migration Plan

La API nueva acepta lo que manda la app vieja, y se despliegan juntas. Volver atrás es volver a la revisión anterior: un gasto especial creado con una sola persona se sigue leyendo.
