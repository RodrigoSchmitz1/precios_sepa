## Context

- El frontend es React con Vite. En producción se compila con `VITE_API_URL=/api` y lo sirve la misma imagen de Cloud Run que la API. CORS permite por defecto solo `http://localhost:5173`.
- `Escaner.tsx` usa `getUserMedia` con `BarcodeDetector` (Chrome en Android) o zxing (Safari). Todas las pantallas que escanean pasan por ese componente.
- `FormularioProducto.tsx` manda la foto a `POST /nutricion/leer-tabla` (Gemini), detrás de `FOTOS_DE_TICKETS`, apagado en producción.
- La sesión usa `signInWithPopup` (`utils/sesion.ts`) y las cuentas están en modo prueba.
- Los links que se comparten se arman con `window.location.origin`.
- Hay `manifest.webmanifest` e íconos de 192 y 512 px. No hay service worker.
- En la PC no hay JDK ni Android SDK. Node es 24; el Dockerfile usa Node 22 y no ejecuta Capacitor.

## Goals / Non-Goals

**Goals:**
- Un solo código de interfaz para web y app.
- Que la web no cambie de comportamiento ni de peso.
- Cero gastos hasta el OK para la cuenta de Play.

**Non-Goals:**
- iOS nativo, push, app links, funcionamiento sin conexión más allá de abrir.
- Pasar datos del navegador a la app.
- Cambiar cómo se leen los tickets.

## Decisions

### Capacitor y no Trusted Web Activity
Una TWA abre el sitio en Chrome: todo funciona como en la web (voz, compartir, inicio de sesión) y es lo más barato, pero no da acceso desde la página al escáner de Android. Capacitor sí, a cambio de correr en un WebView donde algunas APIs del navegador faltan. Una app escrita de nuevo (React Native o Kotlin) duplicaría la interfaz.

El escáner web ya usa el `BarcodeDetector` nativo en Chrome de Android, así que ahí la mejora de la app es chica. El valor propio de la app es estar en la tienda.

### El frontend va adentro de la app
El build se copia al APK con `VITE_API_URL` apuntando a la URL pública de Cloud Run. La alternativa, abrir el sitio con `server.url`, actualizaría sola la app, pero Capacitor no la recomienda para producción, no abre sin internet y es la forma que Play rechaza por ser solo un sitio envuelto.

Consecuencias:
- La API agrega `https://localhost` (el origen del WebView) a los orígenes permitidos, en el código y no en variables de entorno, para no tocar `--set-env-vars`.
- Las apps instaladas quedan con su versión: los cambios de la API tienen que seguir sirviendo a las anteriores.
- Los links compartidos usan una constante con la dirección pública en lugar de `window.location.origin` cuando corre en la app.

### Un solo módulo decide si es la app
`utils/plataforma.ts` expone `esApp()` y la dirección pública. Lo demás vive en `utils/app/`, que se descarga con `import()` solo dentro de la app. Compartir no cambia en cada botón: la app completa `navigator.share` con el diálogo de Android. La ubicación usa la API del navegador, que en el WebView anda con los permisos en el manifiesto, sin plugin.

| Qué | En la app |
|---|---|
| Compartir texto, link, imagen | `@capacitor/share` |
| Excel e imagen de ahorro | `@capacitor/filesystem` y compartir |
| Ubicación | la del navegador, con los permisos declarados en Android |
| Atrás | `@capacitor/app` |
| Inicio de sesión | oculto en la primera versión |
| Dictado por voz | oculto si el WebView no lo tiene |

El inicio de sesión queda afuera porque Google no permite su ventana dentro de un WebView y las cuentas todavía están en modo prueba. Sumarlo pide un plugin nativo y es otro change, igual que el dictado nativo.

### Escáner: el lector de código de Google, en `Escaner.tsx`
En la app, `Escaner.tsx` llama a `@capacitor-mlkit/barcode-scanning` con su pantalla lista (Google code scanner), que no pide permiso de cámara, y entrega el código al mismo `buscar`. Si el módulo de Play Services no está, se pide la instalación y, si falla, queda la escritura a mano. Los formatos son `FORMATOS_DE_CODIGO`.

### Tabla: la sigue leyendo Gemini (decidido el 20-12)
La app usa el mismo botón, el mismo endpoint, los mismos topes y el mismo interruptor que la web. La foto sale de la cámara del teléfono por el campo de archivo, sin plugin ni permiso de cámara.

Se probó leerla en el teléfono (OCR de ML Kit y reglas propias), con este criterio sobre 10 envases reales: en al menos 7 quedan bien los cuatro campos obligatorios y ninguno completa un número equivocado. No se cumplió (ver la medición al final) y Rodrigo decidió dejar Gemini. El lector descartado quedó en `datos_privados/lector_descartado/`.

### Medir el OCR del ticket
Una pantalla que existe solo en la build de desarrollo pasa las 19 fotos de `datos_privados/tickets/` por el OCR y exporta el texto a la misma carpeta privada. Primero se mide gratis: qué importes y qué productos de la lectura verificada aparecen en el texto. Mandar ese texto a Flash-Lite para comparar renglones es un gasto de centavos y pide OK aparte.

### Publicación
La firma usa una clave que queda fuera del repo (es público), con copia de respaldo, y Play App Signing. Primero se instala el APK firmado a mano; la cuenta de Play (USD 25) se abre recién cuando Rodrigo lo apruebe. Con cuenta personal nueva, Google pide 12 personas inscriptas durante 14 días seguidos antes de dar acceso a producción ([ayuda de Play](https://support.google.com/googleplay/android-developer/answer/14151465)).

## Risks / Trade-offs

- [Play rechaza la app por ser un sitio envuelto] → la interfaz va adentro del APK y usa el escáner del teléfono.
- [No juntar 12 personas] → es la condición de publicar; conviene contarlas antes de pagar.
- [En la app no aparecen la lista ni los gastos del navegador] → se avisa en la primera apertura y en la ficha.
- [Una versión vieja instalada llama algo que ya no existe] → no quitar ni cambiar endpoints sin mirar la última versión publicada.

## Migration Plan

1. Cerrar `foto-de-la-tabla-nutricional`.
2. Desplegar la API con el CORS nuevo, con OK. No cambia nada para la web.
3. Armar y probar la app en un teléfono.
4. Con OK: cuenta de Play, prueba cerrada y producción.

Vuelta atrás: la web se vuelve a la revisión anterior de Cloud Run; en Play se frena la publicación o se sube una versión nueva.

### Sin teléfono Android (19-12)
Rodrigo no tiene uno. Hasta conseguirlo se prueba en el emulador de Android Studio con una imagen que traiga Google Play. El emulador no reemplaza la prueba de cámara, escáner y uso real (tareas 4.2, 5.1 y 7.2), que quedan para un teléfono, propio o prestado. Sin eso no se abre la cuenta de Play.

### Medición con 10 envases (20-12)
Fotos pasadas por WhatsApp (960×1280), OCR en el emulador. Con las reglas iniciales: 0 de 10 con los cuatro obligatorios. Ajustadas (texto lateral del envase, "g" leída como "9", decimal sin unidad, nombre en dos renglones, cabecera sin gramos, controles de coherencia): **3 de 10**, 39 de 77 valores y ningún número equivocado. No cumple el criterio (7 de 10). Las reglas se ajustaron mirando esas mismas fotos, así que la cifra es optimista. Gemini no se quita (5.4) hasta que Rodrigo decida. Falta medir con envases nuevos.

Mismos envases con las fotos originales (3024×4032): también **3 de 10**, 37 de 77 valores. Más resolución no alcanza: tres envases que con WhatsApp se leían en parte salen ilegibles, porque en envases curvos o torcidos los renglones no se arman. Aparecieron dos errores graves que se corrigieron (un "100 g" de las instrucciones tomado como columna; una "O mg" tomada por cero cuando era un 7) y la inclinación ahora se mide solo en la zona de la tabla. Con eso, el único número que difiere del rótulo es una kcal calculada desde los kJ (169,7 por 169). Con las fotos de WhatsApp quedan 3 de 10 y 42 de 77.

## Open Questions

- Nombre del paquete de Android (por ejemplo `ar.changuito.app`). Se puede decidir al crear el proyecto, pero no se puede cambiar después de publicar.
