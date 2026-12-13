# Tasks

## 1. Definición y selección de productos

- [ ] 1.1 Crear `api/datos/grupos.json` con los 7 grupos y las palabras del design. Verificar con un test que el archivo valida contra el esquema (id único, método conocido, categorías que existen en `CATEGORIAS`).
- [ ] 1.2 Crear `api/grupos.py` con la normalización (sin tildes, sin puntos ni barras para las abreviaturas) y `productos_del_grupo`, guardado por índice. Verificar con tests en `api/test_grupos.py` "Alimento para gatos", "Abreviatura Sin TACC" y ejemplos buenos y malos de vino, proteico y vegano.
- [ ] 1.3 Revisar una muestra de 50 productos por grupo con el índice real en local (lectura con la Storage Read API, sin consultas) y ajustar las palabras. Anotar en `docs/DECISIONES.md` la cantidad de productos por grupo y los falsos positivos encontrados. Verificar que los ejemplos malos encontrados quedan como casos en `test_grupos.py`.

## 2. API

- [ ] 2.1 `GET /api/grupos` (lista con id, nombre, ícono y cantidad de productos) y `GET /api/grupos/{id}?latitud&longitud` (productos ordenados por precio por unidad en las cadenas de la zona, máximo 60, con el respaldo del país si hay menos de 5, y las promos cerca por `id_producto`). Verificar con tests de la API con un índice falso, incluido el caso sin zona y el 404 de un id desconocido.
- [ ] 2.2 Verificar con un test que los endpoints no llaman a ninguna función que consulte BigQuery (mock que falla si se usa el cliente de consultas).

## 3. Frontend

- [ ] 3.1 `GruposPage` (`/grupos`) y `GrupoPage` (`/grupos/:id`), diferidas: lista de productos con precio por cadena, promos cerca, buscador dentro del grupo, aclaración de precisión para los grupos por descripción y cartel de premios con enlace a `/historial`. Verificar con tests de página "Grupo Pañales en Palermo", "Sin zona" y "Leer el grupo Sin TACC".
- [ ] 3.2 Sumarse y salir (`changuito.grupos.v1` y sincronización con cuenta, gana la unión) y la oferta de vigilar 5 productos con los avisos existentes. Verificar con tests "Sumarse a Cerveza" y uno de sincronización en `sincronizar.test.ts`.
- [ ] 3.3 "Tus grupos" en la portada, debajo de las promos del día. Verificar con tests de los dos escenarios del delta de portada.
- [ ] 3.4 Entrada "Grupos" en `MenuMas.tsx`. Verificar con un test del menú y, con el build, que las páginas de grupos no están en el bundle principal.
- [ ] 3.5 Una línea en `PrivacidadPage` sobre los grupos (se guardan en el teléfono y no se comparten). Verificar con `PrivacidadPage.test.tsx`.

## 4. Revisión

- [ ] 4.1 Recorrer `/grupos`, Sin TACC, Perros y Vino en Playwright WebKit a 375 y 414 px, con y sin zona: sin desborde y con precios con formato es-AR. Guardar capturas en el scratchpad para Rodrigo.

## Workflow follow-up

- Deploy con OK de Rodrigo, después de `socios-fundadores` (el cartel enlaza a Tu historial).
- Archivar el change.
