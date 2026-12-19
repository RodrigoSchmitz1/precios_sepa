## Context

- `seccion-fitness` se está implementando en otra sesión: Hoy, Progreso y Alimentos. `objetivo-y-progreso` suma el peso, el objetivo, las metas sugeridas y el ajuste. Este change no toca sus archivos: agrega piezas que esas pantallas muestran.
- **El modelo es el DESO de ProHygiene**, solo como idea, sin su código: reglas en el navegador sin IA externa, chips de preguntas, texto libre llevado al caso más parecido, sin tildes y con tolerancia a errores, y baterías de preguntas como tests.
- **Las bases ya tienen la nutrición de lo que hace falta.** Papa: 77 kcal cada 100 g. Zapallo: 26. Zapallo anco: 45. Batata: 86. También están los cortes, los 85 platos y el ranking de proteína barata.
- **Los precios de frutas y verduras de las cadenas se sacaron el 15-12.** Para decir "barato" hay dos fuentes: los precios promedio del INDEC para el GBA, que salen en el informe mensual de IPC y en los resúmenes del Ministerio de Economía con papa, cebolla y zapallo, o el "Tu precio" del usuario.
- **La evidencia detrás de los consejos:**
  - **Proteína:** Schoenfeld y Aragon (2018) proponen 0,4 g por kilo por comida, en al menos 4 comidas, para llegar a 1,6 g por kilo por día. Para 75 kg son 30 g por comida.
  - **Saciedad:** en el índice de saciedad de Holt (1995), la papa hervida fue el alimento que más llenó de los 38 que se probaron.

## Goals / Non-Goals

**Goals:**
- Que la app acompañe el objetivo todos los días con un consejo útil y concreto, y cada semana con un foco.
- Que se sienta un personaje y no un sistema, sin volverse molesto.

**Non-Goals:**
- El chat libre con IA (más adelante, con Gemini pago y un interruptor).
- Las notificaciones push: no hay app instalada todavía.
- Ejercicio y agua.
- Recomendaciones médicas.

## Decisions

### Reglas como datos, en `utils/ayudante/`
Cada consejo es un objeto `{id, prioridad, aplica(ctx), armar(ctx)}`. `ctx` junta:
- el día y la semana de `utils/comidas.ts`;
- las metas, el peso y el objetivo, si existen;
- la hora;
- las bases;
- los precios de referencia.

`armar` devuelve `{texto, dato, accion?, humor}`, y `humor` elige la expresión de la mascota. El elegidor filtra por silenciados y por los vistos en los últimos 3 días, y toma la mayor prioridad. El aliento a comer bien, cuando el usuario come muy poco, tiene la prioridad más alta y bloquea a los consejos de bajar.

Los textos tienen 2 o 3 variantes por consejo para que no suene repetido; la variante se elige por fecha, para que sea estable en el día y testeable. Todo es puro y con tests de cada regla, con los ejemplos del spec.

Catálogo inicial:
- proteína en la cena;
- comida floja de proteína;
- lo que llena con pocas calorías;
- verduras y fibra (menos de 25 g de fibra o ninguna verdura en el día);
- racha de días anotados;
- semana de proteína;
- ritmo del peso;
- costo de la semana con una alternativa más barata;
- y el aliento a comer bien.

### "¿Qué ceno?": una búsqueda chica y determinista
- **Candidatos:** las comidas frecuentes y guardadas del usuario, los menús que rinden y, como último recurso, un corte con una guarnición de frescos.
- **Menús que rinden:** `utils/ayudante/menus.ts` tiene unos 20 menús argentinos (milanesa con puré, milanesa con ensalada, pollo con arroz, guiso de lentejas, tarta de verdura con huevo, fideos con atún, entre otros), cada uno con sus partes en gramos y claves de las bases. Los valores se calculan de las bases, no se escriben a mano, y un test verifica que cada clave exista. Rodrigo revisa la lista.
- **Filtro:** que entren en las kcal que quedan y lleguen a la proteína pedida.
- **Orden:** primero lo que el usuario come seguido; después por costo si todas las partes tienen precio, y si no por proteína cada 100 kcal.
- **Muestra:** 3, sin repetir el corte.

Los precios no son imprescindibles: los menús que rinden ya son baratos por cómo están armados.

### Texto libre a la pregunta más parecida
`normalizar` (ya existe en `utils/texto`) y claves por pregunta (fuertes, débiles y negativas), con distancia de edición 1 para errores de tipeo. Si dos preguntas empatan, se ofrecen las dos. Hay una batería de 40 frases en los tests, con trampas como HTML y `constructor`.

### La mascota
- **Personajes.** Dos personajes propios: un gorila musculoso con gorra y lentes, y una coneja deportista con vincha, los dos con muñequeras de gimnasio. Los dos siempre sonríen y llevan una musculosa que dice "Changuito". No se copian personajes conocidos: "tipo Lola Bunny" es una referencia de actitud, no de dibujo, porque es de Warner.
- **Expresiones.** Cinco por personaje, todas con sonrisa: contenta, pensando, festejando, alentando y durmiendo (sin datos), en WebP transparente (public/ayudante, 404 KB las 11).
- **Ilustraciones.** Las generó Rodrigo con una IA de imágenes (las formas dibujadas en el repo no alcanzaron). Se muestra el busto; la coneja parpadea con una segunda imagen y los dos respiran.
- **Sin nombre propio.** Las mascotas no se llaman de ninguna forma. Se pregunta cómo quiere el usuario que le digan (opcional) y se usa al principio del consejo de Hoy y en el saludo del panel.
- **Dónde aparece:**
  - un globo bajo el resumen de Hoy;
  - un aviso al anotar, abajo y sin tapar la barra;
  - el foco en Progreso;
  - un botón con la cara de la mascota en Fitness, que abre el panel de preguntas.

### Datos
- `changuito.ayudante.v1`: `{mascota, apodo, silenciados[], vistos{id: fecha}, foco{semana, habito, aceptado}}`.
- En la cuenta, tipo `ayudante` en el espacio personal, con tope y validación en `espacio.py`.
- `precios_de_referencia.json`: `{fuente, region, mes, precios: {clave: precio_por_kilo}}`, armado por un script mensual a partir de la publicación del INDEC.
- Se mapean solo las claves que coinciden con seguridad (papa, cebolla, zapallo anco, tomate, lechuga, manzana, naranja, banana, entre otras). El resto queda sin precio.

## Risks / Trade-offs

- **Que moleste** → un consejo por vez, 3 días sin repetir, "No me interesa", y la opción "Sin mascota".
- **Consejos de salud** → son hábitos generales con fuente en Cómo se calcula. Nunca se felicita comer muy poco: se alienta a comer bien, sin retos ni derivaciones (decisión de Rodrigo del 16-12). Para menores, embarazo y lactancia no hay consejos para bajar.
- **Precios de usuarios con pocos datos** → solo con al menos 5 usuarios distintos de la zona en 30 días, y solo con las señales anónimas prendidas, que esperan a la AAIP.
- **El precio del INDEC es del GBA** → se dice la región y el mes. En otras zonas se ofrece cargar "Tu precio".
- **Parecido con personajes conocidos** → se cambiaron pelaje, ojos y ropa de la coneja para alejarla de Lola Bunny, Bugs Bunny y Judy Hopps. No hubo revisión legal.
- **"¿Qué ceno?" puede proponer combinaciones raras** → solo cortes con guarniciones de una lista cerrada, y los platos de la base. Se revisa con la batería de días de ejemplo.

## Rediseño del 18-12: el ayudante al costado del panel

Con la maqueta aprobada (`docs/maquetas/ayudante-pantalla.html`): el consejo deja de ser una tarjeta en Hoy. `PanelConAyudante` envuelve a `ResumenDelDia` (modo `grande`) y `HojaDelAyudante` muestra consejo, preguntas y foco. La voz reusa `useDictado` (gratis, lo pasa a texto el navegador); `utils/ayudante/voz.ts` decide en el teléfono si es pregunta o comida. No suma pedidos pagos: la comida dictada usa el "Contar con palabras" que ya existe, y solo si la persona lo envía.
