## 1. API

- [x] 1.1 `api/tabla_del_envase.py`: prompt (columna de cantidad y no % VD; preferir 100 g), `leer_con_gemini` y `limpiar_tabla` con kJ, sodio en g, números fuera de rango y campos de más
- [x] 1.2 `POST /nutricion/leer-tabla`: una foto, límites de tamaño, interruptor y topes compartidos con tickets
- [x] 1.3 `TABLA_FALSA` con `fixtures/tablas/` (porción, 100 g, kJ, ilegible) y tests del endpoint: lectura buena, ilegible, tope por IP, tope del día, interruptor apagado y texto de más descartado

## 2. Formulario

- [x] 2.1 "Sacar foto de la tabla" en `FormularioProducto.tsx` con `achicarFoto`, el estado "Leyendo la tabla…" y los campos leídos marcados
- [x] 2.2 Mensajes de ilegible, tope y sin conexión, con el formulario a mano siempre disponible
- [x] 2.3 Tests: tabla por porción completa el formulario, ilegible deja el formulario como estaba, lo leído que no cierra no se guarda

## 3. Cierre

- [ ] 3.1 Probar con 5 envases reales (yogur, galletitas, barra, leche y uno con kJ) y anotar los aciertos en `docs/DECISIONES.md`
- [x] 3.2 Privacidad: la foto de la tabla no se guarda
- [x] 3.3 Tests, build y `openspec validate foto-de-la-tabla-nutricional`; probar a 375 y 414 px
- [ ] 3.4 Commit, deploy y archivado solo con el OK de Rodrigo
