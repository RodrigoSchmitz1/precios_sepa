## Why

Changuito solo existe como sitio web. Para llegar a usuarios sin presupuesto hace falta estar en Play Store, y una app instalada puede usar el teléfono para el escáner de código de barras de Android.

## What Changes

- Una app de Android para Play Store que empaqueta el mismo frontend de la web (Capacitor). La web sigue igual y sigue siendo la versión para iPhone y computadora.
- Lo que en una app no funciona como en el navegador se adapta o se oculta: compartir, descargar archivos, ubicación, botón "atrás", links que se mandan a otras personas e inicio de sesión.
- En la app, el escáner de código de barras es el nativo: el código lleva al producto exacto con su tabla, o a cargarla si no la tiene.
- "Sacar foto de la tabla" funciona igual que en la web: la lee Gemini. El OCR del teléfono se probó y se descartó (ver `design.md`).
- El OCR del texto del ticket se mide contra Gemini Flash-Lite. La lectura de tickets no cambia.

Fuera de alcance: reconocer platos de comida, la app de iPhone (App Store), notificaciones push, abrir links de Changuito directamente en la app, publicar en producción de Play Store sin OK.

## Capabilities

### New Capabilities
- `app-android`: qué ofrece la app instalada desde Play Store y en qué se diferencia de la web (distribución, funciones del teléfono, lo que no está en la primera versión y la lectura de tickets sin cambios).

### Modified Capabilities
- `registro-de-comidas`: el escaneo con el lector nativo y la carga de una tabla con una foto (requisitos de `foto-de-la-tabla-nutricional`, que se archivó sin sincronizar).
- `privacidad`: qué dice la página sobre la app.

## Impact

- Frontend: dependencias y proyecto Android de Capacitor (`frontend/android/`), un módulo que separa app y web, `Escaner.tsx`, compartir y descargas, links públicos, `PrivacidadPage.tsx`.
- API: CORS para el origen de la app.
- Herramientas nuevas en la PC de desarrollo: Android Studio y el SDK (gratis; hoy no están). Capacitor 9 pide Node 24.
- Costos: **USD 25 por única vez** por la cuenta de desarrollador de Play, que no se abre sin OK de Rodrigo. Una cuenta personal nueva exige además una prueba cerrada con 12 personas durante 14 días antes de publicar. Sin BigQuery: la app usa la misma API.
