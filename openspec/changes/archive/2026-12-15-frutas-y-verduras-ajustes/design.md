## Context

- **La fibra.** Sobre las 6.974 tablas de `nutricion.json` se probaron tres reglas el 15-12:
  - sin fibra: pasan 6.705;
  - con 2 kcal por gramo exactas (la regla actual): pasan 6.672, se pierden 42 y entran 9;
  - con un rango de 0 a 2 kcal por gramo: pasan 6.716, no se pierde ninguna y entran 11.

  Las que se pierden con la regla exacta cuentan la fibra dentro de los hidratos o le dan 0 kcal. Por ejemplo, el código 7790580118075: 160 kcal, 40 g de hidratos y 40 g de fibra. El salvado del USDA (216 kcal) también falla con la regla exacta.
- **Los términos de las cadenas.** Se leyeron el 15-12:
  - Cencosud (Jumbo, Vea y Disco) permite usar el contenido solo con fines privados y no comerciales.
  - Carrefour y Día prohíben la reproducción sin autorización escrita.
  - Los términos de ChangoMás son una imagen y no se pudieron leer.
  - Ningún `robots.txt` bloquea el catálogo.
- **Lo que quedó implementado.** El código de precios está en:
  - `api/precios_frescos.py`, que `main.py` incluye como router, y `test_precios_frescos.py`;
  - `orquestacion/scripts/buscar_skus_frescos.py` y `api/datos/skus_frescos.json`;
  - en el frontend, `PreciosFrescosRespuesta` en `types`, la llamada en `client.ts`, `haceCuanto`, `rango`, `masBarata` y `fraseDeLaMasBarata` en `utils/frescos.ts`, y el párrafo de la tienda online en Cómo se calcula.

## Goals / Non-Goals

**Goals:**
- Que la validación no pierda tablas buenas.
- Que no quede nada que lea precios de las cadenas, ni apagado.
- Que Frutas y verduras siga siendo útil solo con la nutrición.

**Non-Goals:**
- Una fuente nueva de precios de frescos.
- Las fotos de producto: también salen de los catálogos, pero Rodrigo decidió dejarlas por ahora. Ya están anotadas aparte.

## Decisions

### La fibra como rango
- Si las kcal caen entre `base` y `base + 2 × fibra`, la tabla cierra.
- Si no, la diferencia se mide contra el extremo más cercano, con las mismas tolerancias de siempre (15 kcal o 20%).

Es más laxa que las dos reglas anteriores, así que todo lo que pasaba sigue pasando. Se cambia en `nutricion.tabla_valida` y en `validarTabla` de `utils/comidas.ts`, que ya comparten casos en `fixtures/validacion_tablas.json`. En esos casos se suman el salvado del USDA y la tabla con la fibra dentro de los hidratos, y se saca el salvado inventado de 256 kcal. `KCAL_POR_GRAMO_DE_FIBRA` pasa a ser el máximo del rango.

Un test recorre `nutricion.json` con la regla sin fibra y con la nueva, y verifica que no se pierde ninguna tabla. Si el archivo no está, el test se saltea.
- **Alternativa descartada:** quedarse con 2 kcal exactas y subir la tolerancia. Deja pasar más tablas rotas que no tienen fibra.

### Borrar en vez de apagar
El repo es público: un módulo apagado igual muestra cómo leer los catálogos y deja un interruptor que alguien podría prender. Se borran el módulo, el script, la lista de SKUs y sus tests, y se saca el router de `main.py`. Si `PRECIOS_FRESCOS_ACTIVOS` quedó configurado en Cloud Run, se saca en el próximo deploy, con el OK de Rodrigo.

### La página sin precios
La página queda como se veía con el interruptor apagado: pestañas Frutas y Verduras, y filas con nombre y kcal de la unidad típica. La frase de arriba deja de ser la de la más barata y pasa a ser un dato nutricional del grupo: la fruta o verdura con más fibra cada 100 g crudos. Se mide cada 100 g y no por unidad, porque por unidad gana el repollo entero (22,7 g), que nadie come de una vez. Sale de la base, sin cuentas nuevas en la API. El detalle suma "Se tira el 36%: cáscara".

### El desperdicio se queda
Lo usa el detalle, y es lo que hará falta si algún día hay una fuente de precios pública o con permiso. Pesa poco: 48 pares de porcentaje y texto.

## Risks / Trade-offs

- La página pierde su razón más fuerte para volver cada semana → Mis comidas sigue usándola para anotar por unidad. Los precios pueden volver con una fuente pública, como el INDEC, que publica precios promedio por región, o con precios cargados por los usuarios.
- Las fotos siguen saliendo de los mismos catálogos → es una decisión de Rodrigo y queda fuera de este change.
