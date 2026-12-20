## 1. Antes de empezar

- [ ] 1.1 Confirmar con Rodrigo: tiene o consigue un teléfono Android para probar, y el nombre del paquete. Verificar: respuesta anotada en `design.md`
- [x] 1.2 Cerrar `foto-de-la-tabla-nutricional` sin sincronizar sus requisitos de Gemini. Verificar: `openspec list` ya no lo muestra y `openspec/specs/registro-de-comidas/spec.md` no nombra Gemini para la tabla
- [x] 1.3 Instalar Android Studio y el SDK, gratis (avisar el tamaño de la descarga antes; instalar desde una terminal de Rodrigo). Verificar: `adb devices` muestra el teléfono

## 2. La app vacía

- [x] 2.1 Sumar Capacitor 9 en `frontend/`, con `frontend/android/`, íconos y pantalla de inicio desde los íconos actuales. Verificar: `npm run build` y `npx cap sync` terminan bien, y la app abre en el teléfono
- [ ] 2.2 Script de build de la app con `VITE_API_URL` pública y las variables de Firebase sin inicio de sesión, documentado en `DEPLOY.md`. Verificar: el comando documentado genera un APK que muestra precios
- [x] 2.3 Agregar `https://localhost` a los orígenes permitidos en `api/main.py`. Verificar: test de CORS en la API
- [x] 2.4 `.gitignore` para la clave de firma, `local.properties` y los productos del build. Verificar: `git status` no muestra ninguno

## 3. Que todo funcione adentro

- [x] 3.1 `utils/plataforma.ts` con `esApp()`, sin cargar plugins en la web. Verificar: tests de las dos ramas y el build web no suma plugins al paquete inicial
- [ ] 3.2 Compartir y guardar archivos (texto, link, imagen de ahorro, Excel). Verificar: tests, y cada botón probado en el teléfono
- [x] 3.3 Dirección pública en los links compartidos desde la app. Verificar: test de lista, invitación, especial y ahorro con `esApp()` verdadero
- [ ] 3.4 Ubicación y botón atrás. Verificar: en el teléfono, permiso aceptado y negado, atrás con una ventana abierta y en la portada
- [ ] 3.5 Ocultar inicio de sesión y dictado donde no anden, y avisar en la primera apertura que los datos del navegador no pasan. Verificar: tests y recorrida de todas las secciones en el teléfono, anotando en `docs/DECISIONES.md` lo que falle
- [ ] 3.6 Foto del ticket desde la app con `TICKET_FALSO`. Verificar: la cámara abre y el resultado se ve igual que en la web, sin gasto

## 4. Escáner nativo

- [x] 4.1 Lector de código de Google en `Escaner.tsx` cuando es la app, con instalación del módulo y escritura a mano. Verificar: tests con el plugin simulado (leído, cancelado, no disponible)
- [ ] 4.2 Probar 5 envases en el teléfono: con tabla, sin tabla y uno que no está en SEPA. Verificar: resultados anotados en `docs/DECISIONES.md`

## 5. Foto de la tabla

- [x] 5.1 Probar el OCR del teléfono contra el criterio de `design.md`. Verificar: medición anotada; no se cumplió y Rodrigo decidió dejar Gemini
- [x] 5.2 Sacar el lector del código de la app y ajustar `PrivacidadPage.tsx`. Verificar: vitest, eslint y tsc en verde
- [ ] 5.3 En el teléfono o el emulador, tocar "Sacar foto de la tabla". Verificar: abre la cámara y la respuesta es la misma que en la web (20-12: la cámara abre en el emulador, tras declarar `IMAGE_CAPTURE` en el manifiesto; la respuesta no se probó para no gastar)

## 6. Medir el OCR del ticket

- [ ] 6.1 Pantalla solo de desarrollo que exporta el texto de las 19 fotos a `datos_privados/tickets/`. Verificar: no está en el build publicable y nada de ahí aparece en `git status`
- [ ] 6.2 Comparar gratis el texto contra las lecturas verificadas. Verificar: porcentajes de importes y productos encontrados en `docs/DECISIONES.md`
- [ ] 6.3 Solo con OK de Rodrigo (gasto de centavos): mandar el texto a Flash-Lite y comparar con la lectura por imagen. Verificar: resultado anotado, o "no se hizo"

## 7. Cierre

- [ ] 7.1 Recorrido completo: vitest, eslint, tsc, build, tests de la API y la web a 375 y 414 px sin cambios. Verificar: todo en verde
- [ ] 7.2 APK firmado instalado en el teléfono, con la clave respaldada fuera del repo. Verificar: Rodrigo lo usa y da el visto bueno
- [ ] 7.3 Ficha de Play lista sin abrir la cuenta: textos, capturas, ícono, formulario de datos y link a `/privacidad`. Verificar: archivos en `docs/play/`

## Workflow follow-up

- Commit, push y deploy solo con el OK de Rodrigo.
- Consultar antes de abrir la cuenta de Play (USD 25, una vez). Antes de pagar, confirmar que hay 12 personas para la prueba cerrada.
- Prueba cerrada de 14 días y pedido de acceso a producción, con OK.
- Archivar el change.
