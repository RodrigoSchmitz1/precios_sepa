## 1. Cuentas

- [x] 1.1 `gramosComprados` con desperdicio, cocido por proteína y el resto, con tests de la banana (118 g → 184 g) y la suprema (150 g → 207 g)
- [x] 1.2 `costoDeAnotacion`, `fraseDelCosto` (con el umbral de parcial como constante) y `costoDeLaSemana`, con tests de los ejemplos del spec
- [x] 1.3 Campos `producto` y `costo` en `Anotacion` (opcionales; las viejas se leen igual) y "Tu precio" en `changuito.comidas.tu-precio.v1`, con tests

## 2. Pantalla

- [x] 2.1 Al anotar un producto del súper, guardar el precio por kilo y la cadena que ya trae `/nutricion/producto/{id}`
- [x] 2.2 "¿Cuánto pagaste el kilo?" en el detalle de un corte, fruta, verdura o producto propio, con tope de $ 100 a $ 200.000
- [x] 2.3 Costo en cada anotación, gramos pagados en el detalle y la frase del día
- [x] 2.4 Costo promedio en la semana (si `comidas-de-todos-los-dias` ya está)
- [x] 2.5 Tests de la página: yogur del súper, nalga con "Tu precio", banana con cáscara, día parcial

## 3. Textos

- [x] 3.1 Cómo se calcula: de dónde sale cada precio, los gramos pagados y la conversión de cocido a crudo
- [x] 3.2 `docs/DECISIONES.md`: costo guardado al anotar y cocido a crudo por proteína

## 4. Cierre

- [x] 4.1 Tests, build y `openspec validate cuanto-te-cuesta-comer`; probar a 375 y 414 px
- [ ] 4.2 Commit, deploy y archivado solo con el OK de Rodrigo
