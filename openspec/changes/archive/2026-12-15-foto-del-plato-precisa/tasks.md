## 1. Banco de prueba (primero, para medir lo de hoy)

- [x] 1.1 `datos_privados/` en `.gitignore`, y un test que falle si hay fotos de platos dentro de lo versionado
- [x] 1.2 `orquestacion/scripts/medir_fotos_del_plato.py`: error de calorías y gramos, partes reconocidas y tokens por modelo
- [ ] 1.3 Con 30 platos de Rodrigo pesados, medir la versión actual con flash-lite y anotar la línea de base en `docs/DECISIONES.md`

## 2. API

- [x] 2.1 Catálogo con porción típica y escala del plato y los cubiertos en el prompt
- [x] 2.2 `leer` con texto opcional y solo texto; preguntas con efectos cerrados, limpiadas como las partes
- [x] 2.3 `POST /nutricion/corregir-plato`: partes y frase, sin foto, con la misma limpieza y topes
- [x] 2.4 Tests con lecturas falsas: texto que cambia la parte, solo texto, preguntas válidas y de más, corrección "era integral" y "comí la mitad"

## 3. Teléfono

- [x] 3.1 Campo "Contalo con palabras" y anotar solo con texto
- [x] 3.2 Preguntas en botones, aplicadas en el teléfono, con "Saltear"
- [x] 3.3 "¿Qué cambio?" en el resultado, sin perder los gramos editados a mano
- [x] 3.4 `coincidenciaDeSiempre` y la oferta de la comida de siempre
- [x] 3.5 `factoresDePorcion` con tope y mediana, el aviso "ajustado a tus porciones", y el tipo nuevo en el espacio personal
- [x] 3.6 Tests de las cuentas (factores, coincidencias) y de la pantalla (preguntas, corregir, comida de siempre)

## 4. Medir otra vez y decidir

- [ ] 4.1 Correr el banco con la versión nueva en flash-lite y en el modelo siguiente; anotar error y costo
- [ ] 4.2 Rodrigo elige el modelo y decide si prende `FOTOS_DE_TICKETS`
- [x] 4.3 Tests, build, `openspec validate foto-del-plato-precisa`; probar a 375 y 414 px
- [ ] 4.4 Commit, deploy y archivado solo con su OK
