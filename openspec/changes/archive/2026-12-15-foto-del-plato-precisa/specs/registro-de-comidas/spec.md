## ADDED Requirements

### Requirement: Contar el plato con palabras
Junto a la foto del plato, la página SHALL ofrecer un campo opcional para contar qué se comió. La API SHALL usar ese texto junto con la foto para reconocer las partes y los gramos. El usuario SHALL poder anotar también solo con el texto, sin foto. El resultado SHALL revisarse parte por parte igual que el de una foto.

#### Scenario: Foto con aclaración
- **GIVEN** la foto muestra una milanesa con papas
- **WHEN** el usuario escribe "napolitana, comí la mitad de las papas"
- **THEN** la milanesa sale como milanesa napolitana y las papas con la mitad de los gramos que se ven

#### Scenario: Solo texto
- **WHEN** el usuario escribe "dos empanadas de carne y una manzana" sin foto
- **THEN** ve tres partes, dos empanadas y una manzana, con los gramos de la porción típica

### Requirement: Preguntas de aclaración
Si la lectura deja dudas que cambian bastante las calorías, la página SHALL hacer como mucho 3 preguntas con respuestas en botones antes de mostrar el resultado: la cocción, el aceite o aderezo agregado, o si se comió todo. Cada respuesta SHALL cambiar la parte que corresponde o sumar una parte (por ejemplo, "Aceite, 1 cucharada, 14 g"). El usuario SHALL poder saltear las preguntas.

#### Scenario: Ensalada
- **GIVEN** la foto muestra una ensalada sin aderezo a la vista
- **WHEN** la página pregunta "¿Tiene aceite?" y el usuario elige "1 cucharada"
- **THEN** el resultado suma la parte "Aceite, 14 g"

### Requirement: Corregir el resultado con palabras
En el resultado, la página SHALL ofrecer "¿Qué cambio?" para corregir con una frase. La API SHALL recalcular a partir de las partes ya leídas y la frase, sin volver a mandar la foto. Los cambios hechos a mano en los gramos SHALL mantenerse salvo que la frase los cambie.

#### Scenario: Arroz integral
- **GIVEN** el resultado tiene "Arroz blanco, cocido, 180 g"
- **WHEN** el usuario escribe "era integral"
- **THEN** la parte pasa a "Arroz integral, cocido, 180 g"

### Requirement: Tus comidas de siempre
Si las partes leídas coinciden con una comida guardada o con una combinación que el usuario anotó al menos 3 veces en 30 días, la página SHALL ofrecer usarla, con los gramos de siempre. Esa comparación SHALL hacerse en el teléfono.

#### Scenario: Milanesa con puré de siempre
- **GIVEN** el usuario tiene guardada "Milanesa con puré" con 220 g de milanesa y 180 g de puré
- **WHEN** la foto reconoce una milanesa y un puré
- **THEN** la página ofrece "¿Es tu Milanesa con puré? 220 g y 180 g"

### Requirement: Tus porciones
La página SHALL recordar, por alimento, cuánto cambia el usuario los gramos estimados (la mediana de las últimas 10 correcciones). Con al menos 3 correcciones, SHALL aplicar ese factor a las estimaciones siguientes de ese alimento y decir "ajustado a tus porciones". El factor SHALL quedar entre 0,5 y 2.

#### Scenario: Siempre más fideos
- **GIVEN** en las últimas 4 fotos el usuario subió los fideos de la estimación en 30%, 25%, 35% y 30%
- **WHEN** saca otra foto con fideos estimados en 200 g
- **THEN** ve 260 g "ajustado a tus porciones"
