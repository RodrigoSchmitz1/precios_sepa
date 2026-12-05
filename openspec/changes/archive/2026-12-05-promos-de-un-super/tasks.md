# Tasks

## 1. API

- [x] 1.1 `mapa_promos`: sacar de `vidriera` las promos vigentes cerca (`_vigentes_cerca`) y la regla que asigna cada promo a su cadena (`_cadena_de_la_promo`), para que la página de un súper cuente igual
- [x] 1.2 `promos_de_cadena`, `cadenas_del_pais` y `nombre_de_cadena` (nombre o slug)
- [x] 1.3 `GET /promos/super/{cadena}` con zona, búsqueda y límite; 404 si la cadena no existe; sin zona, la asignación del país se guarda por índice y día
- [x] 1.4 `test_promos_de_un_super.py`: la cantidad de cada fila es la de su página (con y sin zona), vencidas, lejanas, farmacias, dos banderas del mismo comercio, búsqueda, límite y que el endpoint no consulta BigQuery

## 2. Frontend

- [x] 2.1 `obtenerPromosDeUnSuper` y `SuperNoEncontrado` en el cliente
- [x] 2.2 `PromosSuperPage` en `/promos/super/:cadena`, con filtro por rubro y estados vacío y de súper inexistente; `ChipFiltro` compartido con la página de una categoría
- [x] 2.3 "Ver todas" en la fila de cada súper de la vidriera
- [x] 2.4 Deslizar infinito en `ListadoPromos` con IntersectionObserver, sin perder el botón
- [x] 2.5 Tests en `vidriera.test.tsx`: link de la fila, página con zona y sin zona, súper inexistente, sin promos y la carga de a 60
- [x] 2.6 Probado a 375 px con una API de prueba en memoria: 255 promos en la fila y en la página, sin scroll horizontal

## 3. Después del deploy

- [x] 3.1 Con la API real (rev 00072), comparar la fila de cada súper con su página: con zona coinciden todas (Caballito y Tandil); sin zona, la Coope, Día y La Anónima pasan el tope y muestran el aviso de recorte, como las categorías. Páginas de 0,3 a 3,3 s
- [x] 3.2 Archivar el change
