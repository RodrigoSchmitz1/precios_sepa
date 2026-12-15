## 1. Cuentas

- [x] 1.1 `utils/objetivo.ts`: `gastoEstimado`, `metasSugeridas` con mínimos y excepciones, `tendencia`, `ritmo` y `gastoReal`, con las constantes arriba. Tests de los ejemplos del spec (2.759 → 2.207 kcal, tendencia 79,9, ritmo 0,5 por semana, ajuste a 2.640)
- [x] 1.2 Fecha estimada de llegada en es-AR y frase del ritmo en contra, con tests

## 2. Datos

- [x] 2.1 Pesos y perfil en el teléfono; "Borrar todo" los borra
- [x] 2.2 Tipos `peso` (uno por mes) y `perfil_fitness` en `espacio.py`, solo en el espacio personal, con validación (30 a 300 kg, altura de 100 a 250 cm, año de nacimiento razonable) y tests

## 3. Pantalla

- [x] 3.1 Anotar el peso desde Hoy y desde Progreso
- [x] 3.2 Progreso: línea del peso con tendencia, ritmo, objetivo y llegada
- [x] 3.3 Formulario de objetivo y perfil, con la sugerencia, la cuenta, "Aceptar" y "Editar"; excepciones de menores, embarazo y lactancia
- [x] 3.4 Aviso de ajuste con la cuenta cuando corresponde
- [x] 3.5 Privacidad y Cómo se calcula: las fórmulas y qué se guarda
- [x] 3.6 Tests de pantalla: sugerencia aceptada y rechazada, menor de edad, ajuste propuesto, peso repetido el mismo día

## 4. Cierre

- [x] 4.1 Tests, build y `openspec validate objetivo-y-progreso`; probar a 375 y 414 px
- [ ] 4.2 Commit, deploy y archivado solo con el OK de Rodrigo
