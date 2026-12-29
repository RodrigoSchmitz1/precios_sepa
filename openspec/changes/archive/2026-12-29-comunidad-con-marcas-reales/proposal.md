# Proposal

## Why

La Comunidad de hoy muestra personas, marcas y premios inventados, así que no puede salir a producción. Las marcas sí son reales: están en los precios que Changuito ya lee (3.753 el 24-12-2026). Con ellas la sección puede salir, servirle a la gente desde el primer día y juntar la prueba que hace falta para hablar con una marca: cuánta gente pide un desafío suyo.

Referencia visual: `docs/maquetas/comunidad-estilo/marcas.html`.

## What Changes

- **Marcas:** la pared y una grilla con las marcas reales, con buscador y rubros. Quien carga tickets sigue a las que compra seguido con un toque.
- **Página de cada marca:** sus ofertas cerca y sus productos, para sumar a Mi compra. Sin logos, y aclara que no es oficial.
- **Desafíos:** vacío, dicho con claridad. Se le puede pedir el primero a una marca, y Changuito cuenta los pedidos sin saber de quién son.
- **Siguiendo:** cuáles de tus marcas tienen ofertas cerca hoy.
- **Lista de marcas limpia:** se unen las repetidas ("Lays" y "Lay s") y se sacan las que no son marcas ("No aplica marca"). Los puntos usan la misma regla.
- **La Comunidad inventada pasa a ser una demostración,** en su propia dirección, que no existe en producción.
- **Prenderla en producción es el último paso,** con el OK de Rodrigo y después de `terminar-la-compra`: sin ese cambio, Comunidad saca a Mi compra de la barra.

Queda fuera, para cuando haya una primera marca: cargar desafíos, comprobar la compra con el ticket, elegir ganadores, subir videos, perfiles, moderación, bases legales, un panel para la marca y las notificaciones con la app cerrada. También guardar las marcas seguidas en la cuenta.

## Capabilities

### New Capabilities

- `marcas`: la lista limpia de marcas, buscarlas, seguirlas, su página, sus ofertas cerca y pedirles un desafío.

### Modified Capabilities

- `comunidad`: lo inventado queda como demostración, separado de la sección real.
- `estilo-visual`: el movimiento permitido en Comunidad pasa a la pared de marcas y al producto que cae al pedir un desafío.
- `privacidad`: la página explica dónde quedan las marcas seguidas y qué se guarda de un pedido.

## Impact

- **API:** `api/marcas.py` y `api/datos/marcas.json` nuevos; cinco direcciones nuevas; `api/puntos.py` toma de ahí la regla de marca. Todo sale de los índices en memoria: ninguna consulta a BigQuery.
- **Firestore:** una colección para los pedidos, con tope diario, dentro de lo gratuito.
- **Frontend:** `components/marcas/`, `utils/misMarcas.ts`, `pages/ComunidadPage.tsx`; la pared se reutiliza; el recorte de fotos suma el color. Sin dependencias nuevas.
- **dbt:** sin cambios.
- **Orden:** se puede implementar a la par de `terminar-la-compra`. Se archiva después de `comunidad-como-red-social`.
