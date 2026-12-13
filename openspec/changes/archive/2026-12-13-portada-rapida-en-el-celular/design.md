# Design

## Context

- `/api/promos/vidriera` sin zona llama a `_indice_mapa()`, que carga el índice del mapa con un candado la primera vez que lo pide una instancia, y después arma la vidriera (`mapa_promos.vidriera`). Las dos cosas pasan durante el primer pedido. Se midió en producción el 12-12-2026: 3,5 s en frío y 0,23 s en caliente.
- `_ciclo_de_vida` (lifespan de FastAPI) hoy solo vacía el buffer de señales al apagarse.
- Cloud Run escala a cero y despliega seguido, así que hay muchas primeras visitas.
- En `Presentacion.tsx`, el ejemplo del celular es un bloque `lg:hidden` al final de la sección, después de `despues` (todas las filas de promos).

## Goals / Non-Goals

**Goals:**
- Que ningún visitante pague la carga del índice ni el cálculo de la vidriera nacional.
- Que el ejemplo se vea en el primer tramo de la portada en el celular.

**Non-Goals:**
- Instancias mínimas en Cloud Run: cuestan plata todos los meses y la regla vigente es no gastar.
- La vidriera con zona: se calcula por pedido y depende de las coordenadas. Se mide en la tarea 1.4; si pasa de 1 s, va a otro change.
- Sacar el mapa: no pesa en la portada.

## Decisions

1. **Precalentar en el lifespan con un hilo.** Al arrancar, `_ciclo_de_vida` lanza un hilo daemon que llama a `_indice_mapa()` y llena `_vidriera_nacional` y `_cadenas_del_pais`. El `yield` no espera al hilo, así Cloud Run da por sana la instancia enseguida. Si un pedido llega antes, el candado existente evita que el índice se cargue dos veces.
   - Alternativa descartada: calcular en el arranque de forma bloqueante. Alarga el arranque en frío y puede pasar el tiempo de la sonda de salud.
2. **Recalcular sin dejar a nadie esperando.** Cuando cambia la clave (`id(indice)`, `hoy`), el primer pedido devuelve la vidriera anterior y dispara el recálculo en un hilo. Solo si no hay ninguna vidriera calculada se calcula en el momento. Una función `_vidriera_nacional_al_dia()` concentra la regla para el endpoint y para el precalentado.
3. **El ejemplo del celular, en el slot `enMedio` del hero.** El bloque `lg:hidden` sale del final y pasa debajo de la tarjeta de tu compra, con una variante compacta de `TarjetaEjemplo` (prop `compacta`: un renglón con la frase, el producto y la cifra). La primera versión mostraba tres cadenas (194 px) y con zona dejaba "Las promos del día" a 842 px en una pantalla de 812, contra la spec `portada`. Se reutiliza el mismo componente para no tener dos lógicas de comparación.
4. **Medición repetible.** `scripts/medir_portada.mjs`, con Playwright (Chromium a 375 px y a 1280 px), abre producción dos veces y lee `performance.getEntriesByType('resource')`. Escribe una tabla y sale con error si `/api/promos/vidriera` caliente pasa de 2,5 s hasta el fin de carga. Se corre a mano después de cada deploy, como paso de DEPLOY.md.

## Risks / Trade-offs

- [Un hilo que lee BigQuery Storage al arrancar suma memoria en cada instancia nueva] → Es la misma carga que hoy hace el primer pedido. Revisar Memory limit en los logs después del deploy, como pide la regla del proyecto.
- [Servir la vidriera del día anterior unos segundos después de medianoche] → Las promos llevan vigencia propia y el cambio dura lo que tarda el recálculo (menos de 4 s).
- [Playwright como dependencia nueva] → Solo de desarrollo; el change `recorrido-completo-probado` también la usa.

## Migration Plan

Deploy normal (`--source` sin `--set-env-vars`). Para volver atrás alcanza con desplegar la revisión anterior: no hay datos nuevos.
