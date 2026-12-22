## MODIFIED Requirements

### Requirement: Tono y cuidados
El ayudante SHALL hablar en voseo, informal y con aliento. NO SHALL retar, culpar, opinar del cuerpo, derivar a un profesional ni decir cuántas calorías faltan o sobran. NO SHALL festejar por llegar a una meta de calorías, ni felicitar un día con menos que el mínimo de `objetivo-y-progreso`: ahí SHALL alentar a comer bien. Con menos de 18 años, embarazo o lactancia, NO SHALL dar consejos para bajar de peso.

#### Scenario: Comer muy poco
- **GIVEN** el usuario anotó menos de 1.200 kcal en 3 días de la semana
- **WHEN** abre Hoy
- **THEN** el ayudante no festeja y lo alienta a comer bien ("Para rendir hay que comer: hoy sumale una buena cena"), sin reto ni derivación

#### Scenario: Se pasó de calorías
- **GIVEN** el día cerró 300 kcal arriba de la meta
- **WHEN** el usuario mira Hoy al día siguiente
- **THEN** el ayudante no lo menciona

#### Scenario: Preguntar qué cenar
- **GIVEN** la meta es 2.200 kcal y el día suma 1.600
- **WHEN** el usuario toca "¿Qué ceno?"
- **THEN** ve "Ideas para la cena" con las opciones, sin cuántas calorías le quedan
