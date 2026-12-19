## 1. Maqueta y personajes

- [x] 1.1 Maqueta a 375 px: elegir mascota, globo en Hoy, aviso al anotar, foco en Progreso y panel de preguntas
- [x] 1.2 Gorila y coneja propios en WebP, siempre sonrientes y con musculosa "Changuito", con 5 expresiones cada uno; Rodrigo aprueba los dibujos

## 2. Reglas

- [x] 2.1 `utils/ayudante/contexto.ts`: armar `ctx` con el día, la semana, las metas, el peso y el objetivo (con valores por defecto si faltan), la hora, las bases y los precios
- [x] 2.2 Catálogo de consejos con textos en variantes; elegidor con prioridad, silenciados y 3 días sin repetir
- [x] 2.3 `menus.ts` con unos 20 menús que rinden, valores calculados de las bases y test de claves; Rodrigo revisa la lista
- [x] 2.4 Proteína por comida (0,4 g/kg redondeado a 5, o 30 g) y "proteína en la cena" con opciones, y costo solo si hay precio
- [x] 2.5 Lo que llena con pocas calorías, con precio solo si hay referencia vigente, de usuarios o propio
- [x] 2.6 Reacción al anotar
- [x] 2.7 Foco de la semana: repaso, hábito propuesto, cambiar o rechazar, y cumplimiento por día
- [x] 2.8 Cuidados: aliento a comer bien si come muy poco (sin felicitar ni derivar), nada de bajar para menores, embarazo y lactancia, y sin retos después de un día alto
- [x] 2.9 Tests de cada regla con los ejemplos del spec

## 3. Preguntas

- [x] 3.1 Respuestas de "¿Qué ceno?", "¿Cómo voy?", "¿Qué me llena con pocas calorías?", "¿Qué proteína barata hay?" y "¿Por qué 30 g?"
- [x] 3.2 Texto libre a la pregunta más parecida; batería de 40 frases con trampas

## 4. Precios de referencia

- [x] 4.1 Ubicar la publicación mensual del INDEC con precios promedio GBA y confirmar formato y artículos (pedir OK antes de bajar)
- [x] 4.2 `orquestacion/scripts/armar_precios_de_referencia.py` y `api/datos/precios_de_referencia.json` con mapeo de claves seguro
- [x] 4.3 `GET /api/nutricion/precios-de-referencia` con fuente, región y mes; tests (serie vieja, sin catálogos de cadenas)
- [x] 4.4 "Tu precio" en los consejos; precios de usuarios de la zona (mediana, 5 usuarios, 30 días) preparados detrás de las señales anónimas, apagados hasta la AAIP

## 5. Pantalla y datos

- [x] 5.1 Elección de mascota y apodo del usuario; "Sin mascota"
- [x] 5.2 Globo en Hoy, aviso al anotar, foco en Progreso y botón del panel en Fitness
- [x] 5.3 `changuito.ayudante.v1` y tipo `ayudante` en el espacio personal, con validación
- [x] 5.4 Cómo se calcula: de dónde sale cada consejo, con sus fuentes
- [x] 5.5 Tests de pantalla: elegir mascota, silenciar, foco aceptado, "¿Qué ceno?" con "Anotar"

## 6. Cierre

- [x] 6.1 Tests, eslint, tsc y build; probar a 375 y 414 px y en WebKit
- [ ] 6.2 `openspec validate ayudante-fitness`; commit, deploy y archivado solo con el OK de Rodrigo

## 7. Ayudante al costado y voz

- [x] 7.1 Panel grande con el ayudante flotando y frase corta
- [x] 7.2 Hoja desplegable con consejo, preguntas y foco
- [x] 7.3 "Hablar" con el dictado del navegador y aviso en Privacidad
- [ ] 7.4 Probar la voz en un iPhone y un Android reales (después del deploy)
