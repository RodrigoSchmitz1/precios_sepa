# Proposal

## Why

La Comunidad de hoy son cuatro franjas de foto y una lista de elegidos: no se puede ver a la gente, seguir a una marca ni entender un desafío. Rodrigo la quiere como una red social y el 22-12-2026 dio el OK a la maqueta `docs/maquetas/comunidad-estilo/index.html`. Conviene tener la sección lista y probada antes de salir a hablar con marcas, porque es lo que se les va a mostrar.

## What Changes

- **La pared de elegidos.** Arriba, dos filas de personas elegidas por las marcas pasan solas, curvadas y borrosas a los costados. No se desliza: tocar a alguien abre su perfil. Se puede frenar.
- **Tres solapas:**
  - **Para vos:** solo las miniaturas de lo que sube la gente. Al tocar una, crece y muestra el video, la persona y el desafío.
  - **Desafíos:** una tarjeta por premio, que se apilan al bajar. Al tocar una se ve en qué consiste, qué se gana, cuándo cierra, cómo se participa y quiénes participan.
  - **Siguiendo:** las marcas que la persona sigue, con una campanita por marca. Cuando una carga un desafío, avisa.
- **Perfiles** de personas y de marcas, y **sumar un video** pegando el link de Instagram o TikTok.
- **Sin fotos todavía:** el nombre y una figura de color ocupan el lugar de la foto, y un dibujo el de la miniatura. Se retiran las cuatro fotos de productos actuales.
- **Sigue siendo un ejemplo y sigue oculta en producción.** Las marcas, las personas y los premios son inventados, y lo que se toca dura solo la visita.

Queda fuera, para otro cambio cuando haya una primera marca:

- Guardar en el servidor perfiles, videos, seguidos y me gusta, y comprobar la compra con el ticket real.
- Las notificaciones que llegan con la app cerrada. Acá el aviso se ve dentro de la app.
- El panel donde la marca carga desafíos y elige.
- Subir fotos, moderar contenido, reportar y los términos legales.
- Comentarios: la conversación queda en Instagram y TikTok.

## Capabilities

### New Capabilities

- `comunidad`: la pared de elegidos, las tres solapas, los desafíos, las marcas seguidas y sus avisos, los perfiles y sumar un video.

### Modified Capabilities

- `estilo-visual`: el movimiento permite la pared que pasa sola y el premio que se arma, solo en Comunidad.

## Impact

- **Frontend**: `pages/ComunidadPage.tsx`, `components/comunidad/`, `utils/comunidad.ts` y sus tests. Se borran `AcordeonDeMarcas`, `fotos.ts` y `assets/comunidad/` (350 KB). Sin dependencias nuevas.
- **Direcciones**: `/comunidad/<desafío>` pasa a `/comunidad/desafio/<id>`. Nadie las usa: la sección nunca se mostró en producción.
- **API, BigQuery y dbt**: sin cambios.
- **Producción**: nada cambia para quien usa la app, mientras `COMUNIDAD_VISIBLE` siga apagado.
- **Orden**: `inicio-con-promos-destacadas` cambia el mismo requisito de `estilo-visual`. Este cambio se archiva después de ese.
