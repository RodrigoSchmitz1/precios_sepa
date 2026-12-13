# Tasks

## 1. Vidriera lista antes de la primera visita

- [x] 1.1 Crear `_vidriera_nacional_al_dia()` en `api/main.py` con la regla de clave (índice, día) y recálculo en segundo plano cuando ya hay una vidriera; hacer que `obtener_vidriera` sin zona y `_cadenas_del_pais` la usen. Verificar con un test en `api/` que, con una vidriera vieja guardada, el pedido devuelve la vieja sin esperar y después queda la nueva.
- [x] 1.2 En `_ciclo_de_vida`, lanzar un hilo daemon que cargue `_indice_mapa()` y llame a `_vidriera_nacional_al_dia()`. Verificar con un test que el lifespan no espera al hilo y que, al terminar el hilo, la vidriera está guardada.
- [x] 1.3 Correr la API local (`api-cuentas` o la configuración local de la API), reiniciarla y medir el primer `/api/promos/vidriera` con `curl -w "%{time_total}"`. Verificar que tarda menos de 0,5 s una vez terminado el precalentado.
- [x] 1.4 Medir en local `/api/promos/vidriera?latitud=-34.58&longitud=-58.43` en caliente y anotar el tiempo en `docs/DECISIONES.md`. Si pasa de 1 s, dejarlo como pendiente en DECISIONES, no arreglarlo acá.

## 2. El ejemplo arriba en el celular

- [x] 2.1 Agregar a `TarjetaEjemplo` una variante compacta (cifra, frase y como máximo 3 cadenas). Verificar con un test de componente que muestra 3 cadenas aunque haya 17.
- [x] 2.2 En `Presentacion.tsx`, sacar el bloque `lg:hidden` del final y mostrar la variante compacta con la frase "Mismo producto, distinto precio" debajo de la tarjeta de tu compra y antes de las promos del día, solo debajo de 1024 px. Verificar con un test que la tarjeta aparece una sola vez y que sin `datos.ejemplo` no queda título suelto.
- [x] 2.3 Probar en Playwright WebKit a 375 y 414 px, como dice la referencia de iPhone: la tarjeta queda dentro de los dos primeros altos de pantalla, sin desborde horizontal (medir elementos, no `scrollWidth`). Guardar las capturas en el scratchpad y mostrarlas.

## 3. Medición de la portada

- [x] 3.1 Sumar `@playwright/test` como dependencia de desarrollo en `frontend/` (si `recorrido-completo-probado` ya la sumó, reutilizarla) y escribir `frontend/scripts/medir_portada.mjs` (375 px y 1280 px, frío y caliente, tabla por pedido, error si se pasa el umbral). Verificar que el script corre contra producción y muestra la tabla.
- [x] 3.2 Comprobar con el script que la portada no pide archivos de Leaflet ni teselas. Verificar que el script falla si aparece alguno.
- [x] 3.3 Agregar a `DEPLOY.md` el paso "correr medir_portada.mjs después del deploy" y anotar en `docs/DECISIONES.md` los tiempos antes (3,5 s en frío, 0,23 s en caliente, medidos el 12-12) y después. Verificar que los dos archivos tienen la sección nueva.

## 4. Corrección antes de archivar

- [x] 4.1 Achicar la variante compacta a un renglón (frase, producto y cifra). Verificar con el test de componente y midiendo que con zona, a 375 × 812, "Las promos del día" queda en la primera pantalla; desplegar y volver a medir en producción.

## Workflow follow-up

- Deploy con OK de Rodrigo; después, correr `medir_portada.mjs` y revisar Memory limit en los logs.
- Archivar el change.
